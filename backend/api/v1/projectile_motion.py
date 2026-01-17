"""
抛体运动场景 API

物理原理:
- 水平方向: 匀速直线运动 (不受外力)
- 竖直方向: 匀变速直线运动 (受重力)

核心公式 (Chrono 自动计算):
- x(t) = x₀ + v₀ₓ·t
- y(t) = y₀ + v₀ᵧ·t - ½·g·t²
- vₓ(t) = v₀ₓ (恒定)
- vᵧ(t) = v₀ᵧ - g·t

⭐ 严格使用 Chrono 引擎实现 ⭐
- 使用 system.SetGravitation() 设置重力
- 使用 system.DoStepDynamics(dt) 让 Chrono 自动计算物理状态
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import Dict, List, Optional, Any
import asyncio
import uuid
import time as time_module

from schemas import (
    SceneCreateRequest,
    SceneResponse,
    SuccessResponse,
    ObjectState,
    ServerMessage,
    create_state_message,
    SceneParams,
)
from utils.logging import logger
from utils.id_generator import generate_object_id, generate_scene_id
from core.physics_engine import PhysicsEngine
from pydantic import BaseModel

router = APIRouter()


# ============== 自定义请求模型 ==============

class ProjectileMotionSceneCreateRequest(BaseModel):
    """抛体运动场景创建请求（不要求 type 字段）"""
    name: str
    params: SceneParams
    description: Optional[str] = None

# ============== 数据模型 ==============

class ProjectileMotionConfig(BaseModel):
    """抛体运动配置"""
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    initial_position: List[float] = Field(default=[0, 0, 0], description="初始位置 [x, y, z] (m)")
    initial_velocity: List[float] = Field(default=[10, 10, 0], description="初速度 [vx, vy, vz] (m/s)")
    gravity: float = Field(default=9.81, description="重力加速度 (m/s²)", ge=0.0, le=50.0)
    shape: str = Field(default="sphere", description="物体形状")
    color: str = Field(default="#EF4444", description="物体颜色")
    radius: float = Field(default=0.5, description="球体半径 (m)")


class ProjectileMotionScene:
    """
    抛体运动场景 - 严格使用 Chrono 引擎

    Chrono 实现原理:
    1. 创建 Chrono 物理系统
    2. 设置重力加速度 g = 9.81 m/s² (向下)
    3. 创建刚体，设置初始位置和初速度
    4. 调用 system.DoStepDynamics(dt) 让 Chrono 自动计算物理状态

    ⭐ 关键：不手动计算物理公式，让 Chrono 引擎处理所有物理计算！
    """

    def __init__(
        self,
        scene_id: str,
        config: ProjectileMotionConfig,
        created_at: float,
    ):
        self.scene_id = scene_id
        self.config = config
        self.created_at = created_at
        self.running = False
        self.paused = False
        self.current_time = 0.0
        self.tick = 0

        # 轨迹历史
        self.trajectory = []

        # ⭐ Chrono PhysicsEngine 实例
        self.engine = PhysicsEngine()

        # ⭐ 设置重力 (Chrono 原生重力系统)
        self.engine.set_gravity([0, -config.gravity, 0])

        # 添加物体到物理引擎
        self.body_id = self.engine.add_body(
            shape=config.shape,
            mass=config.mass,
            position=config.initial_position,
            velocity=config.initial_velocity,
            rotation=[0, 0, 0, 1],  # 单位四元数（无旋转）
            radius=config.radius,
        )

        logger.info(f"ProjectileMotionScene {scene_id} 初始化完成，使用 Chrono PhysicsEngine")
        logger.info(f"  质量: {config.mass} kg")
        logger.info(f"  初始位置: {config.initial_position} m")
        logger.info(f"  初速度: {config.initial_velocity} m/s")
        logger.info(f"  重力加速度: {config.gravity} m/s² (向下)")
        logger.info(f"  ⭐ Chrono 会自动计算抛体轨迹")

    def step(self, dt: float) -> ObjectState:
        """
        物理步进 - 使用 Chrono 引擎

        ⭐ 关键：调用 engine.step(dt) 内部会执行 system.DoStepDynamics(dt)
        Chrono 会自动计算：
        - 重力作用下的速度变化
        - 位置更新
        - 所有物理约束

        Returns:
            ObjectState: 当前物体状态
        """
        # ⭐ 让 Chrono 物理引擎计算下一帧状态
        self.engine.step(dt)

        self.current_time += dt
        self.tick += 1

        # 获取物体状态
        pos = self.engine.get_body_position(self.body_id)
        vel = self.engine.get_body_velocity(self.body_id)

        # 记录轨迹
        self.trajectory.append({
            'tick': self.tick,
            'time': self.current_time,
            'position': pos,
            'velocity': vel
        })

        # 落地检测（y <= 0）
        if pos[1] <= 0:
            logger.info(f"物体落地: t={self.current_time:.2f}s, x={pos[0]:.2f}m")
            self.running = False

        return ObjectState(
            id=f"obj_{self.scene_id}",
            position=pos,
            rotation=[0, 0, 0, 1],
            velocity=vel
        )

    def get_trajectory(self, start_tick: int = 0, end_tick: Optional[int] = None) -> List[Dict]:
        """获取轨迹数据"""
        if end_tick is None:
            return self.trajectory[start_tick:]
        return self.trajectory[start_tick:end_tick]

    def reset(self):
        """重置场景"""
        self.current_time = 0.0
        self.tick = 0
        self.trajectory = []
        self.running = False
        self.paused = False

        # 重新初始化引擎
        self.engine = PhysicsEngine()
        self.engine.set_gravity([0, -self.config.gravity, 0])
        self.body_id = self.engine.add_body(
            shape=self.config.shape,
            mass=self.config.mass,
            position=self.config.initial_position,
            velocity=self.config.initial_velocity,
            rotation=[0, 0, 0, 1],
            radius=self.config.radius,
        )

        logger.info(f"场景已重置: {self.scene_id}")


# ============== 场景存储 ==============

# 场景 ID -> 场景实例
scenes: Dict[str, ProjectileMotionScene] = {}

# 物体状态历史 (用于轨迹)
trajectory_history: Dict[str, List[List[float]]] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}


# ============== 预设场景配置 ==============

PRESETS = [
    {
        "preset_id": "pm_horizontal",
        "name": "平抛运动",
        "description": "物体水平抛出后在重力作用下的运动",
        "config": {
            "initial_position": [0, 10, 0],   # 10 米高度
            "initial_velocity": [10, 0, 0],   # 10 m/s 水平速度
            "gravity": 9.81,
            "mass": 1.0,
            "radius": 0.5,
            "color": "#EF4444"
        },
        "theory": {
            "flight_time": 1.43,  # t = √(2h/g) = √(20/9.81)
            "range": 14.3,        # x = v₀ₓ·t = 10 * 1.43
            "note": "飞行时间 ≈ 1.43s, 水平射程 ≈ 14.3m"
        }
    },
    {
        "preset_id": "pm_oblique",
        "name": "斜抛运动 (45°)",
        "description": "物体以 45° 角斜抛的经典案例",
        "config": {
            "initial_position": [0, 0, 0],
            "initial_velocity": [14.1, 14.1, 0],  # v₀ = 20 m/s, 45° 分解
            "gravity": 9.81,
            "mass": 1.0,
            "radius": 0.5,
            "color": "#F59E0B"
        },
        "theory": {
            "flight_time": 2.88,  # t = 2v₀ᵧ/g = 2*14.1/9.81
            "range": 40.8,        # R = v₀²·sin(2θ)/g = 400*sin(90°)/9.81
            "max_height": 10.1,   # H = v₀ᵧ²/(2g) = 14.1²/(2*9.81)
            "note": "飞行时间 ≈ 2.88s, 最大射程 ≈ 40.8m"
        }
    },
    {
        "preset_id": "pm_high_angle",
        "name": "高角度抛射 (60°)",
        "description": "以 60° 角抛射，高射程但飞行时间短",
        "config": {
            "initial_position": [0, 0, 0],
            "initial_velocity": [10, 17.3, 0],  # v₀ = 20 m/s, 60° 分解
            "gravity": 9.81,
            "mass": 1.0,
            "radius": 0.5,
            "color": "#8B5CF6"
        },
        "theory": {
            "flight_time": 3.53,  # t = 2v₀ᵧ/g = 2*17.3/9.81
            "range": 35.3,        # R = v₀²·sin(120°)/g
            "max_height": 15.3,   # H = v₀ᵧ²/(2g) = 17.3²/(2*9.81)
            "note": "飞行时间 ≈ 3.53s, 最大射程 ≈ 35.3m"
        }
    },
]


# ============== RESTful API 端点 ==============

@router.get("/presets")
async def get_presets():
    """获取预设场景列表"""
    return {"presets": PRESETS}


@router.post("/presets/{preset_id}")
async def create_scene_from_preset(preset_id: str):
    """从预设创建场景"""
    # 查找预设
    preset = next((p for p in PRESETS if p["preset_id"] == preset_id), None)
    if not preset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"预设 {preset_id} 不存在"
        )

    # 创建场景（过滤 None 值以保持一致性）
    config_dict = {k: v for k, v in preset["config"].items() if v is not None}
    scene_id = f"pm_scene_{uuid.uuid4().hex[:12]}"
    config = ProjectileMotionConfig(**config_dict)
    scene = ProjectileMotionScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "type": "projectile_motion",
        "params": config.model_dump(),
        "theory": preset.get("theory", {}),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.post("/scenes")
async def create_custom_scene(request: ProjectileMotionSceneCreateRequest):
    """创建自定义场景"""
    # 过滤掉 None 值，让 Pydantic 使用默认值
    params_dict = {k: v for k, v in request.params.model_dump().items() if v is not None}
    config = ProjectileMotionConfig(**params_dict)
    scene_id = f"pm_scene_{uuid.uuid4().hex[:12]}"
    scene = ProjectileMotionScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": request.name,
        "type": "projectile_motion",
        "params": config.model_dump(),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.get("/scenes/{scene_id}")
async def get_scene(scene_id: str):
    """获取场景详情"""
    # 如果场景不存在，使用默认配置自动创建
    if scene_id not in scenes:
        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")
        default_config = ProjectileMotionConfig()
        scene = ProjectileMotionScene(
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
    
    # 获取所有物体状态
    bodies = scene.engine.get_all_bodies_states()
    
    return {
        "scene_id": scene_id,
        "name": f"抛体运动场景 {scene_id}",
        "type": "projectile_motion",
        "params": scene.config.model_dump(),
        "status": "running" if scene.running else "paused" if scene.paused else "ready",
        "created_at": scene.created_at,
        "bodies": bodies,
        "time": scene.current_time
    }


@router.delete("/scenes/{scene_id}")
async def delete_scene(scene_id: str):
    """删除场景"""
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

    return SuccessResponse(message=f"场景 {scene_id} 已删除")


@router.get("/scenes/{scene_id}/trajectory")
async def get_trajectory(scene_id: str, start_tick: int = 0, end_tick: Optional[int] = None):
    """获取轨迹数据"""
    if scene_id not in scenes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"场景 {scene_id} 不存在"
        )

    scene = scenes[scene_id]
    trajectory = scene.get_trajectory(start_tick, end_tick)

    return {"scene_id": scene_id, "trajectory": trajectory}


# ============== WebSocket 控制端点（由 websocket.py 调用）==============

async def start_projectile_motion_simulation(scene_id: str, manager, dt: float = 1/60):
    """
    抛体运动仿真循环

    Args:
        scene_id: 场景 ID
        manager: WebSocketManager 实例
        dt: 时间步长
    """
    # 如果场景不存在，使用默认配置自动创建
    if scene_id not in scenes:
        logger.info(f"场景 {scene_id} 不存在，使用默认配置自动创建")
        default_config = ProjectileMotionConfig()
        scene = ProjectileMotionScene(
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
        logger.info(f"自动创建抛体运动场景: {scene_id}")
    else:
        scene = scenes[scene_id]
    scene.running = True
    scene.paused = False

    logger.info(f"抛体运动仿真启动: {scene_id}")
    logger.info(f"  ⭐ 使用 Chrono 引擎自动计算物理状态")

    try:
        while scene.running and not scene.paused:
            # ⭐ 使用 Chrono 引擎步进
            object_state = scene.step(dt)

            # 发送状态更新
            state_msg = create_state_message(
                simulation_id=scene_id,
                tick=scene.tick,
                time=scene.current_time,
                objects=[object_state]
            )
            await manager.send_to_subscribers(scene_id, state_msg.dict())

            # 检查是否落地
            if not scene.running:
                break

            await asyncio.sleep(dt)

    except Exception as e:
        logger.error(f"仿真错误: {e}")

    finally:
        scene.running = False


def pause_projectile_motion_simulation(scene_id: str):
    """暂停抛体运动仿真"""
    if scene_id in scenes:
        scenes[scene_id].paused = True
        logger.info(f"仿真已暂停: {scene_id}")


def reset_projectile_motion_simulation(scene_id: str):
    """重置抛体运动仿真"""
    if scene_id in scenes:
        scenes[scene_id].reset()
        logger.info(f"仿真已重置: {scene_id}")


async def add_object_to_projectile_scene(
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
    向抛体运动场景添加物体
    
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
    if scene_id not in scenes:
        logger.warning(f"场景 {scene_id} 不存在")
        return None
    
    scene = scenes[scene_id]
    
    # 使用场景的引擎添加物体
    body_id = scene.engine.add_body(
        shape=object_type,
        mass=mass,
        position=position,
        velocity=velocity,
        radius=radius if radius else 0.5,
    )
    
    logger.info(f"已向场景 {scene_id} 添加物体: {body_id}")
    return body_id


def remove_object_from_projectile_scene(scene_id: str, object_id: str) -> bool:
    """从抛体运动场景删除物体"""
    if scene_id not in scenes:
        return False
    scene = scenes[scene_id]
    return scene.engine.remove_body(object_id)


def clear_objects_from_projectile_scene(scene_id: str) -> int:
    """清除抛体运动场景中的所有物体"""
    if scene_id not in scenes:
        return 0
    scene = scenes[scene_id]
    return scene.engine.clear_all_bodies()

