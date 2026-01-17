"""
Pydantic 模型定义

从 negotiate 目录导入协议定义，确保前后端类型一致。
"""

import sys
from pathlib import Path

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

from negotiate.schemas import (
    # 枚举
    MessageType,
    SimulationStatus,
    SceneCategory,
    ExportFormat,
    ErrorCode,
    # WebSocket 消息
    WebSocketMessage,
    CmdStartPayload,
    CmdPausePayload,
    CmdResetPayload,
    CmdUpdateParamPayload,
    PingPayload,
    BodyState,
    StateUpdatePayload,
    SceneLoadedPayload,
    PongPayload,
    ErrorPayload,
    InfoPayload,
    # RESTful API
    SuccessResponse,
    ErrorResponse,
    ErrorDetail,
    # 场景管理
    SceneSummary,
    ParameterDef,
    ScenePreset,
    SceneDetail,
    # 仿真控制
    CreateSimulationRequest,
    CreateSimulationResponse,
    SimulationStatusResponse,
    StartSimulationRequest,
    StartSimulationResponse,
    PauseSimulationResponse,
    ResetSimulationResponse,
    UpdateParamsRequest,
    UpdateParamsResponse,
    # 数据导出
    SimulationDataResponse,
    DataExportQuery,
    DataExportResponse,
    # 向后兼容
    SceneCreateRequest,
    SceneResponse,
    ScenesListResponse,
    SimulationCreateRequest,
    SimulationResponse,
    SimulationControlResponse,
    # 场景配置
    MechanicsSceneConfig,
    ElectromagneticSceneConfig,
    CollisionSceneConfig,
    CollisionBodyConfig,
    SpringSceneConfig,
    # 工具函数
    create_success_response,
    create_error_response,
    create_websocket_message,
    create_server_message,
    create_state_message,
    create_error_message,
    create_info_message,
    create_scene_loaded_message,)

# 为了向后兼容，添加别名
SceneType = SceneCategory
SceneParams = MechanicsSceneConfig  # 别名
ObjectState = BodyState  # 别名
ServerMessage = WebSocketMessage  # 别名

__all__ = [
    # 枚举
    "MessageType",
    "SceneType",
    "SceneCategory",
    "SceneParams",
    "SimulationStatus",
    "ErrorCode",
    # WebSocket 消息
    "WebSocketMessage",
    "ServerMessage",  # 别名
    "CmdStartPayload",
    "CmdPausePayload",
    "CmdResetPayload",
    "CmdUpdateParamPayload",
    "PingPayload",
    "BodyState",
    "ObjectState",  # 别名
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
