"""
匀变速直线运动场景 API

物理公式:
- 位置: x = x₀ + v₀t + ½at²
- 速度: v = v₀ + at

基于 Chrono PhysicsEngine 实现
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import Dict, List, Optional, Any
import asyncio
import time as time_module

from schemas import (
    SceneCreateRequest,
    SceneResponse,
    SuccessResponse,
    ObjectState,
    ServerMessage,
)
from utils.logging import logger
from utils.id_generator import generate_object_id, generate_scene_id
from core.physics_engine import PhysicsEngine

router = APIRouter()

# ============== 数据模型 ==============

class UniformAccelerationConfig(BaseModel):
    """匀变速直线运动配置"""
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    initial_position: List[float] = Field(default=[0, 0, 0], description="初始位置 [x, y, z] (m)")
    initial_velocity: List[float] = Field(default=[1, 0, 0], description="初始速度 [vx, vy, vz] (m/s)")
    acceleration: List[float] = Field(default=[0.5, 0, 0], description="加速度 [ax, ay, az] (m/s²)")
    shape: str = Field(default="sphere", description="物体形状")
    color: str = Field(default="#38bdf8", description="物体颜色")
    radius: float = Field(default=0.5, description="球体半径 (m)")


class UniformAccelerationScene:
    """匀变速直线运动场景 - 基于 Chrono PhysicsEngine"""

    def __init__(
        self,
        scene_id: str,
        config: UniformAccelerationConfig,
        created_at: float,
    ):
        self.scene_id = scene_id
        self.config = config
        self.created_at = created_at
        self.running = False
        self.paused = False
        self.current_time = 0.0
        self.tick = 0

        # 存储初始状态用于重置
        self._initial_state: Optional[Dict[str, Any]] = None

        # Chrono PhysicsEngine 实例
        self.engine = PhysicsEngine()

        # 匀变速运动：需要施加恒定力 F = ma
        # 关闭重力，使用 ChForce 施加自定义力
        self.engine.set_gravity([0, 0, 0])

        # 添加物体到物理引擎
        self.body_id = self.engine.add_body(
            shape=config.shape,
            mass=config.mass,
            position=config.initial_position,
            velocity=config.initial_velocity,
            rotation=[0, 0, 0, 1],  # 单位四元数（无旋转）
            radius=config.radius,
        )

        # 计算需要施加的恒定力: F = ma
        self.force = [
            config.mass * config.acceleration[0],
            config.mass * config.acceleration[1],
            config.mass * config.acceleration[2],
        ]

        # 添加恒定力到物体
        self.engine.add_force_to_body(self.body_id, self.force)

        logger.info(f"UniformAccelerationScene {scene_id} 初始化完成，使用 Chrono PhysicsEngine")
        logger.info(f"  质量: {config.mass} kg, 加速度: {config.acceleration} m/s²")
        logger.info(f"  施加力: {self.force} N")


# ============== 场景存储 ==============

# 场景 ID -> 场景配置
scenes: Dict[str, UniformAccelerationScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}

# 物体状态历史 (用于轨迹)
trajectory_history: Dict[str, List[List[float]]] = {}


# ============== 仿真循环 ==============

async def uniform_acceleration_simulation_loop(
    scene_id: str,
    manager,
    dt: float = 1/60
):
    """
    匀变速直线运动仿真循环 - 使用 Chrono PhysicsEngine

    Args:
        scene_id: 场景 ID
        manager: WebSocket 管理器
        dt: 时间步长 (s)
    """
    # 如果场景不存在，使用默认配置自动创建
    if scene_id not in scenes:
        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")
        default_config = UniformAccelerationConfig()
        scene = UniformAccelerationScene(
            scene_id=scene_id,
            config=default_config,
            created_at=time_module.time(),
        )
        # 保存初始状态用于重置
        scene._initial_state = {
            "config": default_config.model_dump().copy(),
        }
        scenes[scene_id] = scene
        trajectory_history[scene_id] = []
        logger.info(f"自动创建场景: {scene_id}")
    else:
        scene = scenes[scene_id]
    config = scene.config

    logger.info(f"匀变速直线运动仿真启动: {scene_id}")
    logger.info(f"  初始位置: {config.initial_position}")
    logger.info(f"  初始速度: {config.initial_velocity}")
    logger.info(f"  加速度: {config.acceleration}")
    logger.info(f"  质量: {config.mass} kg")
    logger.info(f"  使用引擎: Chrono PhysicsEngine")

    start_time = time_module.time()

    try:
        while scene.running and not scene.paused:
            current_wall_time = time_module.time()
            elapsed = current_wall_time - start_time

            # 限制最大仿真时间（防止无限运行）
            if elapsed > 3600:  # 1 小时
                logger.warning(f"仿真时间超过限制，停止: {scene_id}")
                break

            # 使用 Chrono PhysicsEngine 进行物理步进
            scene.engine.step(dt)
            scene.current_time += dt
            scene.tick += 1

            # 从引擎获取当前位置和速度
            position = scene.engine.get_body_position(scene.body_id)
            velocity = scene.engine.get_body_velocity(scene.body_id)

            # 记录轨迹
            if scene_id not in trajectory_history:
                trajectory_history[scene_id] = []
            trajectory_history[scene_id].append(position.copy())
            # 限制轨迹长度
            if len(trajectory_history[scene_id]) > 1000:
                trajectory_history[scene_id].pop(0)

            # 构建状态消息
            object_id = f"obj_{scene_id[:8]}"
            from schemas import create_state_message
            state_msg = create_state_message(
                simulation_id=scene_id,
                tick=scene.tick,
                time=scene.current_time,
                objects=[
                    ObjectState(
                        id=object_id,
                        position=position,
                        rotation=[0, 0, 0, 1],  # 直线运动无旋转
                        velocity=velocity,
                        color=config.color,
                    )
                ]
            )

            # 发送给订阅者
            await manager.send_to_subscribers(scene_id, state_msg.dict())

            # 控制帧率
            await asyncio.sleep(dt)

    except asyncio.CancelledError:
        logger.info(f"仿真被取消: {scene_id}")
    except Exception as e:
        logger.error(f"仿真循环异常: {scene_id}: {e}")
    finally:
        scene.running = False
        logger.info(f"匀变速直线运动仿真结束: {scene_id}")


# ============== API 端点 ==============

@router.get("/presets", response_model=Dict[str, Any])
async def list_uniform_acceleration_presets():
    """
    获取匀变速直线运动预设场景列表

    返回可用的预设场景配置
    """
    presets_list = [
        {
            "id": "ua_free_fall",
            "name": "自由落体运动",
            "description": "物体在重力作用下的垂直下落运动 (g = 9.8 m/s²)",
            "type": "uniform_acceleration",
            "config": {
                "mass": 1.0,
                "initial_position": [0, 10, 0],
                "initial_velocity": [0, 0, 0],
                "acceleration": [0, -9.81, 0],
                "shape": "sphere",
                "color": "#ef4444",
                "radius": 0.5
            }
        },
        {
            "id": "ua_horizontal_acceleration",
            "name": "水平匀加速运动",
            "description": "物体在水平方向上的匀加速运动",
            "type": "uniform_acceleration",
            "config": {
                "mass": 2.0,
                "initial_position": [0, 0, 0],
                "initial_velocity": [0, 0, 0],
                "acceleration": [2.0, 0, 0],
                "shape": "sphere",
                "color": "#3b82f6",
                "radius": 0.5
            }
        },
        {
            "id": "ua_projectile_acceleration",
            "name": "斜抛匀加速运动",
            "description": "物体斜向抛出后在重力作用下的抛体运动",
            "type": "uniform_acceleration",
            "config": {
                "mass": 1.0,
                "initial_position": [0, 0, 0],
                "initial_velocity": [5, 10, 0],
                "acceleration": [0, -9.81, 0],
                "shape": "sphere",
                "color": "#10b981",
                "radius": 0.5
            }
        },
        {
            "id": "ua_deceleration",
            "name": "匀减速运动",
            "description": "初速度向右，加速度向左的减速运动",
            "type": "uniform_acceleration",
            "config": {
                "mass": 1.5,
                "initial_position": [0, 0, 0],
                "initial_velocity": [10, 0, 0],
                "acceleration": [-2.0, 0, 0],
                "shape": "sphere",
                "color": "#f59e0b",
                "radius": 0.5
            }
        },
    ]

    # 为前端添加 preset_id 字段（与 id 相同）
    for preset in presets_list:
        preset["preset_id"] = preset["id"]

    return {"presets": presets_list}


@router.post("/presets/{preset_id}", response_model=Dict[str, str])
async def create_uniform_acceleration_preset(preset_id: str):
    """
    根据预设 ID 创建匀变速直线运动场景

    Args:
        preset_id: 预设场景 ID

    Returns:
        创建的场景信息
    """
    # 获取预设列表
    result = await list_uniform_acceleration_presets()
    presets_list = result["presets"]
    preset = next((p for p in presets_list if p["id"] == preset_id), None)

    if not preset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"预设场景 {preset_id} 不存在"
        )

    # 创建场景
    scene_id = f"ua_scene_{generate_scene_id()}"
    config = UniformAccelerationConfig(**preset["config"])

    scene = UniformAccelerationScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time(),
    )

    # 保存初始状态用于重置
    scene._initial_state = {
        "initial_position": config.initial_position.copy(),
        "initial_velocity": config.initial_velocity.copy(),
        "acceleration": config.acceleration.copy(),
    }

    scenes[scene_id] = scene
    trajectory_history[scene_id] = []

    logger.info(f"创建匀变速直线运动场景: {scene_id} (预设: {preset_id})")

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "status": "created"
    }


@router.post("/scenes", response_model=Dict[str, str])
async def create_uniform_acceleration_scene(config: UniformAccelerationConfig):
    """
    创建自定义匀变速直线运动场景

    Args:
        config: 匀变速直线运动配置

    Returns:
        创建的场景 ID
    """
    scene_id = f"ua_scene_{generate_scene_id()}"

    scene = UniformAccelerationScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time(),
    )

    # 保存初始状态用于重置
    scene._initial_state = {
        "initial_position": config.initial_position.copy(),
        "initial_velocity": config.initial_velocity.copy(),
        "acceleration": config.acceleration.copy(),
    }

    scenes[scene_id] = scene
    trajectory_history[scene_id] = []

    logger.info(f"创建匀变速直线运动场景: {scene_id}")

    return {
        "scene_id": scene_id,
        "status": "created"
    }


@router.get("/scenes/{scene_id}", response_model=Dict[str, Any])
async def get_uniform_acceleration_scene(scene_id: str):
    """
    获取匀变速直线运动场景详情

    Args:
        scene_id: 场景 ID

    Returns:
        场景详细信息
    """
    if scene_id not in scenes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"场景 {scene_id} 不存在"
        )

    scene = scenes[scene_id]

    return {
        "scene_id": scene.scene_id,
        "config": scene.config.model_dump(),
        "running": scene.running,
        "paused": scene.paused,
        "current_time": scene.current_time,
        "tick": scene.tick,
        "created_at": scene.created_at,
    }


@router.delete("/scenes/{scene_id}", response_model=SuccessResponse)
async def delete_uniform_acceleration_scene(scene_id: str):
    """
    删除匀变速直线运动场景

    Args:
        scene_id: 场景 ID

    Returns:
        删除结果
    """
    if scene_id not in scenes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"场景 {scene_id} 不存在"
        )

    # 停止仿真
    if scene_id in simulation_tasks:
        simulation_tasks[scene_id].cancel()
        del simulation_tasks[scene_id]

    del scenes[scene_id]
    if scene_id in trajectory_history:
        del trajectory_history[scene_id]

    logger.info(f"删除匀变速直线运动场景: {scene_id}")

    return SuccessResponse(success=True, message="场景已删除")


@router.get("/scenes/{scene_id}/trajectory", response_model=List[List[float]])
async def get_scene_trajectory(scene_id: str):
    """
    获取场景轨迹数据

    Args:
        scene_id: 场景 ID

    Returns:
        轨迹点列表
    """
    if scene_id not in scenes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"场景 {scene_id} 不存在"
        )

    return trajectory_history.get(scene_id, [])


# ============== WebSocket 控制函数 ==============

async def start_uniform_acceleration_simulation(scene_id: str, manager):
    """
    启动匀变速直线运动仿真

    Args:
        scene_id: 场景 ID
        manager: WebSocket 管理器
    """
    if scene_id not in scenes:
        logger.error(f"场景 {scene_id} 不存在")
        return

    scene = scenes[scene_id]

    if scene.running:
        logger.warning(f"场景 {scene_id} 已在运行中")
        return

    # 如果之前是暂停状态，恢复运行
    if scene.paused:
        scene.paused = False
        scene.running = True
        logger.info(f"恢复匀变速直线运动仿真: {scene_id}")
        return

    # 启动新仿真
    scene.running = True
    scene.paused = False

    # 创建仿真任务
    simulation_tasks[scene_id] = asyncio.create_task(
        uniform_acceleration_simulation_loop(scene_id, manager)
    )

    logger.info(f"启动匀变速直线运动仿真: {scene_id}")


async def pause_uniform_acceleration_simulation(scene_id: str):
    """
    暂停匀变速直线运动仿真

    Args:
        scene_id: 场景 ID
    """
    if scene_id not in scenes:
        logger.error(f"场景 {scene_id} 不存在")
        return

    scene = scenes[scene_id]
    scene.paused = True
    scene.running = False

    logger.info(f"暂停匀变速直线运动仿真: {scene_id}")


async def reset_uniform_acceleration_simulation(scene_id: str):
    """
    重置匀变速直线运动仿真

    Args:
        scene_id: 场景 ID
    """
    if scene_id not in scenes:
        logger.error(f"场景 {scene_id} 不存在")
        return

    scene = scenes[scene_id]

    # 停止当前仿真
    scene.running = False
    scene.paused = False

    # 取消仿真任务
    if scene_id in simulation_tasks:
        simulation_tasks[scene_id].cancel()
        del simulation_tasks[scene_id]

    # 重置状态
    scene.current_time = 0.0
    scene.tick = 0

    # 恢复初始配置
    if scene._initial_state:
        scene.config.initial_position = scene._initial_state["initial_position"].copy()
        scene.config.initial_velocity = scene._initial_state["initial_velocity"].copy()
        scene.config.acceleration = scene._initial_state["acceleration"].copy()

    # 重新初始化 PhysicsEngine
    scene.engine = PhysicsEngine()
    scene.engine.set_gravity([0, 0, 0])

    # 重新计算力
    scene.force = [
        scene.config.mass * scene.config.acceleration[0],
        scene.config.mass * scene.config.acceleration[1],
        scene.config.mass * scene.config.acceleration[2],
    ]

    scene.body_id = scene.engine.add_body(
        shape=scene.config.shape,
        mass=scene.config.mass,
        position=scene.config.initial_position,
        velocity=scene.config.initial_velocity,
        rotation=[0, 0, 0, 1],
        radius=scene.config.radius,
    )

    scene.engine.add_force_to_body(scene.body_id, scene.force)

    # 清空轨迹
    trajectory_history[scene_id] = []

    logger.info(f"重置匀变速直线运动仿真: {scene_id}")
