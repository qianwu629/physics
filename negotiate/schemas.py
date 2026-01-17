"""
Physis 3 前后端通信协议 - Pydantic 模型定义

@version v1.0.0
@last-update 2026-01-06
@status P0 - 高优先级
"""

from typing import List, Tuple, Dict, Any, Optional, Literal, Union
from pydantic import BaseModel, Field, field_validator
from enum import Enum


# ============================================================================
# 枚举类型
# ============================================================================

class MessageType(str, Enum):
    """WebSocket 消息类型"""

    # 客户端 → 服务端（命令类）
    CMD_START = "CMD_START"
    CMD_PAUSE = "CMD_PAUSE"
    CMD_RESET = "CMD_RESET"
    CMD_UPDATE_PARAM = "CMD_UPDATE_PARAM"
    PING = "PING"

    # 服务端 → 客户端（状态类）
    STATE_UPDATE = "STATE_UPDATE"
    SCENE_LOADED = "SCENE_LOADED"
    PONG = "PONG"
    ERROR = "ERROR"
    INFO = "INFO"


class SimulationStatus(str, Enum):
    """仿真状态"""
    CREATED = "created"
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"
    ERROR = "error"


class SceneCategory(str, Enum):
    """场景类别"""
    MECHANICS = "mechanics"
    ELECTROMAGNETICS = "electromagnetics"
    MOMENTUM = "momentum"
    WAVES = "waves"
    OPTICS = "optics"


class ExportFormat(str, Enum):
    """数据导出格式"""
    CSV = "csv"
    JSON = "json"
    PDF = "pdf"


class ErrorCode(str, Enum):
    """API 错误代码"""
    INVALID_REQUEST = "INVALID_REQUEST"
    INVALID_SCENE_CONFIG = "INVALID_SCENE_CONFIG"
    SCENE_NOT_FOUND = "SCENE_NOT_FOUND"
    SIMULATION_NOT_FOUND = "SIMULATION_NOT_FOUND"
    SIMULATION_ALREADY_RUNNING = "SIMULATION_ALREADY_RUNNING"
    INTERNAL_ERROR = "INTERNAL_ERROR"


# ============================================================================
# WebSocket 消息类型
# ============================================================================

class WebSocketMessage(BaseModel):
    """WebSocket 消息基础格式"""
    type: MessageType
    timestamp: int = Field(default_factory=lambda: int(__import__("time").time() * 1000))


# ----------------------------------------------------------------------------
# 客户端 → 服务端（命令类）
# ----------------------------------------------------------------------------

class CmdStartPayload(BaseModel):
    """CMD_START - 启动仿真"""
    simulation_id: str
    scene_id: str
    config: Optional[Dict[str, Any]] = None


class CmdPausePayload(BaseModel):
    """CMD_PAUSE - 暂停仿真"""
    simulation_id: str


class CmdResetPayload(BaseModel):
    """CMD_RESET - 重置仿真"""
    simulation_id: str


class CmdUpdateParamPayload(BaseModel):
    """CMD_UPDATE_PARAM - 更新参数"""
    simulation_id: str
    params: Dict[str, Any]


class PingPayload(BaseModel):
    """PING - 心跳"""
    client_time: int


# ----------------------------------------------------------------------------
# 服务端 → 客户端（状态类）
# ----------------------------------------------------------------------------

class BodyState(BaseModel):
    """物体状态"""
    position: Tuple[float, float, float]  # [x, y, z]
    velocity: Tuple[float, float, float]  # [vx, vy, vz]
    rotation: Optional[Tuple[float, float, float, float]] = None  # [qx, qy, qz, qw]


class StateUpdatePayload(BaseModel):
    """STATE_UPDATE - 状态更新"""
    simulation_id: str
    time: float  # 仿真时间（秒）
    bodies: Dict[str, BodyState]
    metadata: Optional[Dict[str, Any]] = None


class SceneLoadedPayload(BaseModel):
    """SCENE_LOADED - 场景加载完成"""
    simulation_id: str
    scene_id: str
    scene_name: str
    config: Dict[str, Any]


class PongPayload(BaseModel):
    """PONG - 心跳响应"""
    server_time: int
    client_time: int
    latency: Optional[int] = None  # 往返延迟（毫秒）


class ErrorPayload(BaseModel):
    """ERROR - 错误通知"""
    code: str
    message: str
    details: Optional[Any] = None


class InfoPayload(BaseModel):
    """INFO - 信息通知"""
    message: str
    level: Literal["info", "warning", "success"] = "info"


# ============================================================================
# RESTful API 类型
# ============================================================================

class SuccessResponse(BaseModel):
    """通用成功响应"""
    success: Literal[True] = True
    data: Any


class ErrorDetail(BaseModel):
    """错误详情"""
    code: str
    message: str
    details: Optional[Any] = None


class ErrorResponse(BaseModel):
    """通用错误响应"""
    success: Literal[False] = False
    error: ErrorDetail


# ============================================================================
# 场景管理
# ============================================================================

class SceneSummary(BaseModel):
    """场景摘要"""
    id: str
    name: str
    category: SceneCategory
    description: str
    thumbnail: Optional[str] = None


class ParameterDef(BaseModel):
    """参数定义"""
    name: str
    type: Literal["number", "vector", "boolean"]
    default: Any
    min: Optional[float] = None
    max: Optional[float] = None
    step: Optional[float] = None
    unit: Optional[str] = None
    description: str


class ScenePreset(BaseModel):
    """场景预设"""
    id: str
    name: str
    description: str
    config: Dict[str, Any]


class SceneDetail(SceneSummary):
    """场景详情"""
    parameters: List[ParameterDef]
    presets: List[ScenePreset]


# ----------------------------------------------------------------------------
# 仿真控制
# ----------------------------------------------------------------------------

class CreateSimulationRequest(BaseModel):
    """创建仿真请求"""
    scene_id: str
    config: Optional[Dict[str, Any]] = None


class CreateSimulationResponse(BaseModel):
    """创建仿真响应"""
    simulation_id: str
    scene_id: str
    status: SimulationStatus


class SimulationStatusResponse(BaseModel):
    """仿真状态响应"""
    simulation_id: str
    scene_id: str
    status: SimulationStatus
    current_time: float
    config: Dict[str, Any]
    created_at: str  # ISO 8601


class StartSimulationRequest(BaseModel):
    """启动仿真请求"""
    time_step: Optional[float] = 0.01  # 时间步长（秒）
    max_duration: Optional[float] = 10  # 最大持续时间（秒）


class StartSimulationResponse(BaseModel):
    """启动仿真响应"""
    simulation_id: str
    status: Literal[SimulationStatus.RUNNING]


class PauseSimulationResponse(BaseModel):
    """暂停仿真响应"""
    simulation_id: str
    status: Literal[SimulationStatus.PAUSED]


class ResetSimulationResponse(BaseModel):
    """重置仿真响应"""
    simulation_id: str
    status: Literal[SimulationStatus.CREATED]
    current_time: Literal[0] = 0


class UpdateParamsRequest(BaseModel):
    """更新参数请求"""
    params: Dict[str, Any]


class UpdateParamsResponse(BaseModel):
    """更新参数响应"""
    simulation_id: str
    config: Dict[str, Any]
    updated_at: str  # ISO 8601


# ----------------------------------------------------------------------------
# 数据导出
# ----------------------------------------------------------------------------

class SimulationDataResponse(BaseModel):
    """仿真数据响应（JSON 格式）"""
    simulation_id: str
    scene_id: str
    time_range: Tuple[float, float]
    data: Dict[str, Any]


class DataExportQuery(BaseModel):
    """数据导出查询参数"""
    start: Optional[int] = None  # 起始 tick
    end: Optional[int] = None  # 结束 tick
    format: ExportFormat = ExportFormat.JSON  # 导出格式


class DataExportResponse(BaseModel):
    """数据导出响应"""
    simulation_id: str
    format: ExportFormat
    data: list[Dict[str, Any]]  # 导出的数据列表
    timestamp: str  # ISO 8601


# ============================================================================
# 向后兼容类型（用于兼容旧的后端 API）
# ============================================================================

class SceneCreateRequest(BaseModel):
    """创建场景请求（向后兼容）"""
    name: str
    category: SceneCategory
    description: Optional[str] = None
    parameters: Optional[List[ParameterDef]] = None
    presets: Optional[List[ScenePreset]] = None


class SceneResponse(BaseModel):
    """场景响应（向后兼容）"""
    id: str
    name: str
    category: SceneCategory
    description: str
    parameters: List[ParameterDef]
    presets: List[ScenePreset]


class ScenesListResponse(BaseModel):
    """场景列表响应（向后兼容）"""
    scenes: List[SceneSummary]


class SimulationCreateRequest(BaseModel):
    """创建仿真请求（向后兼容，同 CreateSimulationRequest）"""
    scene_id: str
    config: Optional[Dict[str, Any]] = None


class SimulationResponse(BaseModel):
    """仿真响应（向后兼容）"""
    simulation_id: str
    scene_id: str
    status: SimulationStatus
    current_time: float
    config: Dict[str, Any]
    created_at: Optional[str] = None


class SimulationControlResponse(BaseModel):
    """仿真控制响应（向后兼容）"""
    simulation_id: str
    status: SimulationStatus
    message: Optional[str] = None


# ============================================================================
# 场景配置类型
# ============================================================================

class MechanicsSceneConfig(BaseModel):
    """力学场景配置"""
    mass: Optional[float] = None
    position: Optional[Tuple[float, float, float]] = None
    velocity: Optional[Tuple[float, float, float]] = None
    acceleration: Optional[Tuple[float, float, float]] = None
    gravity: Optional[Tuple[float, float, float]] = None
    radius: Optional[float] = None


class ElectromagneticSceneConfig(BaseModel):
    """电磁场场景配置"""
    charge: Optional[float] = None
    mass: Optional[float] = None
    E_field: Optional[Tuple[float, float, float]] = None  # 电场 (N/C)
    B_field: Optional[Tuple[float, float, float]] = None  # 磁场 (T)
    position: Optional[Tuple[float, float, float]] = None
    velocity: Optional[Tuple[float, float, float]] = None


class CollisionBodyConfig(BaseModel):
    """碰撞物体配置"""
    mass: float = Field(gt=0)
    position: Tuple[float, float, float]
    velocity: Tuple[float, float, float]
    radius: Optional[float] = None


class CollisionSceneConfig(BaseModel):
    """碰撞场景配置"""
    bodies: List[CollisionBodyConfig]
    restitution: Optional[float] = Field(default=1.0, ge=0, le=1)  # 恢复系数 (0-1)


class SpringSceneConfig(BaseModel):
    """弹簧场景配置"""
    mass: Optional[float] = None
    spring_constant: Optional[float] = Field(None, gt=0)  # k (N/m)
    damping_coefficient: Optional[float] = Field(ge=0)  # c (N·s/m)
    rest_length: Optional[float] = None
    amplitude: Optional[float] = None


# ============================================================================
# 工具函数
# ============================================================================

def create_success_response(data: Any) -> Dict[str, Any]:
    """创建成功响应"""
    return {
        "success": True,
        "data": data
    }


def create_error_response(code: str, message: str, details: Any = None) -> Dict[str, Any]:
    """创建错误响应"""
    return {
        "success": False,
        "error": {
            "code": code,
            "message": message,
            "details": details
        }
    }


def create_websocket_message(
    message_type: MessageType,
    payload: Optional[Any] = None,
    error: Optional[str] = None
) -> Dict[str, Any]:
    """创建 WebSocket 消息"""
    import time
    message = {
        "type": message_type.value,
        "timestamp": int(time.time() * 1000)
    }
    if payload is not None:
        message["payload"] = payload
    if error is not None:
        message["error"] = error
    return message


def create_server_message(message_type: MessageType, payload: Optional[Any] = None) -> Dict[str, Any]:
    """创建服务端消息（别名）"""
    return create_websocket_message(message_type, payload)


def create_state_message(
    simulation_id: str,
    time: float,
    bodies: Optional[Dict[str, BodyState]] = None,
    tick: Optional[int] = None,
    objects: Optional[List[Any]] = None
) -> Dict[str, Any]:
    """
    创建状态更新消息（支持多种格式，向后兼容）

    Args:
        simulation_id: 仿真 ID
        time: 仿真时间
        bodies: 物体状态字典（标准格式）
        tick: 时间步计数（可选，向后兼容）
        objects: 物体列表（可选，向后兼容）
    """
    # 向后兼容：如果有 objects 参数，转换为 bodies 格式
    if objects is not None and bodies is None:
        bodies = {}
        for obj in objects:
            if isinstance(obj, dict):
                obj_id = obj.get("id", f"obj_{len(bodies)}")
                bodies[obj_id] = BodyState(
                    position=tuple(obj.get("position", [0, 0, 0])),
                    velocity=tuple(obj.get("velocity", [0, 0, 0])),
                    rotation=tuple(obj.get("rotation", [0, 0, 0, 1])) if obj.get("rotation") else None
                )
            elif hasattr(obj, 'id'):
                # ObjectState 类型
                bodies[obj.id] = BodyState(
                    position=tuple(obj.position),
                    velocity=tuple(obj.velocity),
                    rotation=tuple(obj.rotation) if hasattr(obj, 'rotation') else None
                )

    payload = StateUpdatePayload(
        simulation_id=simulation_id,
        time=time,
        bodies=bodies or {}
    ).model_dump()

    # 添加 tick（可选）
    if tick is not None:
        payload["tick"] = tick

    return create_websocket_message(MessageType.STATE_UPDATE, payload)


def create_error_message(code: str, message: str, details: Any = None) -> Dict[str, Any]:
    """创建错误消息"""
    return create_websocket_message(
        MessageType.ERROR,
        ErrorPayload(code=code, message=message, details=details).model_dump()
    )


def create_info_message(message: str, level: Literal["info", "warning", "success"] = "info") -> Dict[str, Any]:
    """创建信息消息"""
    return create_websocket_message(
        MessageType.INFO,
        InfoPayload(message=message, level=level).model_dump()
    )




def create_scene_loaded_message(
    simulation_id: str,
    scene_id: str,
    scene_name: str = "",
    config: Dict[str, Any] = None,
) -> Dict[str, Any]:
    """创建场景加载完成消息"""
    if config is None:
        config = {}
    return create_websocket_message(
        MessageType.SCENE_LOADED,
        SceneLoadedPayload(
            simulation_id=simulation_id,
            scene_id=scene_id,
            scene_name=scene_name,
            config=config,
        ).model_dump()
    )

# ============================================================================
# 向后兼容别名（用于 backend）
# ============================================================================

# SceneParams = MechanicsSceneConfig（向后兼容）
SceneParams = MechanicsSceneConfig

# ObjectState（向后兼容 - 使用简化的状态格式）
class ObjectState(BaseModel):
    """物体状态（简化格式，向后兼容）"""
    id: str
    position: Tuple[float, float, float]
    rotation: Tuple[float, float, float, float]  # Quaternion
    velocity: Tuple[float, float, float]

# ServerMessage 别名（向后兼容）
ServerMessage = WebSocketMessage


# ============================================================================
# 导出
# ============================================================================

__all__ = [
    # 枚举
    "MessageType",
    "SimulationStatus",
    "SceneCategory",
    "ExportFormat",
    "ErrorCode",
    # WebSocket 消息
    "WebSocketMessage",
    "CmdStartPayload",
    "CmdPausePayload",
    "CmdResetPayload",
    "CmdUpdateParamPayload",
    "PingPayload",
    "BodyState",
    "StateUpdatePayload",
    "SceneLoadedPayload",
    "PongPayload",
    "ErrorPayload",
    "InfoPayload",
    # RESTful API
    "SuccessResponse",
    "ErrorResponse",
    "ErrorDetail",
    # 场景管理
    "SceneSummary",
    "ParameterDef",
    "ScenePreset",
    "SceneDetail",
    # 仿真控制
    "CreateSimulationRequest",
    "CreateSimulationResponse",
    "SimulationStatusResponse",
    "StartSimulationRequest",
    "StartSimulationResponse",
    "PauseSimulationResponse",
    "ResetSimulationResponse",
    "UpdateParamsRequest",
    "UpdateParamsResponse",
    # 数据导出
    "SimulationDataResponse",
    "DataExportQuery",
    "DataExportResponse",
    # 向后兼容
    "SceneCreateRequest",
    "SceneResponse",
    "ScenesListResponse",
    "SimulationCreateRequest",
    "SimulationResponse",
    "SimulationControlResponse",
    # 场景配置
    "MechanicsSceneConfig",
    # 向后兼容别名
    "SceneParams",
    "ObjectState",
    "ServerMessage",
    "ElectromagneticSceneConfig",
    "CollisionSceneConfig",
    "CollisionBodyConfig",
    "SpringSceneConfig",
    # 工具函数
    "create_success_response",
    "create_error_response",
    "create_websocket_message",
    "create_server_message",
    "create_state_message",
    "create_error_message",
    "create_info_message",
    "create_scene_loaded_message",
]
