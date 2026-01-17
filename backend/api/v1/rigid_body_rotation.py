"""
刚体转动场景 API

物理原理:
- 转动定律: τ = Iα
- 恒定力矩下: α = τ/I = 常数（匀变速转动）
- 角速度: ω = ω₀ + αt
- 角度: θ = θ₀ + ω₀t + (1/2)αt²
- 转动动能: E_k = (1/2)Iω²

⭐ 使用手动数值积分实现 ⭐
- 类似单摆和复摆，使用半隐式欧拉法
- 演示刚体在恒定力矩作用下的转动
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

class RigidBodyRotationConfig(BaseModel):
    """刚体转动配置"""
    moment_of_inertia: float = Field(default=1.0, description="转动惯量 I (kg·m²)", ge=0.01, le=100)
    initial_angle: float = Field(default=0.0, description="初始角度 θ₀ (rad)", ge=-6.28, le=6.28)
    initial_angular_velocity: float = Field(default=0.0, description="初始角速度 ω₀ (rad/s)", ge=-50, le=50)
    applied_torque: float = Field(default=5.0, description="施加力矩 τ (N·m)", ge=-100, le=100)
    duration: float = Field(default=10.0, description="仿真时长 (s)", ge=1, le=60)
    shape: str = Field(default="cylinder", description="物体形状")
    color: str = Field(default="#F59E0B", description="物体颜色")
    radius: float = Field(default=0.5, description="物体半径 (m)")
    height: float = Field(default=0.3, description="物体高度 (m)")


class RigidBodyRotationSceneCreateRequest(BaseModel):
    """刚体转动场景创建请求"""
    name: str
    params: RigidBodyRotationConfig
    description: Optional[str] = None


class RigidBodyRotationScene:
    """
    刚体转动场景 - 手动数值积分实现

    物理原理:
    1. 转动定律: τ = Iα
    2. 恒定力矩下: α = τ/I = 常数
    3. 使用半隐式欧拉法进行数值积分

    ⭐ 关键：手动计算物理公式，演示刚体转动
    """

    def __init__(
        self,
        scene_id: str,
        config: RigidBodyRotationConfig,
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

        # ⭐ 设置刚体转动系统
        self._setup_rigid_body_rotation()

        logger.info(f"RigidBodyRotationScene {scene_id} 初始化完成")
        logger.info(f"  转动惯量: {config.moment_of_inertia} kg·m²")
        logger.info(f"  施加力矩: {config.applied_torque} N·m")
        logger.info(f"  初始角度: {config.initial_angle} rad ({math.degrees(config.initial_angle):.1f}°)")
        logger.info(f"  初始角速度: {config.initial_angular_velocity} rad/s")
        logger.info(f"  角加速度: {config.applied_torque / config.moment_of_inertia:.3f} rad/s²")

    def _setup_rigid_body_rotation(self):
        """设置刚体转动系统"""
        import pychrono as chrono
        system = self.engine.system

        # 关闭重力（专注于转动）
        system.SetGravitationalAcceleration(chrono.ChVector3d(0, 0, 0))

        # 创建固定转轴
        anchor = chrono.ChBody()
        anchor.SetFixed(True)
        anchor.SetPos(chrono.ChVector3d(0, 0, 0))
        system.Add(anchor)

        # 创建刚体（圆柱体）
        if self.config.shape == "cylinder":
            # ChBodyEasyCylinder(ChAxis direction, radius, height, density, visualize, collide)
            body = chrono.ChBodyEasyCylinder(
                chrono.ChAxis_Y,  # 轴方向（Y轴）
                self.config.radius,
                self.config.height,
                1.0,  # 密度
                True,  # 可视化
                False  # 不需要碰撞
            )
        elif self.config.shape == "box":
            body = chrono.ChBodyEasyBox(
                self.config.radius * 2,
                self.config.height,
                self.config.radius * 2,
                1.0,  # 质量/密度
                True,
                False
            )
        else:
            body = chrono.ChBodyEasyCylinder(
                chrono.ChAxis_Y,
                self.config.radius,
                self.config.height,
                1.0,
                True,
                False
            )

        # 设置初始位置（在原点）
        body.SetPos(chrono.ChVector3d(0, 0, 0))
        system.Add(body)

        # ⚠️ 手动物理计算：不使用 Chrono 的约束
        # 在 step 方法中手动计算刚体转动
        self.current_angle = self.config.initial_angle
        self.angular_velocity = self.config.initial_angular_velocity
        self.angular_acceleration = self.config.applied_torque / self.config.moment_of_inertia

        # 保存引用
        self.body = body
        self.anchor = anchor
        self.body_id = "rigid_body"

    def step(self, dt: float) -> ObjectState:
        """
        物理步进 - 手动计算刚体转动

        刚体转动方程: α = τ/I
        使用半隐式欧拉法进行数值积分

        Returns:
            ObjectState: 当前物体状态
        """
        import pychrono as chrono

        # 计算角加速度: α = τ/I
        # 对于恒定力矩，角加速度为常数
        self.angular_acceleration = self.config.applied_torque / self.config.moment_of_inertia

        # 半隐式欧拉法积分
        # 1. 更新角速度
        self.angular_velocity += self.angular_acceleration * dt

        # 2. 更新角度
        self.current_angle += self.angular_velocity * dt

        # 3. 更新物体旋转（四元数表示）
        # 绕 Z 轴旋转 current_angle
        q_w = math.cos(self.current_angle / 2)
        q_x = 0
        q_y = 0
        q_z = math.sin(self.current_angle / 2)

        self.body.SetRot(chrono.ChQuaterniond(q_w, q_x, q_y, q_z))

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

        # 计算转动动能: E_k = (1/2)Iω²
        rotational_energy = 0.5 * self.config.moment_of_inertia * self.angular_velocity ** 2

        # 记录轨迹
        self.trajectory.append({
            'tick': self.tick,
            'time': self.current_time,
            'position': pos_list,
            'velocity': vel_list,
            'angle': self.current_angle,
            'angular_velocity': self.angular_velocity,
            'angular_acceleration': self.angular_acceleration,
            'rotational_energy': rotational_energy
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
        self._setup_rigid_body_rotation()

        logger.info(f"场景已重置: {self.scene_id}")


# ============== 场景存储 ==============

# 场景 ID -> 场景实例
scenes: Dict[str, RigidBodyRotationScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}


# ============== 预设场景配置 ==============

PRESETS = [
    {
        "preset_id": "rbr_constant_torque",
        "name": "恒定力矩转动",
        "description": "刚体在恒定力矩作用下做匀加速转动",
        "config": {
            "moment_of_inertia": 1.0,
            "initial_angle": 0.0,
            "initial_angular_velocity": 0.0,
            "applied_torque": 5.0,  # τ = 5 N·m
            "duration": 10.0,
            "shape": "cylinder",
            "color": "#F59E0B",
            "radius": 0.5,
            "height": 0.3
        },
        "theory": {
            "angular_acceleration": 5.0,  # α = τ/I = 5/1 = 5 rad/s²
            "final_angular_velocity": 50.0,  # ω = ω₀ + αt = 0 + 5×10 = 50 rad/s
            "final_angle": 250.0,  # θ = θ₀ + ω₀t + (1/2)αt² = 0 + 0 + 0.5×5×100 = 250 rad
            "rotational_energy": 1250.0,  # E_k = (1/2)Iω² = 0.5×1×2500 = 1250 J
            "note": "匀加速转动"
        }
    },
    {
        "preset_id": "rbr_initial_velocity",
        "name": "初始角速度转动",
        "description": "具有初始角速度的刚体在无外力矩下匀速转动",
        "config": {
            "moment_of_inertia": 1.0,
            "initial_angle": 0.0,
            "initial_angular_velocity": 10.0,  # ω₀ = 10 rad/s
            "applied_torque": 0.0,  # 无外力矩
            "duration": 10.0,
            "shape": "cylinder",
            "color": "#10B981",
            "radius": 0.5,
            "height": 0.3
        },
        "theory": {
            "angular_acceleration": 0.0,  # α = τ/I = 0/1 = 0 rad/s²
            "angular_velocity": 10.0,  # ω = ω₀ + αt = 10 + 0 = 10 rad/s (恒定)
            "final_angle": 100.0,  # θ = θ₀ + ω₀t + (1/2)αt² = 0 + 10×10 + 0 = 100 rad
            "rotational_energy": 50.0,  # E_k = (1/2)Iω² = 0.5×1×100 = 50 J (恒定)
            "note": "匀速转动（角动量守恒）"
        }
    },
    {
        "preset_id": "rbr_deceleration",
        "name": "力矩减速转动",
        "description": "具有初始角速度的刚体在反向力矩作用下减速",
        "config": {
            "moment_of_inertia": 2.0,
            "initial_angle": 0.0,
            "initial_angular_velocity": 20.0,  # ω₀ = 20 rad/s
            "applied_torque": -5.0,  # 反向力矩 τ = -5 N·m
            "duration": 10.0,
            "shape": "box",
            "color": "#EF4444",
            "radius": 0.6,
            "height": 0.3
        },
        "theory": {
            "angular_acceleration": -2.5,  # α = τ/I = -5/2 = -2.5 rad/s²
            "time_to_stop": 8.0,  # t_stop = ω₀/|α| = 20/2.5 = 8 s
            "final_angle": 80.0,  # θ = θ₀ + ω₀t + (1/2)αt² = 0 + 20×8 + 0.5×(-2.5)×64 = 160 - 80 = 80 rad
            "rotational_energy": 0.0,  # 最终停止，E_k = 0
            "note": "匀减速转动"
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
    scene_id = f"rbr_scene_{uuid.uuid4().hex[:12]}"
    config = RigidBodyRotationConfig(**config_dict)
    scene = RigidBodyRotationScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "type": "rigid_body_rotation",
        "params": config.model_dump(),
        "theory": preset.get("theory", {}),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.post("/scenes")
async def create_custom_scene(request: RigidBodyRotationSceneCreateRequest):
    """创建自定义场景"""
    scene_id = f"rbr_scene_{uuid.uuid4().hex[:12]}"
    config = request.params
    scene = RigidBodyRotationScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": request.name,
        "type": "rigid_body_rotation",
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
        "name": f"刚体转动场景 {scene_id}",
        "type": "rigid_body_rotation",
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

async def start_rigid_body_rotation_simulation(scene_id: str, manager, dt: float = 1/60):
    """
    刚体转动仿真循环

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

    logger.info(f"刚体转动仿真启动: {scene_id}")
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


def pause_rigid_body_rotation_simulation(scene_id: str):
    """暂停刚体转动仿真"""
    if scene_id in scenes:
        scenes[scene_id].paused = True
        logger.info(f"仿真已暂停: {scene_id}")


def reset_rigid_body_rotation_simulation(scene_id: str):
    """重置刚体转动仿真"""
    if scene_id in scenes:
        scenes[scene_id].reset()
        logger.info(f"仿真已重置: {scene_id}")
