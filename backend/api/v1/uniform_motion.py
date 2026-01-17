"""
匀速直线运动场景 API

物理公式:
- 位置: x = x₀ + v·t
- 速度: v = v₀ (恒定)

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

class UniformMotionConfig(BaseModel):
    """匀速直线运动配置"""
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    initial_position: List[float] = Field(default=[0, 0, 0], description="初始位置 [x, y, z] (m)")
    initial_velocity: List[float] = Field(default=[1, 0, 0], description="初始速度 [vx, vy, vz] (m/s)")
    shape: str = Field(default="sphere", description="物体形状")
    color: str = Field(default="#3B82F6", description="物体颜色")
    radius: float = Field(default=0.5, description="球体半径 (m)")


class UniformMotionScene:
    """匀速直线运动场景 - 基于 Chrono PhysicsEngine"""

    def __init__(
        self,
        scene_id: str,
        config: UniformMotionConfig,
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

        # 匀速运动：关闭重力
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

        logger.info(f"UniformMotionScene {scene_id} 初始化完成，使用 Chrono PhysicsEngine")


# ============== 场景存储 ==============

# 场景 ID -> 场景配置
scenes: Dict[str, UniformMotionScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}

# 物体状态历史 (用于轨迹)
trajectory_history: Dict[str, List[List[float]]] = {}


# ============== 仿真循环 ==============

async def uniform_motion_simulation_loop(
    scene_id: str,
    manager,
    dt: float = 1/60
):
    """
    匀速直线运动仿真循环 - 使用 Chrono PhysicsEngine

    Args:
        scene_id: 场景 ID
        manager: WebSocket 管理器
        dt: 时间步长 (s)
    """
    # 如果场景不存在，使用默认配置自动创建
    if scene_id not in scenes:
        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")
        default_config = UniformMotionConfig()
        scene = UniformMotionScene(
            scene_id=scene_id,
            config=default_config,
            created_at=time_module.time(),
        )
        # 保存初始状态用于重置
        scene._initial_state = {
            "initial_position": default_config.initial_position.copy(),
            "initial_velocity": default_config.initial_velocity.copy(),
        }
        scenes[scene_id] = scene
        trajectory_history[scene_id] = []
        logger.info(f"自动创建匀速直线运动场景: {scene_id}")
    else:
        scene = scenes[scene_id]
    config = scene.config

    logger.info(f"匀速直线运动仿真启动: {scene_id}")
    logger.info(f"  初始位置: {config.initial_position}")
    logger.info(f"  初始速度: {config.initial_velocity}")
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

            # 构建状态消息 - 获取所有物体的状态（关键修复！）
            all_bodies_states = scene.engine.get_all_bodies_states()
            
            # 为每个物体添加颜色信息
            bodies_with_color = {}
            for body_id, body_state in all_bodies_states.items():
                # 使用初始物体的颜色，或生成默认颜色
                color = config.color if body_id == scene.body_id else "#6366f1"
                bodies_with_color[body_id] = {
                    "position": body_state["position"],
                    "velocity": body_state["velocity"],
                    "rotation": body_state["rotation"],
                    "color": color,
                }
            
            # 手动构建状态消息（不使用 create_state_message）
            state_msg = {
                "type": "STATE_UPDATE",
                "timestamp": int(time_module.time() * 1000),
                "payload": {
                    "simulation_id": scene_id,
                    "tick": scene.tick,
                    "time": scene.current_time,
                    "bodies": bodies_with_color
                }
            }

            # 发送给订阅者
            await manager.send_to_subscribers(scene_id, state_msg)

            # 控制帧率
            await asyncio.sleep(dt)

    except asyncio.CancelledError:
        logger.info(f"仿真被取消: {scene_id}")
    except Exception as e:
        logger.error(f"仿真循环异常: {scene_id}: {e}")
    finally:
        scene.running = False
        logger.info(f"匀速直线运动仿真结束: {scene_id}")


# ============== API 端点 ==============

@router.get("/presets", response_model=Dict[str, Any])
async def list_uniform_motion_presets():
    """
    获取匀速直线运动预设场景列表

    返回可用的预设场景配置
    """
    presets_list = [
        {
            "id": "um_horizontal",
            "name": "水平匀速运动",
            "description": "物体沿水平方向做匀速直线运动",
            "type": "uniform_motion",
            "config": {
                "mass": 1.0,
                "initial_position": [0, 1, 0],  # 1 米高度
                "initial_velocity": [2, 0, 0],  # 2 m/s 水平速度
                "shape": "sphere",
                "color": "#3B82F6",  # 蓝色
                "radius": 0.5
            }
        },
        {
            "id": "um_vertical",
            "name": "竖直匀速运动",
            "description": "物体沿竖直方向做匀速直线运动",
            "type": "uniform_motion",
            "config": {
                "mass": 1.0,
                "initial_position": [0, 0, 0],
                "initial_velocity": [0, 1, 0],  # 1 m/s 竖直速度
                "shape": "sphere",
                "color": "#10B981",  # 绿色
                "radius": 0.5
            }
        },
    ]

    # 为前端添加 preset_id 字段（与 id 相同）
    for preset in presets_list:
        preset["preset_id"] = preset["id"]

    return {"presets": presets_list}


@router.post("/presets/{preset_id}", response_model=Dict[str, str])
async def create_uniform_motion_preset(preset_id: str):
    """
    根据预设 ID 创建匀速直线运动场景

    Args:
        preset_id: 预设场景 ID

    Returns:
        创建的场景信息
    """
    # 获取预设列表
    result = await list_uniform_motion_presets()
    presets_list = result["presets"]
    preset = next((p for p in presets_list if p["id"] == preset_id), None)

    if not preset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"预设场景 {preset_id} 不存在"
        )

    # 创建场景
    scene_id = f"um_scene_{generate_scene_id()}"
    config = UniformMotionConfig(**preset["config"])

    scene = UniformMotionScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time(),
    )

    # 保存初始状态用于重置
    scene._initial_state = {
        "initial_position": config.initial_position.copy(),
        "initial_velocity": config.initial_velocity.copy(),
    }

    scenes[scene_id] = scene
    trajectory_history[scene_id] = []

    logger.info(f"创建匀速直线运动场景: {scene_id} (预设: {preset_id})")

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "status": "created"
    }


@router.post("/scenes", response_model=Dict[str, str])
async def create_uniform_motion_scene(config: UniformMotionConfig):
    """
    创建自定义匀速直线运动场景

    Args:
        config: 匀速直线运动配置

    Returns:
        创建的场景 ID
    """
    scene_id = f"um_scene_{generate_scene_id()}"

    scene = UniformMotionScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time(),
    )

    # 保存初始状态用于重置
    scene._initial_state = {
        "initial_position": config.initial_position.copy(),
        "initial_velocity": config.initial_velocity.copy(),
    }

    scenes[scene_id] = scene
    trajectory_history[scene_id] = []

    logger.info(f"创建匀速直线运动场景: {scene_id}")

    return {
        "scene_id": scene_id,
        "status": "created"
    }


@router.get("/scenes/{scene_id}", response_model=Dict[str, Any])
async def get_uniform_motion_scene(scene_id: str):
    """
    获取匀速直线运动场景详情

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
async def delete_uniform_motion_scene(scene_id: str):
    """
    删除匀速直线运动场景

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

    logger.info(f"删除匀速直线运动场景: {scene_id}")

    return SuccessResponse(success=True, message="场景已删除")


async def get_scene(scene_id: str):
    """
    获取场景详情（用于 STATE_UPDATE 消息）

    Args:
        scene_id: 场景 ID

    Returns:
        场景状态字典
    """
    if scene_id not in scenes:
        logger.warning(f"场景 {scene_id} 不存在")
        return None

    scene = scenes[scene_id]

    # 获取所有物体状态
    bodies = scene.engine.get_all_bodies_states()

    return {
        "scene_id": scene_id,
        "name": f"匀速直线运动场景 {scene_id}",
        "type": "uniform_motion",
        "params": scene.config.model_dump(),
        "status": "running" if scene.running else "paused" if scene.paused else "ready",
        "created_at": scene.created_at,
        "bodies": bodies,
        "time": scene.current_time
    }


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

async def start_uniform_motion_simulation(scene_id: str, manager):
    """
    启动匀速直线运动仿真

    Args:
        scene_id: 场景 ID
        manager: WebSocket 管理器
    """
    # 如果场景不存在，使用默认配置自动创建
    # 如果场景不存在，使用默认配置自动创建
    if scene_id not in scenes:
        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")
        default_config = UniformMotionConfig()
        scene = UniformMotionScene(
            scene_id=scene_id,
            config=default_config,
            created_at=time_module.time(),
        )
        # 保存初始状态用于重置
        scene._initial_state = {
            "initial_position": default_config.initial_position.copy(),
            "initial_velocity": default_config.initial_velocity.copy(),
        }
        scenes[scene_id] = scene
        trajectory_history[scene_id] = []
        logger.info(f"自动创建匀速直线运动场景: {scene_id}")
    else:
        scene = scenes[scene_id]

    if scene.running:
        logger.warning(f"场景 {scene_id} 已在运行中")
        return

    # 如果之前是暂停状态，恢复运行
    if scene.paused:
        scene.paused = False
        scene.running = True
        logger.info(f"恢复匀速直线运动仿真: {scene_id}")
        return

    # 启动新仿真
    scene.running = True
    scene.paused = False

    # 创建仿真任务
    simulation_tasks[scene_id] = asyncio.create_task(
        uniform_motion_simulation_loop(scene_id, manager)
    )

    logger.info(f"启动匀速直线运动仿真: {scene_id}")


async def pause_uniform_motion_simulation(scene_id: str):
    """
    暂停匀速直线运动仿真

    Args:
        scene_id: 场景 ID
    """
    # 如果场景不存在，使用默认配置自动创建
    if scene_id not in scenes:
        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")
        default_config = UniformMotionConfig()
        scene = UniformMotionScene(
            scene_id=scene_id,
            config=default_config,
            created_at=time_module.time(),
        )
        # 保存初始状态用于重置
        scene._initial_state = {
            "initial_position": default_config.initial_position.copy(),
            "initial_velocity": default_config.initial_velocity.copy(),
        }
        scenes[scene_id] = scene
        trajectory_history[scene_id] = []
        logger.info(f"自动创建匀速直线运动场景: {scene_id}")
    else:
        scene = scenes[scene_id]
    scene.paused = True
    scene.running = False

    logger.info(f"暂停匀速直线运动仿真: {scene_id}")


async def reset_uniform_motion_simulation(scene_id: str):
    """
    重置匀速直线运动仿真

    Args:
        scene_id: 场景 ID
    """
    # 如果场景不存在，使用默认配置自动创建
    if scene_id not in scenes:
        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")
        default_config = UniformMotionConfig()
        scene = UniformMotionScene(
            scene_id=scene_id,
            config=default_config,
            created_at=time_module.time(),
        )
        # 保存初始状态用于重置
        scene._initial_state = {
            "initial_position": default_config.initial_position.copy(),
            "initial_velocity": default_config.initial_velocity.copy(),
        }
        scenes[scene_id] = scene
        trajectory_history[scene_id] = []
        logger.info(f"自动创建匀速直线运动场景: {scene_id}")
    else:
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

    # 重新初始化 PhysicsEngine
    scene.engine = PhysicsEngine()
    scene.engine.set_gravity([0, 0, 0])
    scene.body_id = scene.engine.add_body(
        shape=scene.config.shape,
        mass=scene.config.mass,
        position=scene.config.initial_position,
        velocity=scene.config.initial_velocity,
        rotation=[0, 0, 0, 1],
        radius=scene.config.radius,
    )

    # 清空轨迹
    trajectory_history[scene_id] = []

    logger.info(f"重置匀速直线运动仿真: {scene_id}")


# ============== 物体管理 ==============

async def add_object_to_uniform_scene(
    scene_id: str,
    object_type: str,
    mass: float,
    position: list,
    velocity: list,
    radius: float = None,
    size: list = None,
    height: float = None,
):
    """
    向匀速直线运动场景添加物体

    Args:
        scene_id: 场景 ID
        object_type: 物体类型 (sphere, box, cylinder)
        mass: 质量 (kg)
        position: 初始位置 [x, y, z] (m)
        velocity: 初始速度 [vx, vy, vz] (m/s)
        radius: 球体/圆柱体半径 (m)
        size: 立方体尺寸 [x, y, z] (m)
        height: 圆柱体高度 (m)

    Returns:
        添加的物体 ID
    """
    logger.info(f"========== DEBUG add_object_to_uniform_scene called: scene_id={scene_id}, type={object_type}, radius={radius}, height={height} ==========")
    print(f"========== DEBUG add_object_to_uniform_scene called: scene_id={scene_id}, type={object_type}, radius={radius}, height={height} ==========")
    logger.info(f"========== Current scenes: {list(scenes.keys())} ==========")

    if scene_id not in scenes:
        logger.warning(f"场景 {scene_id} 不存在")
        return None

    scene = scenes[scene_id]
    logger.info(f"========== Scene found: {scene_id}, engine: {scene.engine} ==========")
    print(f"========== Scene found: {scene_id}, engine: {scene.engine} ==========")

    # 添加物体到物理引擎
    # 根据物体类型设置默认参数
    logger.info(f"========== About to set default parameters for object_type={object_type} ==========")
    if object_type == 'sphere':
        final_radius = radius if radius is not None else 0.5
        final_size = None
        final_height = None
    elif object_type == 'cylinder':
        final_radius = radius if radius is not None else 0.5
        final_size = None
        final_height = height if height is not None else 1.0
        logger.info(f"========== Cylinder parameters: final_radius={final_radius}, final_height={final_height} ==========")
    elif object_type == 'box':
        final_radius = None
        final_size = size if size is not None else [1, 1, 1]
        final_height = None
    else:
        final_radius = 0.5
        final_size = None
        final_height = None

    body_id = scene.engine.add_body(
        shape=object_type,
        mass=mass,
        position=position,
        velocity=velocity,
        rotation=[0, 0, 0, 1],  # 默认无旋转
        radius=final_radius,
        size=final_size,
        height=final_height,
    )
    
    logger.info(f"向场景 {scene_id} 添加物体: {body_id}, 类型: {object_type}")

    return body_id


async def remove_object_from_uniform_scene(
    scene_id: str,
    object_id: str,
):
    """
    从匀速直线运动场景删除物体

    Args:
        scene_id: 场景 ID
        object_id: 物体 ID

    Returns:
        是否成功删除
    """
    if scene_id not in scenes:
        logger.warning(f"场景 {scene_id} 不存在")
        return False

    scene = scenes[scene_id]

    # 从物理引擎中删除物体
    try:
        scene.engine.remove_body(object_id)
        logger.info(f"从场景 {scene_id} 删除物体: {object_id}")
        return True
    except ValueError as e:
        logger.warning(f"删除物体失败: {e}")
        return False


async def clear_objects_from_uniform_scene(
    scene_id: str,
):
    """
    清除匀速直线运动场景中的所有物体

    Args:
        scene_id: 场景 ID

    Returns:
        清除的物体数量
    """
    if scene_id not in scenes:
        logger.warning(f"场景 {scene_id} 不存在")
        return 0

    scene = scenes[scene_id]

    # 获取当前物体数量
    body_count = len(scene.engine.bodies)

    # 重置物理引擎(清除所有物体)
    scene.engine.reset()

    logger.info(f"从场景 {scene_id} 清除了 {body_count} 个物体")

    return body_count
