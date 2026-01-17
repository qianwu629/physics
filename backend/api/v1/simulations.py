"""
仿真控制 API

集成 negotiate 模块协议
"""

from fastapi import APIRouter, status
from typing import Dict, Optional
import time
import uuid

# 使用 negotiate 模块的 schemas
import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '../../negotiate'))
from schemas import (
    SimulationStatus,
    create_success_response,
    create_error_response,
    create_websocket_message,
    MessageType,
    ErrorCode,
)

router = APIRouter()

# ============================================================================
# 仿真实例存储（临时实现，生产环境使用 MySQL + Redis）
# ============================================================================

_simulations: Dict[str, dict] = {}


# ============================================================================
# API 端点
# ============================================================================

@router.post("/simulations")
async def create_simulation(request: dict) -> dict:
    """
    创建仿真实例

    Args:
        request: 创建仿真请求
            - scene_id: 场景 ID
            - config: 可选的场景配置

    Returns:
        创建的仿真实例响应
    """
    simulation_id = f"sim_{uuid.uuid4().hex[:8]}"
    scene_id = request.get("scene_id")
    config = request.get("config", {})

    if not scene_id:
        return create_error_response(
            ErrorCode.INVALID_REQUEST,
            "缺少必需参数: scene_id"
        )

    # 验证场景是否存在
    from api.v1.scenes import PRESET_SCENES, _custom_scenes
    scene_exists = any(s["id"] == scene_id for s in PRESET_SCENES) or scene_id in _custom_scenes

    if not scene_exists:
        return create_error_response(
            ErrorCode.SCENE_NOT_FOUND,
            f"场景 {scene_id} 不存在"
        )

    simulation = {
        "simulation_id": simulation_id,
        "scene_id": scene_id,
        "status": SimulationStatus.CREATED,
        "current_time": 0.0,
        "config": config,
        "created_at": time.time(),
        "bodies": {},  # 物体状态
    }

    _simulations[simulation_id] = simulation

    return create_success_response({
        "simulation_id": simulation_id,
        "scene_id": scene_id,
        "status": SimulationStatus.CREATED
    })


@router.get("/simulations/{simulation_id}")
async def get_simulation(simulation_id: str) -> dict:
    """
    获取仿真状态

    Args:
        simulation_id: 仿真 ID

    Returns:
        仿真状态响应
    """
    simulation = _simulations.get(simulation_id)

    if not simulation:
        return create_error_response(
            ErrorCode.SIMULATION_NOT_FOUND,
            f"仿真实例 {simulation_id} 不存在"
        )

    return create_success_response({
        "simulation_id": simulation_id,
        "scene_id": simulation["scene_id"],
        "status": simulation["status"],
        "current_time": simulation["current_time"],
        "config": simulation["config"],
        "created_at": simulation["created_at"]
    })


@router.post("/simulations/{simulation_id}/start")
async def start_simulation(simulation_id: str, request: Optional[dict] = None) -> dict:
    """
    启动仿真

    Args:
        simulation_id: 仿真 ID
        request: 可选的启动参数
            - time_step: 时间步长（默认 0.01s）
            - max_duration: 最大持续时间（默认 10s）

    Returns:
        启动结果响应
    """
    simulation = _simulations.get(simulation_id)

    if not simulation:
        return create_error_response(
            ErrorCode.SIMULATION_NOT_FOUND,
            f"仿真实例 {simulation_id} 不存在"
        )

    if simulation["status"] == SimulationStatus.RUNNING:
        return create_error_response(
            ErrorCode.SIMULATION_ALREADY_RUNNING,
            "仿真正在运行中"
        )

    # 更新状态
    simulation["status"] = SimulationStatus.RUNNING

    # TODO: 启动物理引擎
    # 这里应该调用相应的物理场景模块

    return create_success_response({
        "simulation_id": simulation_id,
        "status": SimulationStatus.RUNNING
    })


@router.post("/simulations/{simulation_id}/pause")
async def pause_simulation(simulation_id: str) -> dict:
    """
    暂停仿真

    Args:
        simulation_id: 仿真 ID

    Returns:
        暂停结果响应
    """
    simulation = _simulations.get(simulation_id)

    if not simulation:
        return create_error_response(
            ErrorCode.SIMULATION_NOT_FOUND,
            f"仿真实例 {simulation_id} 不存在"
        )

    if simulation["status"] != SimulationStatus.RUNNING:
        return create_error_response(
            ErrorCode.INVALID_REQUEST,
            "仿真未在运行中"
        )

    simulation["status"] = SimulationStatus.PAUSED

    # TODO: 暂停物理引擎

    return create_success_response({
        "simulation_id": simulation_id,
        "status": SimulationStatus.PAUSED
    })


@router.post("/simulations/{simulation_id}/reset")
async def reset_simulation(simulation_id: str) -> dict:
    """
    重置仿真

    Args:
        simulation_id: 仿真 ID

    Returns:
        重置结果响应
    """
    simulation = _simulations.get(simulation_id)

    if not simulation:
        return create_error_response(
            ErrorCode.SIMULATION_NOT_FOUND,
            f"仿真实例 {simulation_id} 不存在"
        )

    # 重置状态
    simulation["status"] = SimulationStatus.CREATED
    simulation["current_time"] = 0.0
    simulation["bodies"] = {}

    # TODO: 重置物理引擎

    return create_success_response({
        "simulation_id": simulation_id,
        "status": SimulationStatus.CREATED,
        "current_time": 0.0
    })


@router.put("/simulations/{simulation_id}/params")
async def update_simulation_params(simulation_id: str, request: dict) -> dict:
    """
    更新仿真参数

    Args:
        simulation_id: 仿真 ID
        request: 参数更新请求
            - params: 参数字典

    Returns:
        更新结果响应
    """
    simulation = _simulations.get(simulation_id)

    if not simulation:
        return create_error_response(
            ErrorCode.SIMULATION_NOT_FOUND,
            f"仿真实例 {simulation_id} 不存在"
        )

    params = request.get("params", {})

    # 更新配置
    simulation["config"].update(params)

    # TODO: 通知物理引擎参数更新

    return create_success_response({
        "simulation_id": simulation_id,
        "config": simulation["config"],
        "updated_at": time.time()
    })


@router.get("/simulations/{simulation_id}/data")
async def export_simulation_data(
    simulation_id: str,
    format: str = "json",
    start_time: Optional[float] = None,
    end_time: Optional[float] = None
) -> dict:
    """
    导出仿真数据

    Args:
        simulation_id: 仿真 ID
        format: 导出格式 (csv, json, pdf) - 默认 json
        start_time: 起始时间（秒）
        end_time: 结束时间（秒）

    Returns:
        导出的仿真数据
    """
    simulation = _simulations.get(simulation_id)

    if not simulation:
        return create_error_response(
            ErrorCode.SIMULATION_NOT_FOUND,
            f"仿真实例 {simulation_id} 不存在"
        )

    # TODO: 从数据库/缓存获取历史数据
    # 这里返回示例数据

    data = {
        "simulation_id": simulation_id,
        "scene_id": simulation["scene_id"],
        "time_range": [start_time or 0, end_time or simulation["current_time"]],
        "data": {
            "time": [0.0, 0.5, 1.0],
            "bodies": {
                "body_0": {
                    "position": [[0, 0, 0], [0.5, 0, 0], [1.0, 0, 0]],
                    "velocity": [[1, 0, 0], [1, 0, 0], [1, 0, 0]]
                }
            }
        }
    }

    return create_success_response(data)
