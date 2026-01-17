"""
Electromagnetic Scene Handler

电磁场场景处理器，集成 ElectromagneticEngine 到后端 API
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import time
import asyncio

from core.electromagnetic_engine import ElectromagneticEngine
from schemas import (
    SceneType,
    SceneParams,
    ObjectState,
    create_state_message,
    create_error_message,
)
from utils.logging import logger
from utils.id_generator import generate_object_id


router = APIRouter(tags=["electromagnetic"])


# ==================== 数据模型 ====================

class ElectromagneticSceneConfig(BaseModel):
    """电磁场场景配置"""
    name: str = Field(..., description="场景名称")
    description: Optional[str] = Field(None, description="场景描述")

    # 粒子配置
    particles: List[Dict[str, Any]] = Field(
        ...,
        description="粒子列表，每个粒子包含 shape, mass, charge, position, velocity"
    )

    # 电场配置
    efields: List[Dict[str, Any]] = Field(
        default_factory=list,
        description="电场列表，每个电场包含 field_id, e_vector, region (可选)"
    )

    # 磁场配置
    bfields: List[Dict[str, Any]] = Field(
        default_factory=list,
        description="磁场列表，每个磁场包含 field_id, b_vector, region (可选)"
    )

    # 仿真参数
    dt: float = Field(0.001, description="时间步长 (s)")
    max_ticks: Optional[int] = Field(None, description="最大步数，None 表示无限")


class ElectromagneticSceneState(BaseModel):
    """电磁场场景状态"""
    scene_id: str
    status: str  # created, running, paused, completed, error
    tick: int
    time: float
    particles: List[ObjectState]


# ==================== 场景管理 ====================

# 全局场景存储
scenes: Dict[str, ElectromagneticSceneConfig] = {}
engines: Dict[str, ElectromagneticEngine] = {}
simulation_tasks: Dict[str, asyncio.Task] = {}
simulation_running: Dict[str, bool] = {}


@router.post("/scenes", response_model=Dict[str, str])
async def create_electromagnetic_scene(config: ElectromagneticSceneConfig):
    """
    创建电磁场场景

    请求体示例:
    ```json
    {
        "name": "回旋运动演示",
        "description": "带电粒子在磁场中的回旋运动",
        "particles": [
            {
                "shape": "sphere",
                "mass": 1.0,
                "charge": 1.0,
                "position": [0, 0, 0],
                "velocity": [10, 0, 0],
                "radius": 0.5
            }
        ],
        "efields": [],
        "bfields": [
            {
                "field_id": "B1",
                "b_vector": [0, 0, 1],
                "region": null
            }
        ],
        "dt": 0.001
    }
    ```
    """
    scene_id = f"em_scene_{generate_object_id()}"
    scenes[scene_id] = config
    logger.info(f"创建电磁场场景: {scene_id} - {config.name}")
    return {"scene_id": scene_id, "status": "created"}


@router.get("/scenes", response_model=List[Dict[str, Any]])
async def list_electromagnetic_scenes():
    """获取所有电磁场场景"""
    result = []
    for scene_id, config in scenes.items():
        result.append({
            "scene_id": scene_id,
            "name": config.name,
            "description": config.description,
            "particle_count": len(config.particles),
            "efield_count": len(config.efields),
            "bfield_count": len(config.bfields),
        })
    return result


@router.get("/scenes/{scene_id}")
async def get_electromagnetic_scene(scene_id: str):
    """获取电磁场场景详情"""
    if scene_id not in scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    config = scenes[scene_id]
    running = simulation_running.get(scene_id, False)

    return {
        "scene_id": scene_id,
        "config": config.dict(),
        "status": "running" if running else "created",
        "tick": engines[scene_id].tick if scene_id in engines else 0,
        "time": engines[scene_id].time if scene_id in engines else 0.0,
    }


@router.delete("/scenes/{scene_id}")
async def delete_electromagnetic_scene(scene_id: str):
    """删除电磁场场景"""
    if scene_id not in scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    # 如果正在运行，先停止
    if simulation_running.get(scene_id, False):
        simulation_running[scene_id] = False
        if scene_id in simulation_tasks:
            simulation_tasks[scene_id].cancel()
            del simulation_tasks[scene_id]

    del scenes[scene_id]
    if scene_id in engines:
        del engines[scene_id]
    simulation_running.pop(scene_id, None)

    logger.info(f"删除电磁场场景: {scene_id}")
    return {"success": True, "message": "场景已删除"}


# ==================== 仿真控制 ====================

@router.post("/scenes/{scene_id}/start")
async def start_electromagnetic_simulation(
    scene_id: str,
    websocket_manager = None
):
    """启动电磁场仿真"""
    if scene_id not in scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    if simulation_running.get(scene_id, False):
        raise HTTPException(status_code=400, detail="仿真已在运行")

    # 初始化引擎
    config = scenes[scene_id]
    engine = ElectromagneticEngine()

    # 设置电场
    for efield in config.efields:
        engine.set_efield(
            efield["field_id"],
            efield["e_vector"],
            efield.get("region")
        )

    # 设置磁场
    for bfield in config.bfields:
        engine.set_bfield(
            bfield["field_id"],
            bfield["b_vector"],
            bfield.get("region")
        )

    # 添加粒子
    particle_ids = []
    for p in config.particles:
        pid = engine.add_charged_particle(
            shape=p["shape"],
            mass=p["mass"],
            charge=p["charge"],
            position=p["position"],
            velocity=p.get("velocity"),
            rotation=p.get("rotation"),
            **{k: v for k, v in p.items() if k not in ["shape", "mass", "charge", "position", "velocity", "rotation"]}
        )
        particle_ids.append(pid)

    engines[scene_id] = engine
    simulation_running[scene_id] = True

    # 启动仿真循环
    simulation_tasks[scene_id] = asyncio.create_task(
        electromagnetic_simulation_loop(
            scene_id,
            engine,
            config.dt,
            config.max_ticks,
            websocket_manager
        )
    )

    logger.info(f"启动电磁场仿真: {scene_id}")
    return {"success": True, "status": "running"}


@router.post("/scenes/{scene_id}/pause")
async def pause_electromagnetic_simulation(scene_id: str):
    """暂停电磁场仿真"""
    if scene_id not in scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    if not simulation_running.get(scene_id, False):
        raise HTTPException(status_code=400, detail="仿真未在运行")

    simulation_running[scene_id] = False
    logger.info(f"暂停电磁场仿真: {scene_id}")
    return {"success": True, "status": "paused"}


@router.post("/scenes/{scene_id}/reset")
async def reset_electromagnetic_simulation(scene_id: str):
    """重置电磁场仿真"""
    if scene_id not in scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    # 停止当前仿真
    simulation_running[scene_id] = False
    if scene_id in simulation_tasks:
        simulation_tasks[scene_id].cancel()
        del simulation_tasks[scene_id]

    # 重新初始化引擎
    config = scenes[scene_id]
    engine = ElectromagneticEngine()

    for efield in config.efields:
        engine.set_efield(efield["field_id"], efield["e_vector"], efield.get("region"))
    for bfield in config.bfields:
        engine.set_bfield(bfield["field_id"], bfield["b_vector"], bfield.get("region"))

    for p in config.particles:
        engine.add_charged_particle(
            p["shape"], p["mass"], p["charge"], p["position"],
            p.get("velocity"), p.get("rotation")
        )

    engines[scene_id] = engine
    logger.info(f"重置电磁场仿真: {scene_id}")
    return {"success": True, "status": "reset"}


@router.get("/scenes/{scene_id}/state")
async def get_electromagnetic_state(scene_id: str):
    """获取电磁场仿真状态"""
    if scene_id not in scenes:
        raise HTTPException(status_code=404, detail=f"场景 {scene_id} 不存在")

    if scene_id not in engines:
        return {
            "scene_id": scene_id,
            "status": "created",
            "tick": 0,
            "time": 0.0,
            "particles": [],
        }

    engine = engines[scene_id]
    state = engine.get_state()

    # 转换为 ObjectState 格式
    particles = []
    for obj in state["objects"]:
        particles.append(ObjectState(
            id=obj["id"],
            position=obj["position"],
            rotation=obj["rotation"],
            velocity=obj["velocity"],
        ))

    return {
        "scene_id": scene_id,
        "status": "running" if simulation_running.get(scene_id, False) else "paused",
        "tick": state["tick"],
        "time": state["time"],
        "particles": particles,
    }


# ==================== 仿真循环 ====================

async def electromagnetic_simulation_loop(
    scene_id: str,
    engine: ElectromagneticEngine,
    dt: float,
    max_ticks: Optional[int],
    websocket_manager = None
):
    """
    电磁场仿真循环

    在后台运行物理步进，并通过 WebSocket 推送状态更新
    """
    logger.info(f"电磁场仿真循环启动: {scene_id}")
    start_time = time.time()

    try:
        while simulation_running.get(scene_id, False):
            # 检查最大步数
            if max_ticks and engine.tick >= max_ticks:
                logger.info(f"仿真达到最大步数: {max_ticks}")
                break

            # 物理步进
            state = engine.step_em(dt)

            # 转换为 ObjectState 格式
            particles = []
            for obj in state["objects"]:
                particles.append(ObjectState(
                    id=obj["id"],
                    position=obj["position"],
                    rotation=obj["rotation"],
                    velocity=obj["velocity"],
                ))

            # 通过 WebSocket 推送状态
            if websocket_manager:
                state_msg = create_state_message(
                    simulation_id=scene_id,
                    tick=state["tick"],
                    time=state["time"],
                    objects=particles
                )
                await websocket_manager.send_to_subscribers(scene_id, state_msg.dict())

            # 控制帧率 (60 FPS)
            await asyncio.sleep(1/60)

    except Exception as e:
        logger.error(f"电磁场仿真循环异常: {e}")
    finally:
        simulation_running[scene_id] = False
        logger.info(f"电磁场仿真循环结束: {scene_id}, 耗时: {time.time() - start_time:.2f}s")


# ==================== 预设场景 ====================

@router.get("/presets", response_model=Dict[str, Any])
async def list_electromagnetic_presets():
    """获取电磁场预设场景"""
    presets_list = [
        {
            "id": "em_cyclotron",
            "name": "回旋运动",
            "description": "带电粒子在匀强磁场中的回旋运动",
            "config": {
                "particles": [
                    {
                        "shape": "sphere",
                        "mass": 1.0,
                        "charge": 1.0,
                        "position": [0, 0, 0],
                        "velocity": [10, 0, 0],
                        "radius": 0.3
                    }
                ],
                "efields": [],
                "bfields": [
                    {
                        "field_id": "B1",
                        "b_vector": [0, 0, 1],
                        "region": None
                    }
                ],
                "dt": 0.001
            }
        },
        {
            "id": "em_acceleration",
            "name": "电场加速",
            "description": "带电粒子在电场中的加速运动",
            "config": {
                "particles": [
                    {
                        "shape": "sphere",
                        "mass": 1.0,
                        "charge": 1.0,
                        "position": [0, 0, 0],
                        "velocity": [0, 0, 0],
                        "radius": 0.3
                    }
                ],
                "efields": [
                    {
                        "field_id": "E1",
                        "e_vector": [100, 0, 0],
                        "region": None
                    }
                ],
                "bfields": [],
                "dt": 0.001
            }
        },
        {
            "id": "em_lorentz",
            "name": "洛伦兹力",
            "description": "带电粒子在电磁场中运动（速度选择器）",
            "config": {
                "particles": [
                    {
                        "shape": "sphere",
                        "mass": 1.0,
                        "charge": 1.0,
                        "position": [0, 0, 0],
                        "velocity": [10, 5, 0],
                        "radius": 0.3
                    }
                ],
                "efields": [
                    {
                        "field_id": "E1",
                        "e_vector": [50, 0, 0],
                        "region": None
                    }
                ],
                "bfields": [
                    {
                        "field_id": "B1",
                        "b_vector": [0, 0, 1],
                        "region": None
                    }
                ],
                "dt": 0.001
            }
        },
    ]

    # 为前端添加 preset_id 字段（与 id 相同）
    for preset in presets_list:
        preset["preset_id"] = preset["id"]

    return {"presets": presets_list}


@router.post("/presets/{preset_id}")
async def create_from_preset(preset_id: str, name: Optional[str] = None):
    """从预设创建电磁场场景"""
    result = await list_electromagnetic_presets()
    presets_list = result["presets"]
    preset = next((p for p in presets_list if p["id"] == preset_id), None)

    if not preset:
        raise HTTPException(status_code=404, detail=f"预设 {preset_id} 不存在")

    scene_id = f"em_scene_{generate_object_id()}"
    config = ElectromagneticSceneConfig(
        name=name or preset["name"],
        description=preset["description"],
        **preset["config"]
    )
    scenes[scene_id] = config

    logger.info(f"从预设创建电磁场场景: {scene_id} - {preset['name']}")
    return {"scene_id": scene_id, "status": "created", "preset_id": preset_id}
