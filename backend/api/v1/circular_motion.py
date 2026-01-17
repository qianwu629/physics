"""
圆周运动场景 API

物理原理:
- 物体绕固定中心点做匀速圆周运动
- 向心加速度: a_c = ω²·r
- 线速度: v = ω·r
- 周期: T = 2π/ω

核心公式 (Chrono 自动计算):
- Chrono 使用 ChLinkMotorRotationSpeed 驱动旋转
- 位置和速度由物理引擎自动计算

⭐ 严格使用 Chrono 引擎实现 ⭐
- 使用 ChLinkMotorRotationSpeed 设置恒定角速度
- Chrono 自动计算向心力和运动轨迹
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


# ============== 自定义请求模型 ==============

class CircularMotionSceneCreateRequest(BaseModel):
    """圆周运动场景创建请求（不要求 type 字段）"""
    name: str
    params: SceneParams
    description: Optional[str] = None


# ============== 数据模型 ==============

class CircularMotionConfig(BaseModel):
    """圆周运动配置"""
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    radius: float = Field(default=1.0, description="圆周半径 (m)", ge=0.1, le=10)
    angular_velocity: float = Field(default=3.14, description="角速度 (rad/s)", ge=-20, le=20)
    shape: str = Field(default="sphere", description="物体形状")
    color: str = Field(default="#8B5CF6", description="物体颜色")
    object_size: float = Field(default=0.3, description="物体尺寸 (m)")


class CircularMotionScene:
    """
    圆周运动场景 - 严格使用 Chrono 引擎

    Chrono 实现原理:
    1. 创建 Chrono 物理系统
    2. 创建定子 (固定中心点) 和转子 (旋转物体)
    3. 使用 ChLinkMotorRotationSpeed 连接，设置恒定角速度
    4. 调用 system.DoStepDynamics(dt) 让 Chrono 自动计算物理状态

    ⭐ 关键：不手动计算物理公式，让 Chrono 引擎处理所有物理计算！
    """

    def __init__(
        self,
        scene_id: str,
        config: CircularMotionConfig,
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

        # ⭐ 创建圆周运动系统
        self._setup_circular_motion()

        logger.info(f"CircularMotionScene {scene_id} 初始化完成，使用 Chrono PhysicsEngine")
        logger.info(f"  质量: {config.mass} kg")
        logger.info(f"  圆周半径: {config.radius} m")
        logger.info(f"  角速度: {config.angular_velocity} rad/s")
        logger.info(f"  ⭐ Chrono 会自动计算圆周轨迹")

    def _setup_circular_motion(self):
        """设置圆周运动系统"""
        # 获取 Chrono 系统
        system = self.engine.system

        # 关闭重力（圆周运动在水平面）
        import pychrono as chrono
        system.SetGravitationalAcceleration(chrono.ChVector3d(0, 0, 0))

        # 1. 创建定子 (固定中心点)
        stator = chrono.ChBody()
        stator.SetFixed(True)
        stator.SetPos(chrono.ChVector3d(0, 0, 0))
        system.Add(stator)

        # 2. 创建转子 (旋转物体)
        # 根据形状选择不同的几何体
        if self.config.shape == "sphere":
            rotor = chrono.ChBodyEasySphere(
                self.config.object_size / 2,
                self.config.mass,
                True,  # 可视化
                False  # 不需要碰撞
            )
        elif self.config.shape == "box":
            rotor = chrono.ChBodyEasyBox(
                self.config.object_size,
                self.config.object_size,
                self.config.object_size,
                self.config.mass,
                True,
                False
            )
        else:
            # 默认使用球体
            rotor = chrono.ChBodyEasySphere(
                self.config.object_size / 2,
                self.config.mass,
                True,
                False
            )

        # 设置初始位置 (在 X 轴上，距离中心 radius 处)
        rotor.SetPos(chrono.ChVector3d(self.config.radius, 0, 0))
        system.Add(rotor)

        # 3. 创建旋转电机 (连接转子和定子)
        motor = chrono.ChLinkMotorRotationSpeed()
        # 使用正确的 Initialize 参数签名: body1, body2, bool, pos1, pos2, dir1, dir2
        # pos1: rotor 上的连接点 (局部坐标，原点)
        # pos2: stator 上的连接点 (局部坐标，原点)
        # dir1: rotor 上的旋转轴 (Z 轴)
        # dir2: stator 上的旋转轴 (Z 轴)
        motor.Initialize(
            rotor, stator, False,
            chrono.ChVector3d(0, 0, 0),  # pos1
            chrono.ChVector3d(0, 0, 0),  # pos2
            chrono.ChVector3d(0, 0, 1),  # dir1 (Z axis)
            chrono.ChVector3d(0, 0, 1)   # dir2 (Z axis)
        )

        # 设置恒定角速度
        speed_func = chrono.ChFunctionConst(self.config.angular_velocity)
        motor.SetSpeedFunction(speed_func)

        system.Add(motor)

        # 保存引用
        self.rotor = rotor
        self.motor = motor
        self.rotor_id = "rotor"

    def step(self, dt: float) -> ObjectState:
        """
        物理步进 - 使用 Chrono 引擎

        ⭐ 关键：调用 engine.step(dt) 内部会执行 system.DoStepDynamics(dt)
        Chrono 会自动计算：
        - 旋转角度更新
        - 位置变化 (圆周运动)
        - 向心加速度
        - 所有物理约束

        Returns:
            ObjectState: 当前物体状态
        """
        # ⭐ 让 Chrono 物理引擎计算下一帧状态
        self.engine.step(dt)

        self.current_time += dt
        self.tick += 1

        # 直接从 rotor 对象获取状态（因为 rotor 不是通过 add_body 添加的）
        import pychrono as chrono
        pos = self.rotor.GetPos()
        vel = self.rotor.GetPosDt()
        rot = self.rotor.GetRot()

        # 转换为列表格式
        pos_list = [pos.x, pos.y, pos.z]
        vel_list = [vel.x, vel.y, vel.z]
        rot_list = [rot.e1, rot.e2, rot.e3, rot.e0]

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
        self._setup_circular_motion()

        logger.info(f"场景已重置: {self.scene_id}")


# ============== 场景存储 ==============

# 场景 ID -> 场景实例
scenes: Dict[str, CircularMotionScene] = {}

# 场景 ID -> 异步任务
simulation_tasks: Dict[str, asyncio.Task] = {}


# ============== 预设场景配置 ==============

PRESETS = [
    {
        "preset_id": "cm_slow",
        "name": "慢速圆周运动",
        "description": "低速匀速圆周运动，易于观察轨迹",
        "config": {
            "mass": 1.0,
            "radius": 2.0,
            "angular_velocity": 1.57,  # π/2 rad/s ≈ 0.5 rev/s
            "shape": "sphere",
            "color": "#8B5CF6",
            "object_size": 0.3
        },
        "theory": {
            "period": 4.0,  # T = 2π/ω = 2π/1.57 ≈ 4s
            "linear_velocity": 3.14,  # v = ω·r = 1.57 * 2 ≈ 3.14 m/s
            "centripetal_acc": 4.93,  # a_c = ω²·r = 1.57² * 2 ≈ 4.93 m/s²
            "note": "周期 ≈ 4s, 线速度 ≈ 3.14 m/s"
        }
    },
    {
        "preset_id": "cm_normal",
        "name": "标准圆周运动",
        "description": "标准速度圆周运动",
        "config": {
            "mass": 1.0,
            "radius": 1.5,
            "angular_velocity": 3.14,  # π rad/s ≈ 0.5 rev/s (实际上 π rad/s 是 0.5 rev/s)
            "shape": "sphere",
            "color": "#F59E0B",
            "object_size": 0.3
        },
        "theory": {
            "period": 2.0,  # T = 2π/π = 2s
            "linear_velocity": 4.71,  # v = π * 1.5 ≈ 4.71 m/s
            "centripetal_acc": 14.8,  # a_c = π² * 1.5 ≈ 14.8 m/s²
            "note": "周期 = 2s, 线速度 ≈ 4.71 m/s"
        }
    },
    {
        "preset_id": "cm_fast",
        "name": "快速圆周运动",
        "description": "高速圆周运动，展示较大向心加速度",
        "config": {
            "mass": 1.0,
            "radius": 1.0,
            "angular_velocity": 6.28,  # 2π rad/s = 1 rev/s
            "shape": "box",
            "color": "#EF4444",
            "object_size": 0.4
        },
        "theory": {
            "period": 1.0,  # T = 2π/2π = 1s
            "linear_velocity": 6.28,  # v = 2π * 1 = 6.28 m/s
            "centripetal_acc": 39.5,  # a_c = (2π)² * 1 ≈ 39.5 m/s²
            "note": "周期 = 1s, 线速度 ≈ 6.28 m/s"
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
    scene_id = f"cm_scene_{uuid.uuid4().hex[:12]}"
    config = CircularMotionConfig(**config_dict)
    scene = CircularMotionScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": preset["name"],
        "type": "circular_motion",
        "params": config.model_dump(),
        "theory": preset.get("theory", {}),
        "status": "ready",
        "created_at": time_module.time()
    }


@router.post("/scenes")
async def create_custom_scene(request: CircularMotionSceneCreateRequest):
    """创建自定义场景"""
    # 过滤掉 None 值，让 Pydantic 使用默认值
    params_dict = {k: v for k, v in request.params.model_dump().items() if v is not None}
    config = CircularMotionConfig(**params_dict)
    scene_id = f"cm_scene_{uuid.uuid4().hex[:12]}"
    scene = CircularMotionScene(scene_id, config, time_module.time())
    scenes[scene_id] = scene

    return {
        "scene_id": scene_id,
        "name": request.name,
        "type": "circular_motion",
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
        default_config = CircularMotionConfig()
        scene = CircularMotionScene(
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
        "name": f"圆周运动场景 {scene_id}",
        "type": "circular_motion",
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

async def start_circular_motion_simulation(scene_id: str, manager, dt: float = 1/60):
    """
    圆周运动仿真循环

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

    logger.info(f"圆周运动仿真启动: {scene_id}")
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


def pause_circular_motion_simulation(scene_id: str):
    """暂停圆周运动仿真"""
    if scene_id in scenes:
        scenes[scene_id].paused = True
        logger.info(f"仿真已暂停: {scene_id}")


def reset_circular_motion_simulation(scene_id: str):
    """重置圆周运动仿真"""
    if scene_id in scenes:
        scenes[scene_id].reset()
        logger.info(f"仿真已重置: {scene_id}")
