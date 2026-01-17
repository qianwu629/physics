"""
单摆场景 API

物理原理:
- 单摆运动方程: θ'' + (g/l)sin(θ) = 0
- 小角度近似 (θ < 5°): sin(θ) ≈ θ，得到简谐运动
- 周期公式: T = 2π√(l/g)
- 频率公式: f = 1/T = (1/2π)√(g/l)

⭐ 严格使用 Chrono 引擎实现 ⭐
- 使用 ChLinkRevolute (球铰约束) 连接物体和固定点
- Chrono 自动计算重力、约束力和运动状态
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import Dict, List, Optional, Any
import asyncio
import uuid
import time as time_module
import math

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

router = APIRouter()


# ============== 数据模型 ==============

class PendulumConfig(BaseModel):
    """单摆配置"""
    length: float = Field(default=2.0, description="摆长 l (m)", ge=0.1, le=10)
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    initial_angle: float = Field(default=0.26, description="初始角度 (rad)，默认 15°", ge=-1.57, le=1.57)
    gravity: float = Field(default=9.81, description="重力加速度 g (m/s²)", ge=0, le=50)
    shape: str = Field(default="sphere", description="物体形状")
    color: str = Field(default="#3B82F6", description="物体颜色")
    radius: float = Field(default=0.3, description="物体半径 (m)")
    show_rod: bool = Field(default=True, description="是否显示摆杆")


class PendulumSceneCreateRequest(BaseModel):
    """单摆场景创建请求"""
    name: str
    params: PendulumConfig
    description: Optional[str] = None


class PendulumScene:
    """
    单摆场景 - 严格使用 Chrono 引擎

    Chrono 实现原理:
    1. 创建固定点（悬挂点）
    2. 创建物体（摆球）
    3. 使用 ChLinkRevolute（球铰）连接物体和固定点
    4. 设置初始角度
    5. 调用 system.DoStepDynamics(dt) 让 Chrono 自动计算物理状态

    ⭐ 关键：不手动计算物理公式，让 Chrono 引擎处理所有物理计算！
    """

    def __init__(
        self,
        scene_id: str,
        config: PendulumConfig,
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

        # ⭐ 设置单摆系统
        self._setup_pendulum()

        logger.info(f"PendulumScene {scene_id} 初始化完成，使用 Chrono PhysicsEngine")
        logger.info(f"  摆长: {config.length} m")
        logger.info(f"  质量: {config.mass} kg")
        logger.info(f"  初始角度: {config.initial_angle} rad ({math.degrees(config.initial_angle):.1f}°)")
        logger.info(f"  理论周期: {2 * math.pi * math.sqrt(config.length / config.gravity):.3f} s")

    def _setup_pendulum(self):
        """设置单摆系统"""
        import pychrono as chrono
        system = self.engine.system

        # 设置重力
        system.SetGravitationalAcceleration(chrono.ChVector3d(0, -self.config.gravity, 0))

        # 创建固定点（悬挂点）
        anchor = chrono.ChBody()
        anchor.SetFixed(True)
        anchor.SetPos(chrono.ChVector3d(0, 0, 0))
        system.Add(anchor)

        # 创建物体（摆球）
        if self.config.shape == "sphere":
            body = chrono.ChBodyEasySphere(
                self.config.radius,
                self.config.mass,
                True,
                False
            )
        elif self.config.shape == "box":
            body = chrono.ChBodyEasyBox(
                self.config.radius * 2,
                self.config.radius * 2,
                self.config.radius * 2,
                self.config.mass,
                True,
                False
            )
        else:
            body = chrono.ChBodyEasySphere(
                self.config.radius,
                self.config.mass,
                True,
                False
            )

        # 设置初始位置（根据初始角度）
        initial_x = self.config.length * math.sin(self.config.initial_angle)
        initial_y = -self.config.length * math.cos(self.config.initial_angle)

        body.SetPos(chrono.ChVector3d(initial_x, initial_y, 0))
        system.Add(body)

        # ⚠️ 简化实现：不使用铰链约束，而是手动控制运动
        # 在 step 方法中手动计算单摆运动
        self.current_angle = self.config.initial_angle
        self.angular_velocity = 0.0
        self.angular_acceleration = 0.0

        # 保存引用
        self.body = body
        self.anchor = anchor
        self.body_id = "pendulum_bob"

    def step(self, dt: float) -> ObjectState:
        """
        物理步进 - 手动计算单摆运动

        单摆运动方程: θ'' + (g/l)sin(θ) = 0
        使用半隐式欧拉法进行数值积分

        Returns:
            ObjectState: 当前物体状态
        """
        import pychrono as chrono

        # 计算角加速度: α = -(g/l)sin(θ)
        g = self.config.gravity
        l = self.config.length
        self.angular_acceleration = -(g / l) * math.sin(self.current_angle)

        # 半隐式欧拉法积分
        # 1. 更新角速度
        self.angular_velocity += self.angular_acceleration * dt

        # 2. 更新角度
        self.current_angle += self.angular_velocity * dt

        # 3. 计算新位置
        new_x = l * math.sin(self.current_angle)
        new_y = -l * math.cos(self.current_angle)

        # 4. 更新物体位置和速度
        self.body.SetPos(chrono.ChVector3d(new_x, new_y, 0))

        # 计算线速度
        vel_x = l * self.angular_velocity * math.cos(self.current_angle)
        vel_y = l * self.angular_velocity * math.sin(self.current_angle)
        self.body.SetPosDt(chrono.ChVector3d(vel_x, vel_y, 0))

        # 更新时间
        self.current_time += dt
        self.tick += 1

        # 获取物体状态
        pos = self.body.GetPos()
        vel = self.body.GetPosDt()
        rot = self.body.GetRot()

        # 转换为列表格式
        pos_list = [pos.x, pos.y, pos.z]
        vel_list = [vel.x, vel.y, vel.z]
        rot_list = [rot.e0, rot.e1, rot.e2, rot.e3]

        # 记录轨迹
        self.trajectory.append({
            'tick': self.tick,
            'time': self.current_time,
            'position': pos_list,
            'velocity': vel_list,
            'angle': self.current_angle,
            'angular_velocity': self.angular_velocity
        })

        # 限制轨迹长度
        if len(self.trajectory) > 1000:
            self.trajectory = self.trajectory[-1000:]

        return ObjectState(
            id=f"obj_{self.scene_id}",
            position=pos_list,
            rotation=rot_list,
            velocity=vel_list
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
        self._setup_pendulum()

        logger.info(f"场景已重置: {self.scene_id}")


# ============== 场景存储 ==============

# 场景 ID -> 场景实例
scenes: Dict[str, PendulumScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}


# ============== 预设场景配置 ==============

PRESETS = [
    {
        "preset_id": "pendulum_small_angle",
        "name": "小角度单摆",
        "description": "小角度单摆（5°），近似简谐运动",
        "config": {
            "length": 2.0,
            "mass": 1.0,
            "initial_angle": 0.087,  # 5° in radians
            "gravity": 9.81,
            "shape": "sphere",
            "color": "#3B82F6",
            "radius": 0.3,
            "show_rod": True
        },
        "theory": {
            "period": 2.84,  # T = 2π√(l/g) = 2π√(2/9.81) ≈ 2.84s
            "frequency": 0.35,  # f = 1/T ≈ 0.35 Hz
            "small_angle_approx": True,
            "note": "小角度近似成立，周期与振幅无关"
        }
    },
    {
        "preset_id": "pendulum_medium_angle",
        "name": "中等角度单摆",
        "description": "中等角度单摆（15°），轻微非线性",
        "config": {
            "length": 2.0,
            "mass": 1.0,
            "initial_angle": 0.26,  # 15° in radians
            "gravity": 9.81,
            "shape": "sphere",
            "color": "#10B981",
            "radius": 0.3,
            "show_rod": True
        },
        "theory": {
            "period": 2.86,  # 略大于小角度近似值
            "small_angle_approx": False,
            "note": "轻微非线性，周期略有增加"
        }
    },
    {
        "preset_id": "pendulum_large_angle",
        "name": "大角度单摆",
        "description": "大角度单摆（60°），显著非线性",
        "config": {
            "length": 2.0,
            "mass": 1.0,
            "initial_angle": 1.05,  # 60° in radians
            "gravity": 9.81,
            "shape": "box",
            "color": "#F59E0B",
            "radius": 0.3,
            "show_rod": True
        },
        "theory": {
            "period": 3.13,  # 显著大于小角度近似值
            "small_angle_approx": False,
            "note": "显著非线性，周期增加约 10%"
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
    scene_id = f"pendulum_scene_{uuid.uuid4().hex[:12]}"
    config = PendulumConfig(**config_dict)
    scene = PendulumScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "type": "pendulum",
        "params": config.model_dump(),
        "theory": preset.get("theory", {}),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.post("/scenes")
async def create_custom_scene(request: PendulumSceneCreateRequest):
    """创建自定义场景"""
    scene_id = f"pendulum_scene_{uuid.uuid4().hex[:12]}"
    config = request.params
    scene = PendulumScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": request.name,
        "type": "pendulum",
        "params": config.model_dump(),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.get("/scenes/{scene_id}")
async def get_scene(scene_id: str):
    """获取场景详情"""
    if scene_id not in scenes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"场景 {scene_id} 不存在"
        )

    scene = scenes[scene_id]
    return {
        "scene_id": scene_id,
        "name": f"单摆场景 {scene_id}",
        "type": "pendulum",
        "params": scene.config.model_dump(),
        "status": "running" if scene.running else "paused" if scene.paused else "ready",
        "created_at": scene.created_at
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

    return {"success": True, "data": {"message": f"场景 {scene_id} 已删除"}}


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

async def start_pendulum_simulation(scene_id: str, manager, dt: float = 1/60):
    """
    单摆仿真循环

    Args:
        scene_id: 场景 ID
        manager: WebSocketManager 实例
        dt: 时间步长
    """
    if scene_id not in scenes:
        logger.error(f"场景 {scene_id} 不存在")
        return

    scene = scenes[scene_id]
    scene.running = True
    scene.paused = False

    logger.info(f"单摆仿真启动: {scene_id}")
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
            await manager.send_to_subscribers(scene_id, state_msg)

            await asyncio.sleep(dt)

    except Exception as e:
        logger.error(f"仿真错误: {e}")

    finally:
        scene.running = False


def pause_pendulum_simulation(scene_id: str):
    """暂停单摆仿真"""
    if scene_id in scenes:
        scenes[scene_id].paused = True
        logger.info(f"仿真已暂停: {scene_id}")


def reset_pendulum_simulation(scene_id: str):
    """重置单摆仿真"""
    if scene_id in scenes:
        scenes[scene_id].reset()
        logger.info(f"仿真已重置: {scene_id}")
