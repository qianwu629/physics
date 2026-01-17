# Negotiate 模块 - 前后端接口协商

[根目录](../CLAUDE.md) > **negotiate 模块**

---

> **状态**: ❌ **模块缺失 - 待创建**
> **功能**: 定义前后端通信协议和数据类型
> **最后更新**: 2026-01-06

---

## ⚠️ 模块状态

**当前状态**: ❌ **缺失**

根据 2026-01-06 代码扫描，`negotiate/` 目录不存在。本项目需要创建接口协商模块以确保前后端通信的一致性。

---

## 模块目标

### 主要目标
1. 📡 **定义 WebSocket 通信协议** - 消息格式、命令类型、状态类型
2. 🔌 **定义 RESTful API 规范** - 端点路径、请求/响应格式
3. 📝 **提供类型定义** - TypeScript 和 Python 类型同步
4. ✅ **确保接口一致性** - 前后端开发遵循统一规范

### 关键特性
- 🔒 **类型安全** - TypeScript + Pydantic 双重验证
- 📚 **文档驱动** - 接口文档优先于实现
- 🔄 **版本控制** - API 版本管理（v1, v2...）
- 🧪 **可测试性** - 提供测试用例和验证工具

---

## 文件结构规划

```
negotiate/
├── protocol.md          # WebSocket 通信协议文档 ⭐
├── types.ts             # TypeScript 类型定义
├── schemas.py           # Python Pydantic 模型
├── api_spec.md          # RESTful API 规范
├── README.md            # 模块说明
└── tests/               # 接口一致性测试
    ├── test_types.py    # Python 类型测试
    └── test_types.ts    # TypeScript 类型测试
```

---

## 创建步骤（5 步法）

### Step 1: 创建目录

```bash
# Windows 命令
cd D:\cty\my_code\physis3
mkdir negotiate
cd negotiate
```

---

### Step 2: 创建 protocol.md

**文件**: `negotiate/protocol.md`

**内容框架**:

```markdown
# WebSocket 通信协议

> **版本**: v1.0.0
> **最后更新**: 2026-01-06

---

## 连接信息

- **URL**: `ws://localhost:8000/api/v1/ws`
- **协议**: WebSocket (RFC 6455)
- **编码**: UTF-8 JSON

---

## 消息格式

### 通用结构

所有消息遵循以下 JSON 结构：

```json
{
  "type": "MESSAGE_TYPE",
  "timestamp": 1735300800123,
  "payload": { ... }
}
```

**字段说明**:
- `type`: 消息类型（字符串，枚举值）
- `timestamp`: Unix 时间戳（毫秒）
- `payload`: 消息内容（对象，具体结构取决于 `type`）

---

## 客户端命令

### CMD_START - 启动仿真

```json
{
  "type": "CMD_START",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123",
    "scene_id": "uniform_motion_001",
    "config": {
      "duration": 10.0,
      "time_step": 0.01
    }
  }
}
```

### CMD_PAUSE - 暂停仿真

```json
{
  "type": "CMD_PAUSE",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123"
  }
}
```

### CMD_RESET - 重置仿真

```json
{
  "type": "CMD_RESET",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123"
  }
}
```

### CMD_UPDATE_PARAM - 更新参数

```json
{
  "type": "CMD_UPDATE_PARAM",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123",
    "param_name": "gravity",
    "param_value": 9.81
  }
}
```

### PING - 心跳检测

```json
{
  "type": "PING",
  "timestamp": 1735300800123,
  "payload": {}
}
```

---

## 服务端状态

### STATE_UPDATE - 状态更新

```json
{
  "type": "STATE_UPDATE",
  "timestamp": 1735300800789,
  "payload": {
    "simulation_id": "sim_123",
    "tick": 1000,
    "time": 1.0,
    "objects": [
      {
        "id": "body_0",
        "type": "sphere",
        "position": [1.0, 0.0, 0.0],
        "velocity": [1.0, 0.0, 0.0],
        "rotation": [0.0, 0.0, 0.0, 1.0],
        "angular_velocity": [0.0, 0.0, 0.0]
      }
    ]
  }
}
```

### SCENE_LOADED - 场景加载完成

```json
{
  "type": "SCENE_LOADED",
  "timestamp": 1735300800123,
  "payload": {
    "simulation_id": "sim_123",
    "scene_id": "uniform_motion_001",
    "config": { ... }
  }
}
```

### ERROR - 错误通知

```json
{
  "type": "ERROR",
  "timestamp": 1735300800123,
  "payload": {
    "code": "INVALID_PARAM",
    "message": "参数 'gravity' 超出有效范围 [0, 20]",
    "details": { ... }
  }
}
```

### INFO - 信息通知

```json
{
  "type": "INFO",
  "timestamp": 1735300800123,
  "payload": {
    "level": "INFO",
    "message": "仿真已完成",
    "details": {
      "duration": 10.0,
      "total_ticks": 1000
    }
  }
}
```

### PONG - 心跳响应

```json
{
  "type": "PONG",
  "timestamp": 1735300800123,
  "payload": {
    "server_time": 1735300800123
  }
}
```

---

## 心跳机制

### 客户端心跳
- **间隔**: 30 秒
- **超时**: 60 秒无响应自动重连

### 服务端心跳
- **响应**: 收到 PING 立即返回 PONG
- **超时**: 90 秒无客户端 PING 自动断开

---

## 错误处理

### 错误代码

| 代码 | 说明 |
|------|------|
| `INVALID_PARAM` | 参数无效 |
| `SCENE_NOT_FOUND` | 场景不存在 |
| `SIMULATION_NOT_FOUND` | 仿真不存在 |
| `INTERNAL_ERROR` | 内部错误 |

### 错误处理流程
1. 客户端发送命令
2. 服务端验证参数
3. 如果失败，返回 ERROR 消息
4. 客户端显示错误并记录日志

---

## 消息顺序示例

### 成功的仿真流程

```
客户端                          服务端
  |                               |
  |------- CMD_START ------------->|
  |                               |
  |<------ SCENE_LOADED ------------|
  |                               |
  |<------ STATE_UPDATE ------------|
  |<------ STATE_UPDATE ------------|
  |<------ STATE_UPDATE ------------|
  |                               |
  |------- CMD_PAUSE ------------->|
  |                               |
  |------- CMD_RESET ------------->|
  |                               |
```

### 心跳流程

```
客户端                          服务端
  |                               |
  |------- PING ----------------->|
  |                               |
  |<------ PONG -------------------|
  |                               |
```
```

---

### Step 3: 创建 types.ts

**文件**: `negotiate/types.ts`

**内容框架**:

```typescript
// WebSocket 消息类型
export type ClientMessageType =
  | 'CMD_START'
  | 'CMD_PAUSE'
  | 'CMD_RESET'
  | 'CMD_UPDATE_PARAM'
  | 'PING';

export type ServerMessageType =
  | 'STATE_UPDATE'
  | 'SCENE_LOADED'
  | 'ERROR'
  | 'INFO'
  | 'PONG';

// 基础消息结构
export interface BaseMessage {
  type: ClientMessageType | ServerMessageType;
  timestamp: number;
}

// 客户端消息
export interface ClientMessage extends BaseMessage {
  type: ClientMessageType;
  payload: ClientPayload;
}

export interface ClientPayload {
  simulation_id?: string;
  scene_id?: string;
  config?: SceneConfig;
  param_name?: string;
  param_value?: any;
}

// 服务端消息
export interface ServerMessage extends BaseMessage {
  type: ServerMessageType;
  payload: ServerPayload;
}

export interface ServerPayload {
  simulation_id?: string;
  scene_id?: string;
  tick?: number;
  time?: number;
  objects?: PhysicsObject[];
  code?: string;
  message?: string;
  details?: any;
  level?: string;
  server_time?: number;
}

// 物理对象
export interface PhysicsObject {
  id: string;
  type: 'sphere' | 'box' | 'cylinder';
  position: [number, number, number];
  velocity: [number, number, number];
  rotation: [number, number, number, number]; // Quaternion
  angular_velocity: [number, number, number];
}

// 场景配置
export interface SceneConfig {
  duration: number;
  time_step: number;
  [key: string]: any;
}
```

---

### Step 4: 创建 schemas.py

**文件**: `negotiate/schemas.py`

**内容框架**:

```python
from pydantic import BaseModel, Field
from typing import Literal, Optional, List, Tuple
from datetime import datetime

# 客户端消息类型
ClientMessageType = Literal[
    "CMD_START",
    "CMD_PAUSE",
    "CMD_RESET",
    "CMD_UPDATE_PARAM",
    "PING",
]

# 服务端消息类型
ServerMessageType = Literal[
    "STATE_UPDATE",
    "SCENE_LOADED",
    "ERROR",
    "INFO",
    "PONG",
]

# 基础消息结构
class BaseMessage(BaseModel):
    type: str
    timestamp: int = Field(default_factory=lambda: int(datetime.now().timestamp() * 1000))

# 物理对象
class PhysicsObject(BaseModel):
    id: str
    type: Literal["sphere", "box", "cylinder"]
    position: Tuple[float, float, float]
    velocity: Tuple[float, float, float]
    rotation: Tuple[float, float, float, float]  # Quaternion
    angular_velocity: Tuple[float, float, float]

# 场景配置
class SceneConfig(BaseModel):
    duration: float = Field(gt=0, le=3600)
    time_step: float = Field(gt=0, le=1)
    gravity: Optional[float] = Field(None, ge=0, le=50)

# 客户端消息载荷
class ClientPayload(BaseModel):
    simulation_id: Optional[str] = None
    scene_id: Optional[str] = None
    config: Optional[SceneConfig] = None
    param_name: Optional[str] = None
    param_value: Optional[float] = None

# 客户端消息
class ClientMessage(BaseMessage):
    type: ClientMessageType
    payload: ClientPayload = Field(default_factory=ClientPayload)

# 服务端消息载荷
class ServerPayload(BaseModel):
    simulation_id: Optional[str] = None
    scene_id: Optional[str] = None
    tick: Optional[int] = None
    time: Optional[float] = None
    objects: Optional[List[PhysicsObject]] = None
    code: Optional[str] = None
    message: Optional[str] = None
    details: Optional[dict] = None
    level: Optional[str] = None
    server_time: Optional[int] = None

# 服务端消息
class ServerMessage(BaseMessage):
    type: ServerMessageType
    payload: ServerPayload = Field(default_factory=ServerPayload)
```

---

### Step 5: 创建 README.md

**文件**: `negotiate/README.md`

**内容**:

```markdown
# Negotiate 模块 - 前后端接口协商

本模块定义前后端通信协议，确保接口一致性。

---

## 文件说明

| 文件 | 说明 |
|------|------|
| `protocol.md` | WebSocket 通信协议文档 |
| `types.ts` | TypeScript 类型定义 |
| `schemas.py` | Python Pydantic 模型 |
| `api_spec.md` | RESTful API 规范 |

---

## 使用方法

### 前端开发
1. 复制 `types.ts` 到 `frontend/src/types/`
2. 使用类型定义确保类型安全
3. 参考 `protocol.md` 实现 WebSocket 逻辑

### 后端开发
1. 复制 `schemas.py` 到 `backend/api/v1/`
2. 使用 Pydantic 模型验证请求
3. 参考 `protocol.md` 实现消息处理

---

## 更新流程

1. 修改 `protocol.md`（协议优先）
2. 同步更新 `types.ts`
3. 同步更新 `schemas.py`
4. 运行测试验证一致性
5. 提交 PR 并通知前后端开发者

---

## 验证测试

```bash
# Python 类型测试
cd negotiate/tests
python test_types.py

# TypeScript 类型测试
npm test
```
```

---

## 与前后端集成

### 前端集成
```typescript
// frontend/src/services/WebSocketService.ts
import { ClientMessage, ServerMessage } from '@/types/negotiate';

class WebSocketService {
  private ws: WebSocket | null = null;

  send(message: ClientMessage) {
    this.ws?.send(JSON.stringify(message));
  }

  onMessage(callback: (message: ServerMessage) => void) {
    this.ws?.onmessage = (event) => {
      const message: ServerMessage = JSON.parse(event.data);
      callback(message);
    };
  }
}
```

### 后端集成
```python
# backend/api/v1/websocket.py
from negotiate.schemas import ClientMessage, ServerMessage

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    async with websocket:
        while True:
            data = await websocket.receive_text()
            client_msg = ClientMessage.parse_raw(data)
            # 处理消息...
            server_msg = ServerMessage(type="STATE_UPDATE", payload={...})
            await websocket.send_text(server_msg.json())
```

---

## 常见问题

### Q: 如何添加新的消息类型？
**A**:
1. 在 `protocol.md` 中定义新类型
2. 在 `types.ts` 中添加 TypeScript 类型
3. 在 `schemas.py` 中添加 Pydantic 模型
4. 通知前后端开发者同步更新

### Q: 类型不一致怎么办？
**A**:
1. 运行测试验证（`tests/test_types.py` 和 `tests/test_types.ts`）
2. 检查 `protocol.md` 是否为最新版本
3. 同步更新 `types.ts` 和 `schemas.py`

---

## 下一步行动

1. ✅ 执行 Step 1-5 创建 negotiate 模块
2. 🔄 创建接口一致性测试
3. 🔄 补充 RESTful API 规范文档
4. 🔄 前后端开发者同步集成
```

---

## 协议文档完整列表

### 必需文档（优先创建）
1. ✅ `protocol.md` - WebSocket 通信协议
2. ✅ `types.ts` - TypeScript 类型定义
3. ✅ `schemas.py` - Python Pydantic 模型
4. ✅ `README.md` - 模块说明

### 可选文档（后续补充）
5. `api_spec.md` - RESTful API 规范
6. `tests/test_types.py` - Python 类型测试
7. `tests/test_types.ts` - TypeScript 类型测试
