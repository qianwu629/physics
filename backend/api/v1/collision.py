"""
碰撞检测与动量守恒场景 API

物理场景:
- 完全弹性碰撞 (e=1): 动量守恒 + 动能守恒
- 非弹性碰撞 (0<e<1): 动量守恒 + 能量损失
- 完全非弹性碰撞 (e=0): 动量守恒 + 最大能量损失

基于 Chrono PhysicsEngine 实现
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import Dict, List, Optional, Any, Tuple
import asyncio
import time as time_module

from schemas import (
    SceneCreateRequest,
    SceneResponse,
    SuccessResponse,
    ObjectState,
    ServerMessage,
    create_state_message,
    create_info_message,
    create_error_message,
)
from utils.logging import logger
from utils.id_generator import generate_object_id, generate_scene_id
from core.physics_engine import PhysicsEngine

router = APIRouter()

# ============== 数据模型 ==============

class CollisionConfig(BaseModel):
    """碰撞场景配置"""
    # 物体 1
    mass1: float = Field(default=1.0, description="物体 1 质量 (kg)", ge=0.1, le=100)
    pos1: List[float] = Field(default=[-2, 0, 0], description="物体 1 初始位置 [x, y, z] (m)")
    vel1: List[float] = Field(default=[2, 0, 0], description="物体 1 初始速度 [vx, vy, vz] (m/s)")

    # 物体 2
    mass2: float = Field(default=1.0, description="物体 2 质量 (kg)", ge=0.1, le=100)
    pos2: List[float] = Field(default=[2, 0, 0], description="物体 2 初始位置 [x, y, z] (m)")
    vel2: List[float] = Field(default=[-1, 0, 0], description="物体 2 初始速度 [vx, vy, vz] (m/s)")

    # 碰撞参数
    restitution: float = Field(default=1.0, description="恢复系数 (e=1 完全弹性, 0<e<1 非弹性, e=0 完全非弹性)", ge=0.0, le=1.0)

    # 物体属性
    shape: str = Field(default="sphere", description="物体形状")
    radius: float = Field(default=0.5, description="球体半径 (m)")
    color1: str = Field(default="#6366f1", description="物体 1 颜色")
    color2: str = Field(default="#f472b6", description="物体 2 颜色")


class CollisionScene:
    """碰撞检测场景 - 基于 Chrono PhysicsEngine"""

    def __init__(
        self,
        scene_id: str,
        config: CollisionConfig,
        created_at: float,
    ):
        self.scene_id = scene_id
        self.config = config
        self.created_at = created_at
        self.running = False
        self.paused = False
        self.current_time = 0.0
        self.tick = 0

        # Chrono PhysicsEngine 实例
        self.engine = PhysicsEngine()

        # 碰撞场景：关闭重力
        self.engine.set_gravity([0, 0, 0])

        # 启用 Chrono 碰撞检测
        self.engine.enable_collision_detection(
            restitution=config.restitution
        )

        # 添加两个物体
        self.body1_id = self.engine.add_body(
            shape=config.shape,
            mass=config.mass1,
            position=config.pos1,
            velocity=config.vel1,
            rotation=[0, 0, 0, 1],
            radius=config.radius,
        )

        self.body2_id = self.engine.add_body(
            shape=config.shape,
            mass=config.mass2,
            position=config.pos2,
            velocity=config.vel2,
            rotation=[0, 0, 0, 1],
            radius=config.radius,
        )

        # 存储初始状态用于重置
        self._initial_config = config.model_dump()

        logger.info(f"CollisionScene {scene_id} 初始化完成 (e={config.restitution})")


# ============== 场景存储 ==============

# 场景 ID -> 场景配置
scenes: Dict[str, CollisionScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}


# ============== 仿真循环 ==============

async def collision_simulation_loop(
    scene_id: str,
    manager,
    dt: float = 1/60,
):
    """
    碰撞仿真循环

    Args:
        scene_id: 场景 ID
        manager: WebSocket 管理器
        dt: 时间步长 (秒)
    """
    scene = scenes.get(scene_id)
    if not scene:
        logger.error(f"场景 {scene_id} 不存在")
        return

    logger.info(f"碰撞仿真循环启动: {scene_id}")
    start_time = time_module.time()

    try:
        while scene.running:
            if not scene.paused:
                # 物理步进
                state = scene.engine.step(dt)
                scene.current_time = state["time"]
                scene.tick = state["tick"]

                # 发送状态更新
                state_msg = create_state_message(
                    simulation_id=scene_id,
                    time=scene.current_time,
                    bodies=state["bodies"]
                )

                await manager.broadcast(state_msg)

            # 60 FPS
            await asyncio.sleep(dt)

    except Exception as e:
        logger.error(f"碰撞仿真循环异常: {e}")
        error_msg = create_error_message(
            code="SIMULATION_ERROR",
            message=f"Collision simulation error: {str(e)}"
        )
        await manager.broadcast(error_msg)
    finally:
        logger.info(f"碰撞仿真循环结束: {scene_id}")


# ============== API 端点 ==============

@router.post("/scenes/collision/elastic", response_model=SceneResponse)
async def create_elastic_collision_scene(request: SceneCreateRequest = None):
    """
    创建完全弹性碰撞场景 (e=1)

    动量守恒: m₁v₁ + m₂v₂ = m₁v₁' + m₂v₂'
    动能守恒: ½m₁v₁² + ½m₂v₂² = ½m₁v₁'² + ½m₂v₂'²
    """
    scene_id = generate_scene_id()

    # 默认配置：两个相同质量的球体对心碰撞
    config = CollisionConfig(
        mass1=1.0,
        pos1=[-2, 0, 0],
        vel1=[2, 0, 0],  # 向右运动
        mass2=1.0,
        pos2=[2, 0, 0],
        vel2=[-2, 0, 0],  # 向左运动
        restitution=1.0,  # 完全弹性碰撞
    )

    scene = CollisionScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time()
    )

    scenes[scene_id] = scene

    logger.info(f"完全弹性碰撞场景已创建: {scene_id}")

    return SceneResponse(
        id=scene_id,
        name="完全弹性碰撞",
        category="mechanics",
        description="动量守恒 + 动能守恒",
        parameters=[],
        presets=[]
    )


@router.post("/scenes/collision/inelastic", response_model=SceneResponse)
async def create_inelastic_collision_scene(request: SceneCreateRequest = None):
    """
    创建非弹性碰撞场景 (0<e<1)

    动量守恒: m₁v₁ + m₂v₂ = m₁v₁' + m₂v₂'
    能量损失: ΔE = ½(1-e²)μ(v₁-v₂)²
    其中 μ = m₁m₂/(m₁+m₂) 为约化质量
    """
    scene_id = generate_scene_id()

    config = CollisionConfig(
        mass1=2.0,
        pos1=[-2, 0, 0],
        vel1=[3, 0, 0],
        mass2=1.0,
        pos2=[2, 0, 0],
        vel2=[-1, 0, 0],
        restitution=0.5,  # 非弹性碰撞
    )

    scene = CollisionScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time()
    )

    scenes[scene_id] = scene

    logger.info(f"非弹性碰撞场景已创建: {scene_id}")

    return SceneResponse(
        id=scene_id,
        name="非弹性碰撞",
        category="mechanics",
        description="动量守恒 + 能量损失",
        parameters=[],
        presets=[]
    )


@router.post("/scenes/collision/perfectly_inelastic", response_model=SceneResponse)
async def create_perfectly_inelastic_collision_scene(request: SceneCreateRequest = None):
    """
    创建完全非弹性碰撞场景 (e=0)

    动量守恒: m₁v₁ + m₂v₂ = (m₁+m₂)v'
    最大能量损失，碰撞后两物体粘合在一起
    """
    scene_id = generate_scene_id()

    config = CollisionConfig(
        mass1=1.5,
        pos1=[-2, 0, 0],
        vel1=[4, 0, 0],
        mass2=1.0,
        pos2=[2, 0, 0],
        vel2=[-2, 0, 0],
        restitution=0.0,  # 完全非弹性碰撞
    )

    scene = CollisionScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time()
    )

    scenes[scene_id] = scene

    logger.info(f"完全非弹性碰撞场景已创建: {scene_id}")

    return SceneResponse(
        id=scene_id,
        name="完全非弹性碰撞",
        category="mechanics",
        description="动量守恒 + 最大能量损失",
        parameters=[],
        presets=[]
    )


@router.post("/simulations/{scene_id}/start")
async def start_collision_simulation(scene_id: str):
    """启动碰撞仿真"""
    scene = scenes.get(scene_id)
    if not scene:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scene {scene_id} not found"
        )

    if scene.running:
        return {"message": "Simulation already running"}

    scene.running = True
    scene.paused = False

    # 导入 WebSocket 管理器（延迟导入避免循环依赖）
    from api.v1.websocket import manager
    from api.v1 import collision

    # 启动仿真循环
    simulation_tasks[scene_id] = asyncio.create_task(
        collision_simulation_loop(scene_id, manager)
    )

    logger.info(f"碰撞仿真已启动: {scene_id}")

    return SuccessResponse(message="Collision simulation started")


@router.post("/simulations/{scene_id}/pause")
async def pause_collision_simulation(scene_id: str):
    """暂停碰撞仿真"""
    scene = scenes.get(scene_id)
    if not scene:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scene {scene_id} not found"
        )

    scene.paused = not scene.paused

    logger.info(f"碰撞仿真 {'已暂停' if scene.paused else '已恢复'}: {scene_id}")

    return SuccessResponse(message=f"Simulation {'paused' if scene.paused else 'resumed'}")


@router.post("/simulations/{scene_id}/reset")
async def reset_collision_simulation(scene_id: str):
    """重置碰撞仿真"""
    scene = scenes.get(scene_id)
    if not scene:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scene {scene_id} not found"
        )

    # 停止仿真
    scene.running = False
    scene.paused = False
    scene.current_time = 0.0
    scene.tick = 0

    # 取消任务
    if scene_id in simulation_tasks:
        simulation_tasks[scene_id].cancel()
        del simulation_tasks[scene_id]

    # 重新初始化场景
    config = CollisionConfig(**scene._initial_config)
    new_scene = CollisionScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time()
    )
    scenes[scene_id] = new_scene

    # 导入 WebSocket 管理器
    from api.v1.websocket import manager

    # 发送重置完成消息
    reset_msg = create_info_message("仿真已重置")
    from api.v1.websocket import manager
    await manager.broadcast(reset_msg)

    logger.info(f"碰撞仿真已重置: {scene_id}")

    return SuccessResponse(message="Collision simulation reset")


# ============== 导出函数（用于 websocket.py 集成）============

async def start_collision_simulation(scene_id: str, manager):
    """启动碰撞仿真（供 websocket.py 调用）"""
    scene = scenes.get(scene_id)
    if not scene:
        logger.error(f"碰撞场景 {scene_id} 不存在")
        return

    if scene.running:
        logger.warning(f"碰撞仿真 {scene_id} 已在运行")
        return

    scene.running = True
    scene.paused = False

    simulation_tasks[scene_id] = asyncio.create_task(
        collision_simulation_loop(scene_id, manager)
    )

    logger.info(f"碰撞仿真已启动: {scene_id}")


async def pause_collision_simulation(scene_id: str):
    """暂停碰撞仿真（供 websocket.py 调用）"""
    scene = scenes.get(scene_id)
    if not scene:
        logger.error(f"碰撞场景 {scene_id} 不存在")
        return

    scene.paused = not scene.paused
    logger.info(f"碰撞仿真 {'已暂停' if scene.paused else '已恢复'}: {scene_id}")


async def reset_collision_simulation(scene_id: str):
    """重置碰撞仿真（供 websocket.py 调用）"""
    scene = scenes.get(scene_id)
    if not scene:
        logger.error(f"碰撞场景 {scene_id} 不存在")
        return

    # 停止仿真
    scene.running = False
    scene.paused = False
    scene.current_time = 0.0
    scene.tick = 0

    # 取消任务
    if scene_id in simulation_tasks:
        simulation_tasks[scene_id].cancel()
        del simulation_tasks[scene_id]

    # 重新初始化场景
    config = CollisionConfig(**scene._initial_config)
    new_scene = CollisionScene(
        scene_id=scene_id,
        config=config,
        created_at=time_module.time()
    )
    scenes[scene_id] = new_scene

    logger.info(f"碰撞仿真已重置: {scene_id}")
