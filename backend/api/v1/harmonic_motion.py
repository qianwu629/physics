"""
简谐运动场景 API

物理原理:
- 物体在弹性恢复力作用下的周期性运动
- 恢复力: F = -k·x (胡克定律)
- 运动方程: x(t) = A·cos(ωt + φ)
- 角频率: ω = √(k/m)
- 周期: T = 2π/ω = 2π√(m/k)

⭐ 严格使用 Chrono 引擎实现 ⭐
- 使用 ChLinkTSDA (弹簧-阻尼器) 连接物体和固定点
- Chrono 自动计算弹簧力、阻尼力和运动状态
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

router = APIRouter()


# ============== 数据模型 ==============

class HarmonicMotionConfig(BaseModel):
    """简谐运动配置"""
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    spring_constant: float = Field(default=50.0, description="弹簧系数 k (N/m)", ge=1.0, le=1000)
    damping: float = Field(default=0.0, description="阻尼系数 c (N·s/m)", ge=0.0, le=50)
    amplitude: float = Field(default=2.0, description="振幅 A (m)", ge=0.1, le=10)
    initial_phase: float = Field(default=0.0, description="初相位 φ (rad)", ge=-6.28, le=6.28)
    # 受迫振动参数
    driving_amplitude: float = Field(default=0.0, description="驱动力幅值 F₀ (N)", ge=0.0, le=100)
    driving_frequency: float = Field(default=0.0, description="驱动角频率 ω (rad/s)", ge=0.0, le=50)
    shape: str = Field(default="sphere", description="物体形状")
    color: str = Field(default="#10B981", description="物体颜色")
    radius: float = Field(default=0.5, description="物体半径 (m)")


# ============== 自定义请求模型 ==============

class HarmonicMotionSceneCreateRequest(BaseModel):
    """简谐运动场景创建请求（不要求 type 字段）"""
    name: str
    params: HarmonicMotionConfig  # 使用完整的配置类型，包含驱动参数
    description: Optional[str] = None


class HarmonicMotionScene:
    """
    简谐运动场景 - 严格使用 Chrono 引擎

    Chrono 实现原理:
    1. 创建 Chrono 物理系统
    2. 创建固定点 (平衡位置)
    3. 创建物体，设置初始位移
    4. 使用 ChLinkTSDA (弹簧-阻尼器) 连接物体和固定点
    5. 调用 system.DoStepDynamics(dt) 让 Chrono 自动计算物理状态

    ⭐ 关键：不手动计算物理公式，让 Chrono 引擎处理所有物理计算！
    """

    def __init__(
        self,
        scene_id: str,
        config: HarmonicMotionConfig,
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

        # ⭐ 设置简谐运动系统
        self._setup_harmonic_motion()

        logger.info(f"HarmonicMotionScene {scene_id} 初始化完成，使用 Chrono PhysicsEngine")
        logger.info(f"  质量: {config.mass} kg")
        logger.info(f"  弹簧系数: {config.spring_constant} N/m")
        logger.info(f"  阻尼系数: {config.damping} N·s/m")
        logger.info(f"  振幅: {config.amplitude} m")
        logger.info(f"  ⭐ Chrono 会自动计算简谐运动轨迹")

    def _setup_harmonic_motion(self):
        """设置简谐运动系统"""
        import pychrono as chrono
        system = self.engine.system

        # 关闭重力 (水平简谐运动)
        system.SetGravitationalAcceleration(chrono.ChVector3d(0, 0, 0))

        # 1. 创建固定点 (平衡位置)
        anchor = chrono.ChBody()
        anchor.SetFixed(True)
        anchor.SetPos(chrono.ChVector3d(0, 0, 0))
        system.Add(anchor)

        # 2. 创建物体
        # 根据形状选择几何体
        if self.config.shape == "sphere":
            body = chrono.ChBodyEasySphere(
                self.config.radius,
                self.config.mass,
                True,  # 可视化
                False  # 不需要碰撞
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
            # 默认使用球体
            body = chrono.ChBodyEasySphere(
                self.config.radius,
                self.config.mass,
                True,
                False
            )

        # 设置初始位置 (x = A·cos(φ), y = 0, z = 0)
        initial_x = self.config.amplitude * math.cos(self.config.initial_phase)
        body.SetPos(chrono.ChVector3d(initial_x, 0, 0))
        system.Add(body)

        # 3. 创建弹簧-阻尼器 (TSDA = Translational Spring-Damper Actuator)
        spring = chrono.ChLinkTSDA()
        # 正确的 Initialize 签名: (body1, body2, local, loc1, loc2)
        spring.Initialize(
            body, anchor,
            False,  # local: 是否使用局部坐标系
            chrono.ChVector3d(0, 0, 0),  # loc1: body 上的连接点
            chrono.ChVector3d(0, 0, 0)   # loc2: anchor 上的连接点
        )

        # 设置弹簧系数 k (胡克定律: F = -k·x)
        spring.SetSpringCoefficient(self.config.spring_constant)

        # 设置阻尼系数 c (F = -c·v)
        spring.SetDampingCoefficient(self.config.damping)

        # 设置自然长度 (平衡位置时长度为 0)
        spring.SetRestLength(0)

        system.Add(spring)

        # 保存引用
        self.body = body
        self.spring = spring
        self.anchor = anchor
        self.body_id = "body"

    def step(self, dt: float) -> ObjectState:
        """
        物理步进 - 使用 Chrono 引擎

        ⭐ 关键：调用 engine.step(dt) 内部会执行 system.DoStepDynamics(dt)
        Chrono 会自动计算：
        - 弹簧力: F_spring = -k·x
        - 阻尼力: F_damping = -c·v
        - 周期性驱动力: F_driving = F₀cos(ωt) (如果配置)
        - 加速度: a = F/m
        - 位置和速度更新

        Returns:
            ObjectState: 当前物体状态
        """
        import math

        # 如果配置了周期性驱动力，在每步应用外力
        if self.config.driving_amplitude > 0 and self.config.driving_frequency > 0:
            # 计算驱动力: F = F₀cos(ωt)
            driving_force = self.config.driving_amplitude * math.cos(
                self.config.driving_frequency * self.current_time
            )
            # 沿 X 方向施加驱动力
            self.engine.add_force_to_body(
                self.body_id,
                force=[driving_force, 0, 0]
            )

        # ⭐ 让 Chrono 物理引擎计算下一帧状态
        self.engine.step(dt)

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
            'velocity': vel_list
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
        self._setup_harmonic_motion()

        logger.info(f"场景已重置: {self.scene_id}")


# ============== 场景存储 ==============

# 场景 ID -> 场景实例
scenes: Dict[str, HarmonicMotionScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}


# ============== 预设场景配置 ==============

import math

PRESETS = [
    {
        "preset_id": "hm_undamped",
        "name": "无阻尼简谐运动",
        "description": "理想的简谐运动，振幅不变",
        "config": {
            "mass": 1.0,
            "spring_constant": 50.0,
            "damping": 0.0,
            "amplitude": 2.0,
            "initial_phase": 0.0,
            "driving_amplitude": 0.0,
            "driving_frequency": 0.0,
            "shape": "sphere",
            "color": "#10B981",
            "radius": 0.5
        },
        "theory": {
            "angular_frequency": 7.07,  # ω = √(k/m) = √50 ≈ 7.07 rad/s
            "period": 0.89,  # T = 2π/ω ≈ 0.89s
            "frequency": 1.12,  # f = 1/T ≈ 1.12 Hz
            "note": "无阻尼，振幅恒定"
        }
    },
    {
        "preset_id": "hm_underdamped",
        "name": "欠阻尼简谐运动",
        "description": "小幅阻尼，振幅缓慢衰减",
        "config": {
            "mass": 1.0,
            "spring_constant": 50.0,
            "damping": 0.5,
            "amplitude": 2.0,
            "initial_phase": 0.0,
            "driving_amplitude": 0.0,
            "driving_frequency": 0.0,
            "shape": "sphere",
            "color": "#F59E0B",
            "radius": 0.5
        },
        "theory": {
            "damping_ratio": 0.035,  # ζ = c/(2√(mk)) ≈ 0.035 < 1 (欠阻尼)
            "period": 0.89,  # T ≈ 0.89s
            "note": "欠阻尼，振幅指数衰减"
        }
    },
    {
        "preset_id": "hm_critical",
        "name": "临界阻尼",
        "description": "临界阻尼，最快回到平衡位置",
        "config": {
            "mass": 1.0,
            "spring_constant": 50.0,
            "damping": 14.14,  # c_critical = 2√(mk) ≈ 14.14
            "amplitude": 2.0,
            "initial_phase": 0.0,
            "driving_amplitude": 0.0,
            "driving_frequency": 0.0,
            "shape": "box",
            "color": "#EF4444",
            "radius": 0.5
        },
        "theory": {
            "damping_ratio": 1.0,  # ζ = 1 (临界阻尼)
            "note": "临界阻尼，无振荡"
        }
    },
    {
        "preset_id": "hm_forced",
        "name": "受迫振动",
        "description": "周期性外力驱动的振动，驱动频率远离固有频率",
        "config": {
            "mass": 1.0,
            "spring_constant": 50.0,
            "damping": 1.0,
            "amplitude": 0.5,
            "initial_phase": 0.0,
            "driving_amplitude": 10.0,  # F₀ = 10 N
            "driving_frequency": 3.0,  # ω = 3 rad/s (远离固有频率 7.07 rad/s)
            "shape": "sphere",
            "color": "#8B5CF6",
            "radius": 0.5
        },
        "theory": {
            "natural_frequency": 7.07,  # ω₀ = √(k/m) = 7.07 rad/s
            "driving_frequency": 3.0,  # ω = 3 rad/s
            "damping_ratio": 0.07,  # ζ = c/(2√(mk)) ≈ 0.07
            "note": "驱动频率远离固有频率，振幅较小"
        }
    },
    {
        "preset_id": "hm_resonance",
        "name": "共振现象",
        "description": "驱动频率等于固有频率时发生共振，振幅达到最大值",
        "config": {
            "mass": 1.0,
            "spring_constant": 50.0,
            "damping": 0.5,
            "amplitude": 0.5,
            "initial_phase": 0.0,
            "driving_amplitude": 10.0,  # F₀ = 10 N
            "driving_frequency": 7.07,  # ω ≈ ω₀ = √(k/m) ≈ 7.07 rad/s (共振!)
            "shape": "sphere",
            "color": "#EC4899",
            "radius": 0.5
        },
        "theory": {
            "natural_frequency": 7.07,  # ω₀ = √(k/m) = 7.07 rad/s
            "driving_frequency": 7.07,  # ω = ω₀ (共振条件)
            "resonance_frequency": 7.05,  # ω_r = ω₀√(1 - 2ζ²) ≈ 7.05 rad/s
            "damping_ratio": 0.035,  # ζ = c/(2√(mk)) ≈ 0.035
            "max_amplitude": 14.1,  # A_max ≈ F₀/(2mζω₀²) ≈ 14.1 m (理论值)
            "note": "共振！振幅急剧增大"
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
    scene_id = f"hm_scene_{uuid.uuid4().hex[:12]}"
    config = HarmonicMotionConfig(**config_dict)
    scene = HarmonicMotionScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "type": "harmonic_motion",
        "params": config.model_dump(),
        "theory": preset.get("theory", {}),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.post("/scenes")
async def create_custom_scene(request: HarmonicMotionSceneCreateRequest):
    """创建自定义场景"""
    # 过滤掉 None 值，让 Pydantic 使用默认值
    params_dict = {k: v for k, v in request.params.model_dump().items() if v is not None}
    config = HarmonicMotionConfig(**params_dict)
    scene_id = f"hm_scene_{uuid.uuid4().hex[:12]}"
    scene = HarmonicMotionScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": request.name,
        "type": "harmonic_motion",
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
        default_config = HarmonicMotionConfig()
        scene = HarmonicMotionScene(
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
    return {
        "scene_id": scene_id,
        "name": f"简谐运动场景 {scene_id}",
        "type": "harmonic_motion",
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

async def start_harmonic_motion_simulation(scene_id: str, manager, dt: float = 1/60):
    """
    简谐运动仿真循环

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

    logger.info(f"简谐运动仿真启动: {scene_id}")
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

            await asyncio.sleep(dt)

    except Exception as e:
        logger.error(f"仿真错误: {e}")

    finally:
        scene.running = False


def pause_harmonic_motion_simulation(scene_id: str):
    """暂停简谐运动仿真"""
    if scene_id in scenes:
        scenes[scene_id].paused = True
        logger.info(f"仿真已暂停: {scene_id}")


def reset_harmonic_motion_simulation(scene_id: str):
    """重置简谐运动仿真"""
    if scene_id in scenes:
        scenes[scene_id].reset()
        logger.info(f"仿真已重置: {scene_id}")
