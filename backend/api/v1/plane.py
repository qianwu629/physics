"""
平面物体 API

物理原理:
- 平面作为固定刚体（地面/墙壁）
- 支持动摩擦系数和恢复系数
- 用于碰撞检测场景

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

class PlaneConfig(BaseModel):
    """平面物体配置"""
    # 平面几何
    normal: List[float] = Field(default=[0, 1, 0], description="法向量 [nx, ny, nz]")
    point: List[float] = Field(default=[0, 0, 0], description="平面上一点 [x, y, z] (m)")
    size: Tuple[float, float] = Field(default=(10, 10), description="平面大小 (width, depth) (m)")

    # 物理属性
    friction: float = Field(default=0.5, description="动摩擦系数 (μ)", ge=0.0, le=1.0)
    restitution: float = Field(default=0.8, description="恢复系数 (e)", ge=0.0, le=1.0)
    thickness: float = Field(default=0.1, description="平面厚度 (m)", ge=0.01, le=1.0)

    # 可视化
    color: str = Field(default="#808080", description="平面颜色 (hex)")
    show_grid: bool = Field(default=True, description="是否显示网格")


class PlaneObjectConfig(BaseModel):
    """平面上的物体配置"""
    shape: str = Field(default="sphere", description="物体形状 (sphere, box, cylinder)")
    mass: float = Field(default=1.0, description="物体质量 (kg)", ge=0.1, le=100)
    position: List[float] = Field(default=[0, 1, 0], description="物体初始位置 [x, y, z] (m)")
    velocity: List[float] = Field(default=[1, 0, 0], description="物体初速度 [vx, vy, vz] (m/s)")
    radius: float = Field(default=0.2, description="球体/圆柱半径 (m)", ge=0.01, le=2.0)
    size: List[float] = Field(default=[0.3, 0.3, 0.3], description="盒子尺寸 [x, y, z] (m)")
    color: str = Field(default="#6366f1", description="物体颜色 (hex)")


class PlaneSceneConfig(BaseModel):
    """平面场景配置"""
    plane: PlaneConfig = Field(default_factory=PlaneConfig, description="平面配置")
    objects: List[PlaneObjectConfig] = Field(default_factory=list, description="平面上的物体列表")
    gravity: float = Field(default=9.81, description="重力加速度 (m/s²)", ge=0, le=50)


# ============== 场景类 ==============

class PlaneScene:
    """平面物体场景 - 基于 Chrono PhysicsEngine

    Chrono 实现原理:
    1. 使用 ChBodyEasyBox 创建固定平面（地面）
    2. 设置摩擦系数和恢复系数
    3. 在平面上方创建物体
    4. 让 Chrono 自动处理碰撞检测和物理计算
    """

    def __init__(
        self,
        scene_id: str,
        config: PlaneSceneConfig,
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
        self.engine.set_gravity([0, -config.gravity, 0])

        # 存储物体 ID
        self.plane_id = None
        self.object_ids = []

        # 初始化场景
        self._initialize_scene()

        logger.info(f"平面场景 {scene_id} 初始化完成")

    def _initialize_scene(self):
        """初始化平面场景"""
        plane_cfg = self.config.plane

        # 计算平面位置（使 point 位于平面顶部）
        # 平面是 ChBodyEasyBox，position 是质心
        # 我们希望平面顶部在 point 位置，所以质心需要向下偏移 thickness/2
        plane_y = plane_cfg.point[1] - plane_cfg.thickness / 2
        plane_position = [plane_cfg.point[0], plane_y, plane_cfg.point[2]]

        # 创建平面（使用 box 模拟平面）
        self.plane_id = self.engine.add_body(
            shape="box",
            mass=1000,  # 大质量使其几乎不受物体影响
            position=plane_position,
            velocity=[0, 0, 0],
            fixed=True,
            size=[plane_cfg.size[0], plane_cfg.thickness, plane_cfg.size[1]],
            color=plane_cfg.color,
        )

        # 设置摩擦系数和恢复系数
        # 注意: PhysicsEngine 需要扩展这些方法，暂时跳过
        # self.engine.set_friction(self.plane_id, plane_cfg.friction)
        # self.engine.set_restitution(self.plane_id, plane_cfg.restitution)

        logger.info(f"平面创建成功: id={self.plane_id}, size={plane_cfg.size}, friction={plane_cfg.friction}")

        # 创建物体
        for obj_cfg in self.config.objects:
            obj_id = self._add_object(obj_cfg)
            self.object_ids.append(obj_id)

    def _add_object(self, config: PlaneObjectConfig) -> str:
        """添加物体到场景"""
        obj_id = generate_object_id()

        if config.shape == "sphere":
            body_id = self.engine.add_body(
                shape="sphere",
                mass=config.mass,
                position=config.position,
                velocity=config.velocity,
                radius=config.radius,
                color=config.color,
            )
        elif config.shape == "box":
            body_id = self.engine.add_body(
                shape="box",
                mass=config.mass,
                position=config.position,
                velocity=config.velocity,
                size=config.size,
                color=config.color,
            )
        elif config.shape == "cylinder":
            body_id = self.engine.add_body(
                shape="cylinder",
                mass=config.mass,
                position=config.position,
                velocity=config.velocity,
                radius=config.radius,
                height=config.size[1],  # 使用 y 作为高度
                color=config.color,
            )
        else:
            raise ValueError(f"不支持的物体形状: {config.shape}")

        logger.info(f"物体创建成功: id={obj_id}, shape={config.shape}, mass={config.mass}")
        return body_id

    def step(self, dt: float) -> Dict[str, Any]:
        """步进仿真"""
        if not self.running or self.paused:
            return self.get_state()

        # 调用 PhysicsEngine step
        state = self.engine.step(dt)
        self.current_time = state["time"]
        self.tick = state["tick"]

        return self.get_state()

    def get_state(self) -> Dict[str, Any]:
        """获取场景状态"""
        bodies = {}

        # 获取平面状态
        if self.plane_id:
            plane_state = self.engine.get_body_state(self.plane_id)
            bodies[self.plane_id] = {
                "type": "box",
                "position": plane_state["position"],
                "velocity": plane_state.get("velocity", [0, 0, 0]),
                "rotation": plane_state.get("rotation", [0, 0, 0, 1]),
                "color": self.config.plane.color,
            }

        # 获取物体状态
        for obj_id in self.object_ids:
            obj_state = self.engine.get_body_state(obj_id)
            # 找到对应的配置获取形状
            obj_cfg = next((o for o in self.config.objects if o.position == obj_state.get("initial_position", [])), None)
            shape = obj_cfg.shape if obj_cfg else "sphere"
            color = obj_cfg.color if obj_cfg else "#6366f1"

            bodies[obj_id] = {
                "type": shape,
                "position": obj_state["position"],
                "velocity": obj_state.get("velocity", [0, 0, 0]),
                "rotation": obj_state.get("rotation", [0, 0, 0, 1]),
                "color": color,
            }

        return {
            "scene_id": self.scene_id,
            "tick": self.tick,
            "time": self.current_time,
            "bodies": bodies,
        }

    def start(self):
        """启动仿真"""
        self.running = True
        self.paused = False
        logger.info(f"平面场景 {self.scene_id} 已启动")

    def pause(self):
        """暂停仿真"""
        self.paused = not self.paused
        logger.info(f"平面场景 {self.scene_id} 暂停状态: {self.paused}")

    def reset(self):
        """重置仿真"""
        self.running = False
        self.paused = False
        self.current_time = 0.0
        self.tick = 0

        # 重新初始化引擎
        self.engine = PhysicsEngine()
        self.engine.set_gravity([0, -self.config.gravity, 0])
        self._initialize_scene()

        logger.info(f"平面场景 {self.scene_id} 已重置")


# ============== 全局场景存储 ==============

# 存储活动场景
active_scenes: Dict[str, PlaneScene] = {}


# ============== API 端点 ==============

@router.post("/create", response_model=SceneResponse)
async def create_plane_scene(request: SceneCreateRequest):
    """创建平面场景"""
    try:
        scene_id = generate_scene_id()
        created_at = time_module.time()

        # 解析配置
        config = PlaneSceneConfig(**request.config)

        # 创建场景
        scene = PlaneScene(scene_id, config, created_at)
        active_scenes[scene_id] = scene

        return SceneResponse(
            scene_id=scene_id,
            name=request.name,
            type="plane",
            config=request.config,
            created_at=created_at,
        )
    except Exception as e:
        logger.error(f"创建平面场景失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{scene_id}/start")
async def start_plane_scene(scene_id: str):
    """启动平面场景仿真"""
    if scene_id not in active_scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    scene = active_scenes[scene_id]
    scene.start()

    return {"message": f"场景 {scene_id} 已启动", "scene_id": scene_id}


@router.post("/{scene_id}/pause")
async def pause_plane_scene(scene_id: str):
    """暂停平面场景仿真"""
    if scene_id not in active_scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    scene = active_scenes[scene_id]
    scene.pause()

    return {"message": f"场景 {scene_id} 暂停状态: {scene.paused}", "scene_id": scene_id}


@router.post("/{scene_id}/reset")
async def reset_plane_scene(scene_id: str):
    """重置平面场景仿真"""
    if scene_id not in active_scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    scene = active_scenes[scene_id]
    scene.reset()

    return {"message": f"场景 {scene_id} 已重置", "scene_id": scene_id}


@router.get("/{scene_id}/state")
async def get_plane_scene_state(scene_id: str):
    """获取平面场景状态"""
    if scene_id not in active_scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    scene = active_scenes[scene_id]
    return scene.get_state()


# ============== 预设场景 ==============

@router.get("/presets", response_model=List[Dict[str, Any]])
async def get_plane_presets():
    """获取平面场景预设列表"""
    presets = [
        {
            "id": "plane_001",
            "name": "物体在平面上的滑动",
            "description": "物体在水平面上滑动，观察摩擦力的影响",
            "config": {
                "plane": {
                    "normal": [0, 1, 0],
                    "point": [0, 0, 0],
                    "size": (10, 10),
                    "friction": 0.3,
                    "restitution": 0.5,
                    "thickness": 0.1,
                    "color": "#808080",
                    "show_grid": True,
                },
                "objects": [
                    {
                        "shape": "sphere",
                        "mass": 1.0,
                        "position": [0, 0.5, 0],
                        "velocity": [2, 0, 0],
                        "radius": 0.2,
                        "color": "#6366f1",
                    }
                ],
                "gravity": 9.81,
            },
        },
        {
            "id": "plane_002",
            "name": "球体在平面上的弹跳",
            "description": "球体掉落到平面上，观察恢复系数的影响",
            "config": {
                "plane": {
                    "normal": [0, 1, 0],
                    "point": [0, 0, 0],
                    "size": (10, 10),
                    "friction": 0.5,
                    "restitution": 0.9,  # 高恢复系数，弹跳明显
                    "thickness": 0.1,
                    "color": "#808080",
                    "show_grid": True,
                },
                "objects": [
                    {
                        "shape": "sphere",
                        "mass": 1.0,
                        "position": [0, 3, 0],  # 从较高处掉落
                        "velocity": [0, 0, 0],
                        "radius": 0.2,
                        "color": "#f472b6",
                    }
                ],
                "gravity": 9.81,
            },
        },
        {
            "id": "plane_003",
            "name": "多物体碰撞",
            "description": "多个物体在平面上运动和碰撞",
            "config": {
                "plane": {
                    "normal": [0, 1, 0],
                    "point": [0, 0, 0],
                    "size": (10, 10),
                    "friction": 0.2,
                    "restitution": 0.8,
                    "thickness": 0.1,
                    "color": "#808080",
                    "show_grid": True,
                },
                "objects": [
                    {
                        "shape": "sphere",
                        "mass": 1.0,
                        "position": [-1, 0.3, 0],
                        "velocity": [1.5, 0, 0],
                        "radius": 0.2,
                        "color": "#6366f1",
                    },
                    {
                        "shape": "sphere",
                        "mass": 1.5,
                        "position": [1, 0.3, 0],
                        "velocity": [-1, 0, 0],
                        "radius": 0.25,
                        "color": "#f472b6",
                    },
                ],
                "gravity": 9.81,
            },
        },
        {
            "id": "plane_004",
            "name": "盒子滑动与翻滚",
            "description": "盒子在平面上滑动，观察摩擦力和力矩的影响",
            "config": {
                "plane": {
                    "normal": [0, 1, 0],
                    "point": [0, 0, 0],
                    "size": (10, 10),
                    "friction": 0.5,
                    "restitution": 0.3,
                    "thickness": 0.1,
                    "color": "#808080",
                    "show_grid": True,
                },
                "objects": [
                    {
                        "shape": "box",
                        "mass": 1.0,
                        "position": [0, 0.5, 0],
                        "velocity": [2, 0, 0.5],  # 有 z 方向速度，可能翻滚
                        "size": [0.3, 0.3, 0.3],
                        "color": "#10b981",
                    }
                ],
                "gravity": 9.81,
            },
        },
    ]

    return presets
