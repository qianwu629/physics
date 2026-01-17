"""
复摆场景 API

物理原理:
- 复摆（刚体摆）绕固定轴转动
- 运动方程: τ = Iα，其中 τ = -mgd sin(θ)
- 角加速度: α = -(mgd/I)sin(θ)
- 周期公式: T = 2π√(I/mgd)
- 转动惯量: I = I_cm + md² (平行轴定理)

⭐ 使用手动数值积分实现 ⭐
- 类似单摆实现，使用半隐式欧拉法
- 复摆的周期与转动惯量、质心位置有关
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

class CompoundPendulumConfig(BaseModel):
    """复摆配置"""
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    center_of_mass_distance: float = Field(default=1.0, description="质心到转轴的距离 d (m)", ge=0.1, le=10)
    moment_of_inertia: float = Field(default=1.0, description="绕转轴的转动惯量 I (kg·m²)", ge=0.01, le=100)
    initial_angle: float = Field(default=0.26, description="初始角度 (rad)，默认 15°", ge=-1.57, le=1.57)
    gravity: float = Field(default=9.81, description="重力加速度 g (m/s²)", ge=0, le=50)
    shape: str = Field(default="box", description="物体形状")
    color: str = Field(default="#8B5CF6", description="物体颜色")
    width: float = Field(default=0.3, description="物体宽度 (m)")
    height: float = Field(default=2.0, description="物体高度 (m)")
    depth: float = Field(default=0.3, description="物体深度 (m)")
    show_rod: bool = Field(default=True, description="是否显示摆杆")


class CompoundPendulumSceneCreateRequest(BaseModel):
    """复摆场景创建请求"""
    name: str
    params: CompoundPendulumConfig
    description: Optional[str] = None


class CompoundPendulumScene:
    """
    复摆场景 - 手动数值积分实现

    物理原理:
    1. 复摆绕固定轴转动
    2. 重力产生的力矩: τ = -mgd sin(θ)
    3. 运动方程: α = -(mgd/I)sin(θ)
    4. 使用半隐式欧拉法进行数值积分

    ⭐ 关键：手动计算物理公式，让代码更清晰易懂
    """

    def __init__(
        self,
        scene_id: str,
        config: CompoundPendulumConfig,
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

        # ⭐ 设置复摆系统
        self._setup_compound_pendulum()

        logger.info(f"CompoundPendulumScene {scene_id} 初始化完成")
        logger.info(f"  质量: {config.mass} kg")
        logger.info(f"  质心距离: {config.center_of_mass_distance} m")
        logger.info(f"  转动惯量: {config.moment_of_inertia} kg·m²")
        logger.info(f"  初始角度: {config.initial_angle} rad ({math.degrees(config.initial_angle):.1f}°)")
        logger.info(f"  理论周期: {2 * math.pi * math.sqrt(config.moment_of_inertia / (config.mass * config.gravity * config.center_of_mass_distance)):.3f} s")

    def _setup_compound_pendulum(self):
        """设置复摆系统"""
        import pychrono as chrono
        system = self.engine.system

        # 设置重力
        system.SetGravitationalAcceleration(chrono.ChVector3d(0, -self.config.gravity, 0))

        # 创建固定点（转轴）
        anchor = chrono.ChBody()
        anchor.SetFixed(True)
        anchor.SetPos(chrono.ChVector3d(0, 0, 0))
        system.Add(anchor)

        # 创建物体（复摆）
        if self.config.shape == "box":
            body = chrono.ChBodyEasyBox(
                self.config.width,
                self.config.height,
                self.config.depth,
                self.config.mass,
                True,
                False
            )
        elif self.config.shape == "sphere":
            body = chrono.ChBodyEasySphere(
                self.config.width / 2,
                self.config.mass,
                True,
                False
            )
        else:
            body = chrono.ChBodyEasyBox(
                self.config.width,
                self.config.height,
                self.config.depth,
                self.config.mass,
                True,
                False
            )

        # 设置初始位置（根据初始角度）
        # 质心位置：x = d·sin(θ), y = -d·cos(θ)
        d = self.config.center_of_mass_distance
        initial_x = d * math.sin(self.config.initial_angle)
        initial_y = -d * math.cos(self.config.initial_angle)

        body.SetPos(chrono.ChVector3d(initial_x, initial_y, 0))
        system.Add(body)

        # ⚠️ 手动物理计算：不使用 Chrono 的约束
        # 在 step 方法中手动计算复摆运动
        self.current_angle = self.config.initial_angle
        self.angular_velocity = 0.0
        self.angular_acceleration = 0.0

        # 保存引用
        self.body = body
        self.anchor = anchor
        self.body_id = "compound_pendulum_body"

    def step(self, dt: float) -> ObjectState:
        """
        物理步进 - 手动计算复摆运动

        复摆运动方程: α = -(mgd/I)sin(θ)
        使用半隐式欧拉法进行数值积分

        Returns:
            ObjectState: 当前物体状态
        """
        import pychrono as chrono

        # 计算角加速度: α = -(mgd/I)sin(θ)
        m = self.config.mass
        g = self.config.gravity
        d = self.config.center_of_mass_distance
        I = self.config.moment_of_inertia

        self.angular_acceleration = -(m * g * d / I) * math.sin(self.current_angle)

        # 半隐式欧拉法积分
        # 1. 更新角速度
        self.angular_velocity += self.angular_acceleration * dt

        # 2. 更新角度
        self.current_angle += self.angular_velocity * dt

        # 3. 计算新位置（质心位置）
        new_x = d * math.sin(self.current_angle)
        new_y = -d * math.cos(self.current_angle)

        # 4. 更新物体位置
        self.body.SetPos(chrono.ChVector3d(new_x, new_y, 0))

        # 计算线速度
        vel_x = d * self.angular_velocity * math.cos(self.current_angle)
        vel_y = d * self.angular_velocity * math.sin(self.current_angle)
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
            'angular_velocity': self.angular_velocity,
            'angular_acceleration': self.angular_acceleration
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
        self._setup_compound_pendulum()

        logger.info(f"场景已重置: {self.scene_id}")


# ============== 场景存储 ==============

# 场景 ID -> 场景实例
scenes: Dict[str, CompoundPendulumScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}


# ============== 预设场景配置 ==============

PRESETS = [
    {
        "preset_id": "compound_pendulum_rod",
        "name": "均匀细杆复摆",
        "description": "均匀细棒绕端点转动",
        "config": {
            "mass": 1.0,
            "center_of_mass_distance": 1.0,  # d = L/2
            "moment_of_inertia": 0.333,  # I = (1/3)mL² (绕端点)
            "initial_angle": 0.26,  # 15°
            "gravity": 9.81,
            "shape": "box",
            "color": "#8B5CF6",
            "width": 0.1,
            "height": 2.0,  # L = 2m, d = 1m
            "depth": 0.1,
            "show_rod": True
        },
        "theory": {
            "period": 2.37,  # T = 2π√(I/mgd) = 2π√(0.333/(1×9.81×1)) ≈ 2.37s
            "description": "均匀细棒绕端点转动",
            "note": "周期与单摆不同，因为转动惯量更大"
        }
    },
    {
        "preset_id": "compound_pendulum_disk",
        "name": "圆盘复摆",
        "description": "圆盘绕偏心轴转动",
        "config": {
            "mass": 2.0,
            "center_of_mass_distance": 0.5,  # 偏心距离
            "moment_of_inertia": 0.625,  # I = I_cm + md² = (1/2)mR² + md²
            "initial_angle": 0.26,  # 15°
            "gravity": 9.81,
            "shape": "box",  # 用 box 近似圆盘
            "color": "#EC4899",
            "width": 0.5,
            "height": 0.5,
            "depth": 0.5,
            "show_rod": True
        },
        "theory": {
            "period": 2.24,  # T = 2π√(0.625/(2×9.81×0.5)) ≈ 2.24s
            "description": "圆盘绕偏心轴转动",
            "note": "平行轴定理：I = I_cm + md²"
        }
    },
    {
        "preset_id": "compound_pendulum_large_inertia",
        "name": "大转动惯量复摆",
        "description": "转动惯量较大的复摆，周期较长",
        "config": {
            "mass": 1.5,
            "center_of_mass_distance": 1.0,
            "moment_of_inertia": 2.0,  # 较大的转动惯量
            "initial_angle": 0.52,  # 30°
            "gravity": 9.81,
            "shape": "box",
            "color": "#F59E0B",
            "width": 0.3,
            "height": 2.5,
            "depth": 0.3,
            "show_rod": True
        },
        "theory": {
            "period": 3.72,  # T = 2π√(2.0/(1.5×9.81×1)) ≈ 3.72s
            "description": "大转动惯量复摆",
            "note": "转动惯量越大，周期越长"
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
    scene_id = f"compound_pendulum_scene_{uuid.uuid4().hex[:12]}"
    config = CompoundPendulumConfig(**config_dict)
    scene = CompoundPendulumScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "type": "compound_pendulum",
        "params": config.model_dump(),
        "theory": preset.get("theory", {}),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.post("/scenes")
async def create_custom_scene(request: CompoundPendulumSceneCreateRequest):
    """创建自定义场景"""
    scene_id = f"compound_pendulum_scene_{uuid.uuid4().hex[:12]}"
    config = request.params
    scene = CompoundPendulumScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": request.name,
        "type": "compound_pendulum",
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
        "name": f"复摆场景 {scene_id}",
        "type": "compound_pendulum",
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

async def start_compound_pendulum_simulation(scene_id: str, manager, dt: float = 1/60):
    """
    复摆仿真循环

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

    logger.info(f"复摆仿真启动: {scene_id}")
    logger.info(f"  ⭐ 使用手动数值积分计算物理状态")

    try:
        while scene.running and not scene.paused:
            # ⭐ 使用手动物理计算步进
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


def pause_compound_pendulum_simulation(scene_id: str):
    """暂停复摆仿真"""
    if scene_id in scenes:
        scenes[scene_id].paused = True
        logger.info(f"仿真已暂停: {scene_id}")


def reset_compound_pendulum_simulation(scene_id: str):
    """重置复摆仿真"""
    if scene_id in scenes:
        scenes[scene_id].reset()
        logger.info(f"仿真已重置: {scene_id}")
