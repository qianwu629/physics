# Physis 3 前后端通信协议

> **版本**: v1.0.0
> **最后更新**: 2026-01-06
> **状态**: P0 - 高优先级

---

## 📡 协议总览

Physis 3 使用两种通信方式：
1. **WebSocket** - 实时仿真状态推送
2. **RESTful API** - 场景管理、数据导出

---

## 🔌 WebSocket 协议

### 连接地址

```
ws://localhost:8000/api/v1/ws
```

### 消息格式

所有消息遵循统一格式：

```typescript
interface WebSocketMessage {
  type: MessageType;
  timestamp: number;        // Unix 时间戳（毫秒）
  payload?: any;            // 消息负载
  error?: string;           // 错误信息（仅 ERROR 类型）
}
```

---

### 📤 客户端 → 服务端（命令类）

#### CMD_START - 启动仿真

```typescript
interface CmdStartPayload {
  simulation_id: string;
  scene_id: string;
  config?: SceneConfig;     // 可选的自定义参数
}
```

**示例**:
```json
{
  "type": "CMD_START",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123",
    "scene_id": "uniform_motion_basic",
    "config": {
      "velocity": 5.0
    }
  }
}
```

---

#### CMD_PAUSE - 暂停仿真

```typescript
interface CmdPausePayload {
  simulation_id: string;
}
```

**示例**:
```json
{
  "type": "CMD_PAUSE",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123"
  }
}
```

---

#### CMD_RESET - 重置仿真

```typescript
interface CmdResetPayload {
  simulation_id: string;
}
```

**示例**:
```json
{
  "type": "CMD_RESET",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123"
  }
}
```

---

#### CMD_UPDATE_PARAM - 更新参数

```typescript
interface CmdUpdateParamPayload {
  simulation_id: string;
  params: Record<string, number | string | boolean>;
}
```

**示例**:
```json
{
  "type": "CMD_UPDATE_PARAM",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123",
    "params": {
      "mass": 2.5,
      "velocity": 10.0,
      "gravity": 9.81
    }
  }
}
```

---

#### PING - 心跳

```typescript
interface PingPayload {
  client_time: number;      // 客户端时间戳
}
```

**示例**:
```json
{
  "type": "PING",
  "timestamp": 1735300800123,
  "payload": {
    "client_time": 1735300800123
  }
}
```

---

### 📥 服务端 → 客户端（状态类）

#### STATE_UPDATE - 状态更新

```typescript
interface StateUpdatePayload {
  simulation_id: string;
  time: number;             // 仿真时间（秒）
  bodies: {
    [body_id: string]: {
      position: [number, number, number];  // [x, y, z]
      velocity: [number, number, number];  // [vx, vy, vz]
      rotation?: [number, number, number, number]; // [qx, qy, qz, qw]
    };
  };
  metadata?: {
    fps?: number;
    physics_time?: number;  // 物理计算耗时（毫秒）
  };
}
```

**示例**:
```json
{
  "type": "STATE_UPDATE",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123",
    "time": 1.5,
    "bodies": {
      "body_0": {
        "position": [1.5, 0, 0],
        "velocity": [1, 0, 0]
      }
    },
    "metadata": {
      "fps": 60,
      "physics_time": 0.5
    }
  }
}
```

---

#### SCENE_LOADED - 场景加载完成

```typescript
interface SceneLoadedPayload {
  simulation_id: string;
  scene_id: string;
  scene_name: string;
  config: SceneConfig;
}
```

**示例**:
```json
{
  "type": "SCENE_LOADED",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123",
    "scene_id": "uniform_motion_basic",
    "scene_name": "匀速直线运动 - 基础场景",
    "config": {
      "mass": 1.0,
      "velocity": [1, 0, 0]
    }
  }
}
```

---

#### PONG - 心跳响应

```typescript
interface PongPayload {
  server_time: number;      // 服务端时间戳
  client_time: number;      // 客户端原始时间戳
  latency?: number;         // 往返延迟（毫秒）
}
```

**示例**:
```json
{
  "type": "PONG",
  "timestamp": 1735300800125,
  "payload": {
    "server_time": 1735300800125,
    "client_time": 1735300800123,
    "latency": 2
  }
}
```

---

#### ERROR - 错误通知

```typescript
interface ErrorPayload {
  code: string;             // 错误代码
  message: string;          // 错误描述
  details?: any;            // 额外详情
}
```

**示例**:
```json
{
  "type": "ERROR",
  "timestamp": 1735300800123,
  "error": "Invalid scene configuration",
  "payload": {
    "code": "INVALID_SCENE_CONFIG",
    "message": "场景参数验证失败",
    "details": {
      "field": "mass",
      "value": -1
    }
  }
}
```

---

#### INFO - 信息通知

```typescript
interface InfoPayload {
  message: string;
  level?: "info" | "warning" | "success";
}
```

**示例**:
```json
{
  "type": "INFO",
  "timestamp": 1735300800123,
  "payload": {
    "message": "仿真已暂停",
    "level": "info"
  }
}
```

---

## 🌐 RESTful API 协议

### 基础 URL

```
http://localhost:8000/api/v1
```

### 通用响应格式

**成功响应**:
```typescript
interface SuccessResponse<T> {
  success: true;
  data: T;
}
```

**错误响应**:
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}
```

---

### 📚 场景管理 API

#### GET /api/v1/scenes - 获取场景列表

**请求**: 无需参数

**响应**:
```typescript
interface ScenesListResponse {
  scenes: SceneSummary[];
}

interface SceneSummary {
  id: string;
  name: string;
  category: string;        // "mechanics" | "electromagnetics" | etc.
  description: string;
  thumbnail?: string;
}
```

**示例**:
```json
{
  "success": true,
  "data": {
    "scenes": [
      {
        "id": "uniform_motion_basic",
        "name": "匀速直线运动 - 基础场景",
        "category": "mechanics",
        "description": "物体在无外力作用下做匀速直线运动"
      }
    ]
  }
}
```

---

#### GET /api/v1/scenes/{id} - 获取场景详情

**请求参数**:
- `id`: 场景 ID

**响应**:
```typescript
interface SceneDetailResponse {
  scene: SceneDetail;
}

interface SceneDetail extends SceneSummary {
  parameters: ParameterDef[];
  presets: ScenePreset[];
}

interface ParameterDef {
  name: string;
  type: "number" | "vector" | "boolean";
  default: any;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  description: string;
}

interface ScenePreset {
  id: string;
  name: string;
  description: string;
  config: SceneConfig;
}
```

**示例**:
```json
{
  "success": true,
  "data": {
    "scene": {
      "id": "uniform_motion_basic",
      "name": "匀速直线运动 - 基础场景",
      "category": "mechanics",
      "description": "物体在无外力作用下做匀速直线运动",
      "parameters": [
        {
          "name": "mass",
          "type": "number",
          "default": 1.0,
          "min": 0.1,
          "max": 100,
          "unit": "kg",
          "description": "物体质量"
        },
        {
          "name": "velocity",
          "type": "vector",
          "default": [1, 0, 0],
          "description": "初始速度向量 [vx, vy, vz] (m/s)"
        }
      ],
      "presets": [
        {
          "id": "preset_1",
          "name": "标准匀速运动",
          "description": "质量 1kg，初速度 1m/s",
          "config": {
            "mass": 1.0,
            "velocity": [1, 0, 0]
          }
        }
      ]
    }
  }
}
```

---

#### GET /api/v1/scenes/{id}/presets - 获取预设场景

**请求参数**:
- `id`: 场景 ID

**响应**:
```typescript
interface ScenePresetsResponse {
  presets: ScenePreset[];
}
```

---

### 🎮 仿真控制 API

#### POST /api/v1/simulations - 创建仿真实例

**请求**:
```typescript
interface CreateSimulationRequest {
  scene_id: string;
  config?: SceneConfig;
}
```

**响应**:
```typescript
interface CreateSimulationResponse {
  simulation_id: string;
  scene_id: string;
  status: "created" | "running" | "paused" | "error";
}
```

**示例**:
```json
{
  "success": true,
  "data": {
    "simulation_id": "sim_abc123",
    "scene_id": "uniform_motion_basic",
    "status": "created"
  }
}
```

---

#### GET /api/v1/simulations/{id} - 获取仿真状态

**请求参数**:
- `id`: 仿真 ID

**响应**:
```typescript
interface SimulationStatusResponse {
  simulation_id: string;
  scene_id: string;
  status: "created" | "running" | "paused" | "completed" | "error";
  current_time: number;
  config: SceneConfig;
  created_at: string;       // ISO 8601
}
```

---

#### POST /api/v1/simulations/{id}/start - 启动仿真

**请求参数**:
- `id`: 仿真 ID

**请求体**:
```typescript
interface StartSimulationRequest {
  time_step?: number;       // 时间步长（秒），默认 0.01
  max_duration?: number;    // 最大持续时间（秒），默认 10
}
```

**响应**:
```typescript
interface StartSimulationResponse {
  simulation_id: string;
  status: "running";
}
```

---

#### POST /api/v1/simulations/{id}/pause - 暂停仿真

**请求参数**:
- `id`: 仿真 ID

**响应**:
```typescript
interface PauseSimulationResponse {
  simulation_id: string;
  status: "paused";
}
```

---

#### POST /api/v1/simulations/{id}/reset - 重置仿真

**请求参数**:
- `id`: 仿真 ID

**响应**:
```typescript
interface ResetSimulationResponse {
  simulation_id: string;
  status: "created";
  current_time: 0;
}
```

---

#### PUT /api/v1/simulations/{id}/params - 更新参数

**请求参数**:
- `id`: 仿真 ID

**请求体**:
```typescript
interface UpdateParamsRequest {
  params: Record<string, any>;
}
```

**响应**:
```typescript
interface UpdateParamsResponse {
  simulation_id: string;
  config: SceneConfig;
  updated_at: string;
}
```

---

### 📊 数据导出 API

#### GET /api/v1/simulations/{id}/data - 导出仿真数据

**请求参数**:
- `id`: 仿真 ID
- `format`: `csv` | `json` | `pdf`（默认 `json`）
- `start_time`: 起始时间（秒）
- `end_time`: 结束时间（秒）

**响应**:
- CSV: `text/csv`
- JSON: `application/json`
- PDF: `application/pdf`

**JSON 格式响应**:
```typescript
interface SimulationDataResponse {
  simulation_id: string;
  scene_id: string;
  time_range: [number, number];
  data: {
    time: number[];
    bodies: {
      [body_id: string]: {
        position: Array<[number, number, number]>;
        velocity: Array<[number, number, number]>;
      };
    };
  };
}
```

---

## 🔐 错误代码

| 代码 | HTTP 状态 | 描述 |
|------|----------|------|
| `INVALID_REQUEST` | 400 | 请求参数无效 |
| `INVALID_SCENE_CONFIG` | 400 | 场景配置验证失败 |
| `SCENE_NOT_FOUND` | 404 | 场景不存在 |
| `SIMULATION_NOT_FOUND` | 404 | 仿真实例不存在 |
| `SIMULATION_ALREADY_RUNNING` | 409 | 仿真正在运行 |
| `INTERNAL_ERROR` | 500 | 服务器内部错误 |

---

## 📋 数据类型定义

### SceneConfig - 场景配置

```typescript
type SceneConfig = Record<string, any>;

// 常见配置示例
interface MechanicsSceneConfig {
  mass?: number;
  position?: [number, number, number];
  velocity?: [number, number, number];
  acceleration?: [number, number, number];
  gravity?: [number, number, number];
}

interface ElectromagneticSceneConfig {
  charge?: number;
  mass?: number;
  E_field?: [number, number, number];  // 电场 (N/C)
  B_field?: [number, number, number];  // 磁场 (T)
  position?: [number, number, number];
  velocity?: [number, number, number];
}
```

---

## 🔄 通信流程示例

### 场景 1：启动仿真

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务端

    C->>S: WebSocket 连接
    S-->>C: 连接成功

    C->>S: HTTP GET /api/v1/scenes
    S-->>C: 场景列表

    C->>S: HTTP POST /api/v1/simulations
    S-->>C: 创建仿真 (sim_123)

    C->>S: WS CMD_START
    S-->>C: WS SCENE_LOADED

    loop 仿真循环
        S-->>C: WS STATE_UPDATE
    end

    C->>S: WS CMD_PAUSE
    S-->>C: WS INFO (已暂停)
```

### 场景 2：参数更新

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务端

    Note over C,S: 仿真正在运行

    C->>S: WS CMD_UPDATE_PARAM {mass: 2.0}
    S-->>C: WS INFO (参数已更新)

    Note over C,S: 仿真继续使用新参数
    S-->>C: WS STATE_UPDATE
```

---

## 🎯 性能要求

| 指标 | 目标值 |
|------|--------|
| **WebSocket 连接建立** | < 100 ms |
| **消息往返延迟 (PING/PONG)** | < 50 ms |
| **STATE_UPDATE 推送频率** | 60 Hz |
| **API 响应时间** | < 200 ms |
| **单条消息大小** | < 10 KB |

---

## 📚 扩展指南

### 添加新消息类型

1. 在 `types.ts` 中添加类型定义
2. 在 `schemas.py` 中添加 Pydantic 模型
3. 更新本文档
4. 实现前后端处理逻辑

### 添加新 API 端点

1. 定义请求/响应类型
2. 添加到本文档
3. 后端实现路由
4. 前端封装 API 调用

---

*本文档由 Physis 3 团队维护*
*最后更新: 2026-01-06*
