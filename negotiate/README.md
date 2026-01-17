# Negotiate 模块 - 前后端接口协商

> **版本**: v1.0.0
> **最后更新**: 2026-01-06
> **状态**: P0 - 高优先级

---

## 📋 模块概述

**Negotiate** 是 Physis 3 项目的前后端接口协商模块，负责定义和维护前后端之间的通信协议。

### 核心职责

1. **定义通信协议** - WebSocket 和 RESTful API 的消息格式
2. **类型安全** - 提供前端 TypeScript 和后端 Python 的类型定义
3. **文档维护** - 保持协议文档与代码同步
4. **版本管理** - 协议版本控制和变更记录

---

## 📁 模块结构

```
negotiate/
├── protocol.md      # 通信协议文档（完整规范）
├── types.ts        # TypeScript 类型定义（前端）
├── schemas.py      # Pydantic 模型定义（后端）
└── README.md       # 本文件
```

---

## 🔌 通信协议概览

### WebSocket 协议

用于实时仿真状态推送，支持以下消息类型：

| 类型 | 方向 | 说明 |
|------|------|------|
| `CMD_START` | C→S | 启动仿真 |
| `CMD_PAUSE` | C→S | 暂停仿真 |
| `CMD_RESET` | C→S | 重置仿真 |
| `CMD_UPDATE_PARAM` | C→S | 更新参数 |
| `PING/PONG` | 双向 | 心跳检测 |
| `STATE_UPDATE` | S→C | 状态更新推送 |
| `SCENE_LOADED` | S→C | 场景加载完成 |
| `ERROR/INFO` | S→C | 错误/信息通知 |

### RESTful API

用于场景管理、数据导出等功能：

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/v1/scenes` | GET | 获取场景列表 |
| `/api/v1/scenes/{id}` | GET | 获取场景详情 |
| `/api/v1/scenes/{id}/presets` | GET | 获取预设场景 |
| `/api/v1/simulations` | POST | 创建仿真实例 |
| `/api/v1/simulations/{id}` | GET | 获取仿真状态 |
| `/api/v1/simulations/{id}/start` | POST | 启动仿真 |
| `/api/v1/simulations/{id}/pause` | POST | 暂停仿真 |
| `/api/v1/simulations/{id}/reset` | POST | 重置仿真 |
| `/api/v1/simulations/{id}/params` | PUT | 更新参数 |
| `/api/v1/simulations/{id}/data` | GET | 导出数据 |

详细协议请查看 [protocol.md](./protocol.md)。

---

## 💡 使用指南

### 前端使用（TypeScript）

```typescript
import { MessageBuilder, MessageType } from "@/negotiate/types";

// 创建启动仿真消息
const startMessage = MessageBuilder.start({
  simulation_id: "sim_123",
  scene_id: "uniform_motion_basic",
  config: {
    velocity: [5.0, 0, 0]
  }
});

// 发送到 WebSocket
websocket.send(JSON.stringify(startMessage));
```

### 后端使用（Python）

```python
from negotiate import (
    create_websocket_message,
    MessageType,
    StateUpdatePayload
)

# 创建状态更新消息
payload = StateUpdatePayload(
    simulation_id="sim_123",
    time=1.5,
    bodies={
        "body_0": {
            "position": [1.5, 0, 0],
            "velocity": [1, 0, 0]
        }
    }
)

message = create_websocket_message(
    MessageType.STATE_UPDATE,
    payload.dict()
)

# 发送到 WebSocket
await websocket.send_json(message)
```

---

## 🔄 协议更新流程

当需要修改通信协议时，请按以下步骤操作：

### 1. 更新协议文档

编辑 `protocol.md`，添加新的消息类型或 API 端点：

```markdown
#### CMD_NEW_COMMAND - 新命令

```typescript
interface CmdNewPayload {
  param1: string;
  param2: number;
}
```
```

### 2. 更新 TypeScript 类型

编辑 `types.ts`，添加对应类型定义：

```typescript
export interface CmdNewPayload {
  param1: string;
  param2: number;
}

export interface CmdNewMessage extends WebSocketMessage {
  type: MessageType.CMD_NEW_COMMAND;
  payload: CmdNewPayload;
}
```

### 3. 更新 Pydantic 模型

编辑 `schemas.py`，添加对应模型定义：

```python
class CmdNewPayload(BaseModel):
    """CMD_NEW_COMMAND - 新命令"""
    param1: str
    param2: float = Field(gt=0)
```

### 4. 实现前后端逻辑

- 前端：在 `WebSocketService.ts` 中实现消息发送
- 后端：在相应的 API 路由中实现消息处理

### 5. 测试验证

- 前端：编写单元测试验证消息序列化
- 后端：编写集成测试验证消息处理
- 联调：测试端到端通信流程

---

## 📝 变更日志

### v1.0.0 (2026-01-06)

**初始版本** - 定义基础通信协议：

- ✅ WebSocket 消息格式（9 种消息类型）
- ✅ RESTful API 规范（10 个端点）
- ✅ TypeScript 类型定义
- ✅ Pydantic 模型定义
- ✅ 场景配置类型
- ✅ 错误代码规范

---

## 🎯 下一步计划

- [ ] 添加消息压缩优化
- [ ] 实现消息队列缓冲机制
- [ ] 添加断线重连协议
- [ ] 支持二进制数据传输（用于大型数据导出）

---

## 📚 相关文档

- [完整协议文档](./protocol.md)
- [前端类型定义](./types.ts)
- [后端模型定义](./schemas.py)
- [项目架构文档](../CLAUDE.md)

---

## 📞 维护者

如有协议相关疑问或建议，请：
1. 提交 GitHub Issue
2. 联系前后端负责人
3. 在团队会议上讨论

---

*本模块由 Physis 3 团队维护*
*最后更新: 2026-01-06*
