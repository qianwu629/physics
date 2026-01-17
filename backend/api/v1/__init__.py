"""API v1 模块"""

import time
from typing import Any, Dict, List, Optional
from pydantic import BaseModel

# ============================================================================
# 消息类型
# ============================================================================

class WebSocketMessage(BaseModel):
    type: str
    timestamp: int
    payload: Optional[Dict[str, Any]] = None

class BodyState(BaseModel):
    position: List[float]
    velocity: Optional[List[float]] = None
    rotation: Optional[List[float]] = None

# ============================================================================
# 消息创建函数
# ============================================================================

def create_websocket_message(
    message_type: str,
    payload: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """创建 WebSocket 消息"""
    return {
        "type": message_type,
        "timestamp": int(time.time() * 1000),
        "payload": payload or {},
    }

def create_error_message(
    code: str,
    message: str,
) -> Dict[str, Any]:
    """创建错误消息"""
    return create_websocket_message(
        "ERROR",
        {"code": code, "message": message}
    )

def create_info_message(message: str) -> Dict[str, Any]:
    """创建信息消息"""
    return create_websocket_message(
        "INFO",
        {"message": message}
    )

def create_state_message(
    simulation_id: str,
    tick: int,
    time: float,
    bodies: Dict[str, Any],
) -> Dict[str, Any]:
    """创建状态更新消息"""
    return create_websocket_message(
        "STATE_UPDATE",
        {
            "simulation_id": simulation_id,
            "tick": tick,
            "time": time,
            "bodies": bodies,
        }
    )


def create_scene_loaded_message(
    simulation_id: str,
    scene_id: str,
) -> Dict[str, Any]:
    """创建场景加载完成消息"""
    return create_websocket_message(
        "SCENE_LOADED",
        {
            "simulation_id": simulation_id,
            "scene_id": scene_id,
        }
    )
def create_error_response(code: str, message: str) -> Dict[str, Any]:
    """创建错误响应（用于 REST API）"""
    return {"error": True, "code": code, "message": message}

# 导出
__all__ = [
    "WebSocketMessage",
    "MessageType",
    "ErrorPayload",
    "StateUpdatePayload",
    "BodyState",
    "create_error_response",
    "create_websocket_message",
    "create_error_message",
    "create_info_message",
    "create_state_message",
    "create_scene_loaded_message",
]
