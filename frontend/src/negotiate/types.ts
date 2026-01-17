/**
 * Physis 3 前后端通信协议 - TypeScript 类型定义
 *
 * @version v1.0.0
 * @last-update 2026-01-06
 * @status P0 - 高优先级
 */

// ============================================================================
// 消息类型枚举
// ============================================================================

/**
 * WebSocket 消息类型
 */
export enum MessageType {
  // 客户端 → 服务端（命令类）
  CMD_START = "CMD_START",
  CMD_PAUSE = "CMD_PAUSE",
  CMD_RESET = "CMD_RESET",
  CMD_UPDATE_PARAM = "CMD_UPDATE_PARAM",
  CMD_ADD_OBJECT = "CMD_ADD_OBJECT",  // 添加物体到仿真
  CMD_REMOVE_OBJECT = "CMD_REMOVE_OBJECT",  // 删除仿真中的物体
  CMD_CLEAR_OBJECTS = "CMD_CLEAR_OBJECTS",  // 清除仿真中的所有物体
  CMD_SUBSCRIBE = "CMD_SUBSCRIBE",  // 订阅仿真状态更新
  PING = "PING",

  // 服务端 → 客户端（状态类）
  STATE_UPDATE = "STATE_UPDATE",
  SCENE_LOADED = "SCENE_LOADED",
  PONG = "PONG",
  ERROR = "ERROR",
  INFO = "INFO",
}

/**
 * 仿真状态
 */
export enum SimulationStatus {
  CREATED = "created",
  RUNNING = "running",
  PAUSED = "paused",
  COMPLETED = "completed",
  ERROR = "error",
}

/**
 * 场景类别
 */
export enum SceneCategory {
  MECHANICS = "mechanics",
  ELECTROMAGNETICS = "electromagnetics",
  MOMENTUM = "momentum",
  WAVES = "waves",
  OPTICS = "optics",
}

/**
 * 数据导出格式
 */
export enum ExportFormat {
  CSV = "csv",
  JSON = "json",
  PDF = "pdf",
}

// ============================================================================
// WebSocket 消息类型
// ============================================================================

/**
 * WebSocket 消息基础格式
 */
export interface WebSocketMessage {
  type: MessageType;
  timestamp: number;
  payload?: any;
  error?: string;
}

// ----------------------------------------------------------------------------
// 客户端 → 服务端（命令类）
// ----------------------------------------------------------------------------

/**
 * CMD_START - 启动仿真
 */
export interface CmdStartPayload {
  simulation_id: string;
  scene_id: string;
  config?: SceneConfig;
}

export interface CmdStartMessage extends WebSocketMessage {
  type: MessageType.CMD_START;
  payload: CmdStartPayload;
}

/**
 * CMD_PAUSE - 暂停仿真
 */
export interface CmdPausePayload {
  simulation_id: string;
}

export interface CmdPauseMessage extends WebSocketMessage {
  type: MessageType.CMD_PAUSE;
  payload: CmdPausePayload;
}

/**
 * CMD_RESET - 重置仿真
 */
export interface CmdResetPayload {
  simulation_id: string;
}

export interface CmdResetMessage extends WebSocketMessage {
  type: MessageType.CMD_RESET;
  payload: CmdResetPayload;
}

/**
 * CMD_UPDATE_PARAM - 更新参数
 */
export interface CmdUpdateParamPayload {
  simulation_id: string;
  params: Record<string, number | string | boolean>;
}

export interface CmdUpdateParamMessage extends WebSocketMessage {
  type: MessageType.CMD_UPDATE_PARAM;
  payload: CmdUpdateParamPayload;
}

/**
 * CMD_ADD_OBJECT - 添加物体到仿真
 */
export interface CmdAddObjectPayload {
  simulation_id: string;
  object_type: 'sphere' | 'box' | 'cylinder' | 'plane';
  mass: number;
  position: [number, number, number];
  velocity?: [number, number, number];
  rotation?: [number, number, number, number];
  radius?: number; // 球体/圆柱体半径
  size?: [number, number, number]; // 立方体尺寸
  height?: number; // 圆柱体高度
}

export interface CmdAddObjectMessage extends WebSocketMessage {
  type: MessageType.CMD_ADD_OBJECT;
  payload: CmdAddObjectPayload;
}

/**
 * CMD_REMOVE_OBJECT - 删除仿真中的物体
 */
export interface CmdRemoveObjectPayload {
  simulation_id: string;
  object_id: string;
}

export interface CmdRemoveObjectMessage extends WebSocketMessage {
  type: MessageType.CMD_REMOVE_OBJECT;
  payload: CmdRemoveObjectPayload;
}

/**
 * CMD_CLEAR_OBJECTS - 清除仿真中的所有物体
 */
export interface CmdClearObjectsPayload {
  simulation_id: string;
}

export interface CmdClearObjectsMessage extends WebSocketMessage {
  type: MessageType.CMD_CLEAR_OBJECTS;
  payload: CmdClearObjectsPayload;
}

/**
 * PING - 心跳
 */
export interface PingPayload {
  client_time: number;
}

export interface PingMessage extends WebSocketMessage {
  type: MessageType.PING;
  payload: PingPayload;
}

// ----------------------------------------------------------------------------
// 服务端 → 客户端（状态类）
// ----------------------------------------------------------------------------

/**
 * STATE_UPDATE - 状态更新
 */
export interface BodyState {
  position: [number, number, number]; // [x, y, z]
  velocity: [number, number, number]; // [vx, vy, vz]
  rotation?: [number, number, number, number]; // [qx, qy, qz, qw]
}

export interface StateUpdatePayload {
  simulation_id: string;
  time: number; // 仿真时间（秒）
  bodies: Record<string, BodyState>;
  metadata?: {
    fps?: number;
    physics_time?: number; // 物理计算耗时（毫秒）
  };
}

export interface StateUpdateMessage extends WebSocketMessage {
  type: MessageType.STATE_UPDATE;
  payload: StateUpdatePayload;
}

/**
 * SCENE_LOADED - 场景加载完成
 */
export interface SceneLoadedPayload {
  simulation_id: string;
  scene_id: string;
  scene_name: string;
  config: SceneConfig;
}

export interface SceneLoadedMessage extends WebSocketMessage {
  type: MessageType.SCENE_LOADED;
  payload: SceneLoadedPayload;
}

/**
 * PONG - 心跳响应
 */
export interface PongPayload {
  server_time: number;
  client_time: number;
  latency?: number; // 往返延迟（毫秒）
}

export interface PongMessage extends WebSocketMessage {
  type: MessageType.PONG;
  payload: PongPayload;
}

/**
 * ERROR - 错误通知
 */
export interface ErrorPayload {
  code: string;
  message: string;
  details?: any;
}

export interface ErrorMessage extends WebSocketMessage {
  type: MessageType.ERROR;
  error: string;
  payload: ErrorPayload;
}

/**
 * INFO - 信息通知
 */
export interface InfoPayload {
  message: string;
  level?: "info" | "warning" | "success";
}

export interface InfoMessage extends WebSocketMessage {
  type: MessageType.INFO;
  payload: InfoPayload;
}

// ----------------------------------------------------------------------------
// 联合类型
// ----------------------------------------------------------------------------

/**
 * 客户端发送的消息类型
 */
export type ClientMessage =
  | CmdStartMessage
  | CmdPauseMessage
  | CmdResetMessage
  | CmdUpdateParamMessage
  | CmdAddObjectMessage
  | CmdRemoveObjectMessage
  | CmdClearObjectsMessage
  | PingMessage;

/**
 * 服务端发送的消息类型
 */
export type ServerMessage =
  | StateUpdateMessage
  | SceneLoadedMessage
  | PongMessage
  | ErrorMessage
  | InfoMessage;

// ============================================================================
// RESTful API 类型
// ============================================================================

/**
 * 通用成功响应
 */
export interface SuccessResponse<T> {
  success: true;
  data: T;
}

/**
 * 通用错误响应
 */
export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

/**
 * API 响应（联合类型）
 */
export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse;

// ----------------------------------------------------------------------------
// 场景管理
// ----------------------------------------------------------------------------

/**
 * 场景摘要
 */
export interface SceneSummary {
  id: string;
  name: string;
  category: SceneCategory;
  description: string;
  thumbnail?: string;
}

/**
 * 参数定义
 */
export interface ParameterDef {
  name: string;
  type: "number" | "vector" | "boolean";
  default: any;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  description: string;
}

/**
 * 场景预设
 */
export interface ScenePreset {
  id: string;
  name: string;
  description: string;
  config: SceneConfig;
}

/**
 * 场景详情
 */
export interface SceneDetail extends SceneSummary {
  parameters: ParameterDef[];
  presets: ScenePreset[];
}

/**
 * 场景列表响应
 */
export type ScenesListResponse = SuccessResponse<{
  scenes: SceneSummary[];
}>;

/**
 * 场景详情响应
 */
export type SceneDetailResponse = SuccessResponse<{
  scene: SceneDetail;
}>;

/**
 * 场景预设列表响应
 */
export type ScenePresetsResponse = SuccessResponse<{
  presets: ScenePreset[];
}>;

// ----------------------------------------------------------------------------
// 仿真控制
// ----------------------------------------------------------------------------

/**
 * 创建仿真请求
 */
export interface CreateSimulationRequest {
  scene_id: string;
  config?: SceneConfig;
}

/**
 * 创建仿真响应
 */
export type CreateSimulationResponse = SuccessResponse<{
  simulation_id: string;
  scene_id: string;
  status: SimulationStatus;
}>;

/**
 * 仿真状态响应
 */
export type SimulationStatusResponse = SuccessResponse<{
  simulation_id: string;
  scene_id: string;
  status: SimulationStatus;
  current_time: number;
  config: SceneConfig;
  created_at: string; // ISO 8601
}>;

/**
 * 启动仿真请求
 */
export interface StartSimulationRequest {
  time_step?: number; // 时间步长（秒），默认 0.01
  max_duration?: number; // 最大持续时间（秒），默认 10
}

/**
 * 启动仿真响应
 */
export type StartSimulationResponse = SuccessResponse<{
  simulation_id: string;
  status: SimulationStatus.RUNNING;
}>;

/**
 * 暂停仿真响应
 */
export type PauseSimulationResponse = SuccessResponse<{
  simulation_id: string;
  status: SimulationStatus.PAUSED;
}>;

/**
 * 重置仿真响应
 */
export type ResetSimulationResponse = SuccessResponse<{
  simulation_id: string;
  status: SimulationStatus.CREATED;
  current_time: 0;
}>;

/**
 * 更新参数请求
 */
export interface UpdateParamsRequest {
  params: Record<string, any>;
}

/**
 * 更新参数响应
 */
export type UpdateParamsResponse = SuccessResponse<{
  simulation_id: string;
  config: SceneConfig;
  updated_at: string;
}>;

// ----------------------------------------------------------------------------
// 数据导出
// ----------------------------------------------------------------------------

/**
 * 仿真数据响应（JSON 格式）
 */
export type SimulationDataResponse = SuccessResponse<{
  simulation_id: string;
  scene_id: string;
  time_range: [number, number];
  data: {
    time: number[];
    bodies: Record<
      string,
      {
        position: Array<[number, number, number]>;
        velocity: Array<[number, number, number]>;
      }
    >;
  };
}>;

// ============================================================================
// 场景配置类型
// ============================================================================

/**
 * 场景配置（通用类型）
 */
export type SceneConfig = Record<string, any>;

/**
 * 力学场景配置
 */
export interface MechanicsSceneConfig {
  mass?: number;
  position?: [number, number, number];
  velocity?: [number, number, number];
  acceleration?: [number, number, number];
  gravity?: [number, number, number];
  radius?: number;
}

/**
 * 电磁场场景配置
 */
export interface ElectromagneticSceneConfig {
  charge?: number;
  mass?: number;
  E_field?: [number, number, number]; // 电场 (N/C)
  B_field?: [number, number, number]; // 磁场 (T)
  position?: [number, number, number];
  velocity?: [number, number, number];
}

/**
 * 碰撞场景配置
 */
export interface CollisionSceneConfig {
  bodies: Array<{
    mass: number;
    position: [number, number, number];
    velocity: [number, number, number];
    radius?: number;
  }>;
  restitution?: number; // 恢复系数 (0-1)
}

/**
 * 弹簧场景配置
 */
export interface SpringSceneConfig {
  mass?: number;
  spring_constant?: number; // k (N/m)
  damping_coefficient?: number; // c (N·s/m)
  rest_length?: number;
  amplitude?: number;
}

// ============================================================================
// 错误代码
// ============================================================================

/**
 * API 错误代码
 */
export enum ErrorCode {
  INVALID_REQUEST = "INVALID_REQUEST",
  INVALID_SCENE_CONFIG = "INVALID_SCENE_CONFIG",
  SCENE_NOT_FOUND = "SCENE_NOT_FOUND",
  SIMULATION_NOT_FOUND = "SIMULATION_NOT_FOUND",
  SIMULATION_ALREADY_RUNNING = "SIMULATION_ALREADY_RUNNING",
  INTERNAL_ERROR = "INTERNAL_ERROR",
}

// ============================================================================
// 工具类型
// ============================================================================

/**
 * 提取响应数据类型
 */
export type ApiResponseData<T> = T extends SuccessResponse<infer D> ? D : never;

/**
 * WebSocket 消息构造器
 */
export class MessageBuilder {
  static start(payload: CmdStartPayload): CmdStartMessage {
    return {
      type: MessageType.CMD_START,
      timestamp: Date.now(),
      payload,
    };
  }

  static pause(payload: CmdPausePayload): CmdPauseMessage {
    return {
      type: MessageType.CMD_PAUSE,
      timestamp: Date.now(),
      payload,
    };
  }

  static reset(payload: CmdResetPayload): CmdResetMessage {
    return {
      type: MessageType.CMD_RESET,
      timestamp: Date.now(),
      payload,
    };
  }

  static updateParam(payload: CmdUpdateParamPayload): CmdUpdateParamMessage {
    return {
      type: MessageType.CMD_UPDATE_PARAM,
      timestamp: Date.now(),
      payload,
    };
  }

  static addObject(payload: CmdAddObjectPayload): CmdAddObjectMessage {
    return {
      type: MessageType.CMD_ADD_OBJECT,
      timestamp: Date.now(),
      payload,
    };
  }

  static removeObject(payload: CmdRemoveObjectPayload): CmdRemoveObjectMessage {
    return {
      type: MessageType.CMD_REMOVE_OBJECT,
      timestamp: Date.now(),
      payload,
    };
  }

  static clearObjects(payload: CmdClearObjectsPayload): CmdClearObjectsMessage {
    return {
      type: MessageType.CMD_CLEAR_OBJECTS,
      timestamp: Date.now(),
      payload,
    };
  }

  static ping(payload: PingPayload): PingMessage {
    return {
      type: MessageType.PING,
      timestamp: Date.now(),
      payload,
    };
  }
}

// ============================================================================
// 导出所有类型
// ============================================================================

export default {
  MessageType,
  SimulationStatus,
  SceneCategory,
  ExportFormat,
  ErrorCode,
  MessageBuilder,
};
