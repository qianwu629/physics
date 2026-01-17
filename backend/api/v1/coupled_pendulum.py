"""
耦合摆场景 API

物理原理:
- 两个单摆通过弹簧连接
- 耦合运动方程:
  - θ₁'' = -(g/l₁)sin(θ₁) + (k/m₁l₁)(sin(θ₂) - sin(θ₁))cos(θ₁)
  - θ₂'' = -(g/l₂)sin(θ₂) - (k/m₂l₂)(sin(θ₂) - sin(θ₁))cos(θ₂)
- 能量传递: 能量在两个摆之间来回传递
- 拍频: ω_beat = |ω₁ - ω₂|

⭐ 使用手动数值积分实现 ⭐
- 使用半隐式欧拉法
- 演示耦合振动和能量传递现象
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
    """单个摆的配置"""
    length: float = Field(default=2.0, description="摆长 l (m)", ge=0.1, le=10)
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    initial_angle: float = Field(default=0.0, description="初始角度 (rad)", ge=-1.57, le=1.57)


class CoupledPendulumConfig(BaseModel):
    """耦合摆配置"""
    pendulum1: PendulumConfig = Field(default_factory=PendulumConfig, description="摆1配置")
    pendulum2: PendulumConfig = Field(default_factory=PendulumConfig, description="摆2配置")
    spring_constant: float = Field(default=5.0, description="弹簧系数 k (N/m)", ge=0.1, le=100)
    spring_length: float = Field(default=2.0, description="弹簧自然长度 (m)", ge=0.1, le=10)
    gravity: float = Field(default=9.81, description="重力加速度 g (m/s²)", ge=0, le=50)
    duration: float = Field(default=20.0, description="仿真时长 (s)", ge=1, le=60)
    shape: str = Field(default="sphere", description="物体形状")
    radius: float = Field(default=0.3, description="物体半径 (m)")


class CoupledPendulumSceneCreateRequest(BaseModel):
    """耦合摆场景创建请求"""
    name: str
    params: CoupledPendulumConfig
    description: Optional[str] = None


class CoupledPendulumScene:
    """
    耦合摆场景 - 手动数值积分实现

    物理原理:
    1. 两个单摆通过弹簧耦合
    2. 弹簧力产生耦合项
    3. 使用半隐式欧拉法进行数值积分

    ⭐ 关键：手动计算物理公式，演示耦合振动
    """

    def __init__(
        self,
        scene_id: str,
        config: CoupledPendulumConfig,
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

        # ⭐ Chrono PhysicsEngine 实例（用于可视化）
        self.engine = PhysicsEngine()

        # ⭐ 设置耦合摆系统
        self._setup_coupled_pendulum()

        # 计算理论频率
        omega1 = math.sqrt(config.gravity / config.pendulum1.length)
        omega2 = math.sqrt(config.gravity / config.pendulum2.length)
        beat_freq = abs(omega1 - omega2)

        logger.info(f"CoupledPendulumScene {scene_id} 初始化完成")
        logger.info(f"  摆1: l={config.pendulum1.length}m, m={config.pendulum1.mass}kg")
        logger.info(f"  摆2: l={config.pendulum2.length}m, m={config.pendulum2.mass}kg")
        logger.info(f"  弹簧系数: k={config.spring_constant} N/m")
        logger.info(f"  固有频率1: ω₁={omega1:.3f} rad/s")
        logger.info(f"  固有频率2: ω₂={omega2:.3f} rad/s")
        logger.info(f"  拍频: ω_beat={beat_freq:.3f} rad/s")

    def _setup_coupled_pendulum(self):
        """设置耦合摆系统"""
        import pychrono as chrono
        system = self.engine.system

        # 设置重力
        system.SetGravitationalAcceleration(chrono.ChVector3d(0, -self.config.gravity, 0))

        # 创建两个固定点（悬挂点）
        anchor1 = chrono.ChBody()
        anchor1.SetFixed(True)
        anchor1.SetPos(chrono.ChVector3d(-1, 0, 0))  # 摆1的悬挂点在x=-1处
        system.Add(anchor1)

        anchor2 = chrono.ChBody()
        anchor2.SetFixed(True)
        anchor2.SetPos(chrono.ChVector3d(1, 0, 0))  # 摆2的悬挂点在x=1处
        system.Add(anchor2)

        # 创建两个物体（摆球）
        if self.config.shape == "sphere":
            body1 = chrono.ChBodyEasySphere(
                self.config.radius,
                self.config.pendulum1.mass,
                True,
                False
            )
            body2 = chrono.ChBodyEasySphere(
                self.config.radius,
                self.config.pendulum2.mass,
                True,
                False
            )
        else:
            body1 = chrono.ChBodyEasySphere(
                self.config.radius,
                self.config.pendulum1.mass,
                True,
                False
            )
            body2 = chrono.ChBodyEasySphere(
                self.config.radius,
                self.config.pendulum2.mass,
                True,
                False
            )

        # 设置初始位置
        l1 = self.config.pendulum1.length
        l2 = self.config.pendulum2.length
        theta1 = self.config.pendulum1.initial_angle
        theta2 = self.config.pendulum2.initial_angle

        # 摆1位置（相对于悬挂点在x=-1）
        x1 = -1 + l1 * math.sin(theta1)
        y1 = -l1 * math.cos(theta1)
        body1.SetPos(chrono.ChVector3d(x1, y1, 0))

        # 摆2位置（相对于悬挂点在x=1）
        x2 = 1 + l2 * math.sin(theta2)
        y2 = -l2 * math.cos(theta2)
        body2.SetPos(chrono.ChVector3d(x2, y2, 0))

        system.Add(body1)
        system.Add(body2)

        # ⚠️ 手动物理计算：不使用 Chrono 的约束
        # 在 step 方法中手动计算耦合摆运动
        self.theta1 = theta1
        self.theta2 = theta2
        self.omega1 = 0.0  # 角速度1
        self.omega2 = 0.0  # 角速度2
        self.alpha1 = 0.0  # 角加速度1
        self.alpha2 = 0.0  # 角加速度2

        # 保存引用
        self.body1 = body1
        self.body2 = body2
        self.anchor1 = anchor1
        self.anchor2 = anchor2

    def step(self, dt: float) -> List[ObjectState]:
        """
        物理步进 - 手动计算耦合摆运动

        耦合摆运动方程:
        θ₁'' = -(g/l₁)sin(θ₁) + (k/m₁l₁)(sin(θ₂) - sin(θ₁))cos(θ₁)
        θ₂'' = -(g/l₂)sin(θ₂) - (k/m₂l₂)(sin(θ₂) - sin(θ₁))cos(θ₂)

        使用半隐式欧拉法进行数值积分

        Returns:
            List[ObjectState]: 两个物体的状态
        """
        import pychrono as chrono

        # 获取参数
        l1 = self.config.pendulum1.length
        l2 = self.config.pendulum2.length
        m1 = self.config.pendulum1.mass
        m2 = self.config.pendulum2.mass
        g = self.config.gravity
        k = self.config.spring_constant

        # 计算角加速度
        sin_theta1 = math.sin(self.theta1)
        sin_theta2 = math.sin(self.theta2)
        cos_theta1 = math.cos(self.theta1)
        cos_theta2 = math.cos(self.theta2)

        # 摆1的角加速度
        gravity_term1 = -(g / l1) * sin_theta1
        coupling_term1 = (k / (m1 * l1)) * (sin_theta2 - sin_theta1) * cos_theta1
        self.alpha1 = gravity_term1 + coupling_term1

        # 摆2的角加速度
        gravity_term2 = -(g / l2) * sin_theta2
        coupling_term2 = -(k / (m2 * l2)) * (sin_theta2 - sin_theta1) * cos_theta2
        self.alpha2 = gravity_term2 + coupling_term2

        # 半隐式欧拉法积分
        # 1. 更新角速度
        self.omega1 += self.alpha1 * dt
        self.omega2 += self.alpha2 * dt

        # 2. 更新角度
        self.theta1 += self.omega1 * dt
        self.theta2 += self.omega2 * dt

        # 3. 更新物体位置
        x1 = -1 + l1 * math.sin(self.theta1)
        y1 = -l1 * math.cos(self.theta1)
        self.body1.SetPos(chrono.ChVector3d(x1, y1, 0))

        x2 = 1 + l2 * math.sin(self.theta2)
        y2 = -l2 * math.cos(self.theta2)
        self.body2.SetPos(chrono.ChVector3d(x2, y2, 0))

        # 计算线速度
        vel1_x = l1 * self.omega1 * math.cos(self.theta1)
        vel1_y = l1 * self.omega1 * math.sin(self.theta1)
        self.body1.SetPosDt(chrono.ChVector3d(vel1_x, vel1_y, 0))

        vel2_x = l2 * self.omega2 * math.cos(self.theta2)
        vel2_y = l2 * self.omega2 * math.sin(self.theta2)
        self.body2.SetPosDt(chrono.ChVector3d(vel2_x, vel2_y, 0))

        # 更新时间
        self.current_time += dt
        self.tick += 1

        # 获取物体状态
        pos1 = self.body1.GetPos()
        vel1 = self.body1.GetPosDt()
        rot1 = self.body1.GetRot()

        pos2 = self.body2.GetPos()
        vel2 = self.body2.GetPosDt()
        rot2 = self.body2.GetRot()

        # 计算系统总能量
        # 动能: T = (1/2)m₁l₁²ω₁² + (1/2)m₂l₂²ω₂²
        kinetic_energy = 0.5 * m1 * l1**2 * self.omega1**2 + 0.5 * m2 * l2**2 * self.omega2**2

        # 势能（重力）: V_g = m₁gl₁(1 - cosθ₁) + m₂gl₂(1 - cosθ₂)
        gravitational_pe = m1 * g * l1 * (1 - math.cos(self.theta1)) + m2 * g * l2 * (1 - math.cos(self.theta2))

        # 弹性势能: V_s = (1/2)k(Δx)²
        # Δx = l₂sinθ₂ - l₁sinθ₁ - L₀（简化：假设弹簧水平）
        delta_x = l2 * math.sin(self.theta2) - l1 * math.sin(self.theta1)
        spring_pe = 0.5 * k * delta_x**2

        total_energy = kinetic_energy + gravitational_pe + spring_pe

        # 记录轨迹
        self.trajectory.append({
            'tick': self.tick,
            'time': self.current_time,
            'theta1': self.theta1,
            'theta2': self.theta2,
            'omega1': self.omega1,
            'omega2': self.omega2,
            'total_energy': total_energy
        })

        # 限制轨迹长度
        if len(self.trajectory) > 1000:
            self.trajectory = self.trajectory[-1000:]

        # 返回两个物体的状态
        return [
            ObjectState(
                id=f"obj_{self.scene_id}_1",
                position=[pos1.x, pos1.y, pos1.z],
                rotation=[rot1.e0, rot1.e1, rot1.e2, rot1.e3],
                velocity=[vel1.x, vel1.y, vel1.z]
            ),
            ObjectState(
                id=f"obj_{self.scene_id}_2",
                position=[pos2.x, pos2.y, pos2.z],
                rotation=[rot2.e0, rot2.e1, rot2.e2, rot2.e3],
                velocity=[vel2.x, vel2.y, vel2.z]
            )
        ]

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
        self._setup_coupled_pendulum()

        logger.info(f"场景已重置: {self.scene_id}")


# ============== 场景存储 ==============

# 场景 ID -> 场景实例
scenes: Dict[str, CoupledPendulumScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}


# ============== 预设场景配置 ==============

PRESETS = [
    {
        "preset_id": "coupled_identical",
        "name": "相同摆长的耦合摆",
        "description": "两个相同摆长的单摆耦合，演示能量传递",
        "config": {
            "pendulum1": {
                "length": 2.0,
                "mass": 1.0,
                "initial_angle": 0.26  # 15°
            },
            "pendulum2": {
                "length": 2.0,
                "mass": 1.0,
                "initial_angle": 0.0  # 0°，初始静止
            },
            "spring_constant": 5.0,
            "spring_length": 2.0,
            "gravity": 9.81,
            "duration": 20.0,
            "shape": "sphere",
            "radius": 0.3
        },
        "theory": {
            "natural_frequency": 2.21,  # ω = √(g/l) = √(9.81/2) ≈ 2.21 rad/s
            "period": 2.84,  # T = 2π/ω ≈ 2.84s
            "beat_frequency": 0.0,  # 相同摆长，无拍频
            "note": "能量在两个摆之间来回传递"
        }
    },
    {
        "preset_id": "coupled_different",
        "name": "不同摆长的耦合摆",
        "description": "不同摆长的耦合摆，演示拍频现象",
        "config": {
            "pendulum1": {
                "length": 2.0,
                "mass": 1.0,
                "initial_angle": 0.26  # 15°
            },
            "pendulum2": {
                "length": 2.5,
                "mass": 1.0,
                "initial_angle": 0.0  # 0°，初始静止
            },
            "spring_constant": 3.0,
            "spring_length": 2.0,
            "gravity": 9.81,
            "duration": 20.0,
            "shape": "sphere",
            "radius": 0.3
        },
        "theory": {
            "omega1": 2.21,  # ω₁ = √(9.81/2) ≈ 2.21 rad/s
            "omega2": 1.98,  # ω₂ = √(9.81/2.5) ≈ 1.98 rad/s
            "beat_frequency": 0.23,  # ω_beat = |ω₁ - ω₂| ≈ 0.23 rad/s
            "beat_period": 27.3,  # T_beat = 2π/ω_beat ≈ 27.3s
            "note": "出现拍频现象，振幅周期性变化"
        }
    },
    {
        "preset_id": "coupled_strong",
        "name": "强耦合摆",
        "description": "强耦合（大弹簧系数）的耦合摆",
        "config": {
            "pendulum1": {
                "length": 2.0,
                "mass": 1.0,
                "initial_angle": 0.26  # 15°
            },
            "pendulum2": {
                "length": 2.0,
                "mass": 1.0,
                "initial_angle": 0.0  # 0°，初始静止
            },
            "spring_constant": 20.0,  # 强耦合
            "spring_length": 2.0,
            "gravity": 9.81,
            "duration": 20.0,
            "shape": "box",
            "radius": 0.3
        },
        "theory": {
            "natural_frequency": 2.21,
            "coupling_strength": "强",
            "energy_transfer_rate": "快",
            "note": "强耦合，能量传递更快"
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

    # 创建场景
    config_dict = {k: v for k, v in preset["config"].items() if v is not None}
    scene_id = f"coupled_pendulum_scene_{uuid.uuid4().hex[:12]}"

    # 处理嵌套的 pendulum 配置
    if "pendulum1" in config_dict:
        config_dict["pendulum1"] = PendulumConfig(**config_dict["pendulum1"])
    if "pendulum2" in config_dict:
        config_dict["pendulum2"] = PendulumConfig(**config_dict["pendulum2"])

    config = CoupledPendulumConfig(**config_dict)
    scene = CoupledPendulumScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "type": "coupled_pendulum",
        "params": config.model_dump(),
        "theory": preset.get("theory", {}),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.post("/scenes")
async def create_custom_scene(request: CoupledPendulumSceneCreateRequest):
    """创建自定义场景"""
    scene_id = f"coupled_pendulum_scene_{uuid.uuid4().hex[:12]}"
    config = request.params
    scene = CoupledPendulumScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": request.name,
        "type": "coupled_pendulum",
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
        "name": f"耦合摆场景 {scene_id}",
        "type": "coupled_pendulum",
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

async def start_coupled_pendulum_simulation(scene_id: str, manager, dt: float = 1/60):
    """
    耦合摆仿真循环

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

    logger.info(f"耦合摆仿真启动: {scene_id}")
    logger.info(f"  ⭐ 使用手动数值积分计算物理状态")

    try:
        while scene.running and not scene.paused:
            # ⭐ 使用手动物理计算步进
            object_states = scene.step(dt)

            # 发送状态更新
            state_msg = create_state_message(
                simulation_id=scene_id,
                tick=scene.tick,
                time=scene.current_time,
                objects=object_states
            )
            await manager.send_to_subscribers(scene_id, state_msg)

            await asyncio.sleep(dt)

    except Exception as e:
        logger.error(f"仿真错误: {e}")

    finally:
        scene.running = False


def pause_coupled_pendulum_simulation(scene_id: str):
    """暂停耦合摆仿真"""
    if scene_id in scenes:
        scenes[scene_id].paused = True
        logger.info(f"仿真已暂停: {scene_id}")


def reset_coupled_pendulum_simulation(scene_id: str):
    """重置耦合摆仿真"""
    if scene_id in scenes:
        scenes[scene_id].reset()
        logger.info(f"仿真已重置: {scene_id}")
