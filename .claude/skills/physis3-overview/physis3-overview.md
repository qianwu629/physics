---
name: physis3-overview
description: Use when developing Physis 3 physical simulation platform, working with Project Chrono physics engine, implementing physics scenes (uniform motion, projectile, circular, harmonic, electromagnetic), or need reference for project architecture, tech stack, or development standards
---

# Physis 3 物理仿真器项目知识

## Overview

Physis 3 是一个基于 Web 的高中物理教学平台，通过 3D 可视化和实时仿真帮助理解物理概念。核心是基于 Project Chrono 引擎的五层架构，涵盖力学、电磁学、动量等模块。

**核心文件**:
- `CLAUDE.md` - 项目根文档
- `汇总.md` - 完整项目汇总（本技能源文档）
- `backend/core/physics_engine.py` - Chrono 封装（27/27 测试通过）
- `backend/core/electromagnetic_engine.py` - 电磁场扩展（17/17 测试通过）

---

## 五层架构

```mermaid
graph TD
    subgraph "1️⃣ 前端表现层"
        UI[React UI 组件]
        Three[Three.js 3D 渲染]
        Control[参数控制面板]
        Chart[数据可视化]
    end

    subgraph "2️⃣ 通信层"
        WS[WebSocket 实时通信]
        REST[RESTful API]
    end

    subgraph "3️⃣ 后端应用层"
        API[FastAPI 服务]
        Session[会话管理]
    end

    subgraph "4️⃣ 物理计算层"
        Chrono[Chrono 物理引擎]
        EML[电磁力扩展模块]
    end

    subgraph "5️⃣ 数据层"
        MySQL[(MySQL 8.0.23)]
        Redis[(Redis 缓存)]
        MinIO[(MinIO 对象存储)]
    end

    Three <-->|渲染数据| WS
    Control <-->|参数更新| REST
    WS --> API
    API --> Chrono
    Chrono --> EML
```

| 层级 | 技术 | 职责 |
|------|------|------|
| **前端表现层** | React 19 + Three.js | UI、3D 渲染、交互 |
| **通信层** | WebSocket + REST API | 实时数据推送 |
| **后端应用层** | Python + FastAPI | 业务逻辑、任务调度 |
| **物理计算层** | Project Chrono + SciPy | 物理仿真、力学计算 |
| **数据层** | MySQL + Redis + MinIO | 存储、缓存、对象存储 |

---

## 技术栈速查

### 前端
| 技术 | 用途 |
|------|------|
| React 19.3.0 | UI 框架 |
| TypeScript 5.9.3 | 类型安全 |
| Three.js | 3D 渲染 |
| Tailwind CSS 3.4.17 | 样式 |
| Shadcn UI | 组件库 |
| Zustand | 状态管理 |
| Recharts | 数据可视化 |

### 后端
| 技术 | 用途 |
|------|------|
| Python 3.8+ | 编程语言 |
| FastAPI | Web 框架 |
| Project Chrono | 物理仿真引擎 |
| Pydantic | 数据验证 |
| WebSocket | 实时通信 |

---

## Chrono 引擎核心 API

### 创建物理系统
```python
import pychrono as chrono

# 非光滑接触系统（刚体）
system = chrono.ChSystemNSC()

# 设置重力
system.SetGravitationalAcceleration(chrono.ChVector3d(0, -9.81, 0))
```

### 创建刚体
```python
# 球体（推荐：自动计算质量和惯性）
sphere = chrono.ChBodyEasySphere(0.5, 1000, True, True)
sphere.SetPos(chrono.ChVector3d(0, 5, 0))
sphere.SetPos_dt(chrono.ChVector3d(1, 0, 0))  # 速度
system.Add(sphere)

# 固定刚体（如地面）
ground.SetBodyFixed(True)
```

### 力与步进
```python
# 施加恒定力
force = chrono.ChForce()
force.SetForce(chrono.ChVector3d(10, 0, 0))
body.AddForce(force)

# 时间步进
dt = 0.01
system.DoStepDynamics(dt)
```

---

## 6 类物理场景实现

| 场景 | 关键 API | 实现要点 |
|------|---------|---------|
| **匀速直线运动** | `SetGravitationalAcceleration([0,0,0])` | 关闭重力，设置初速度 |
| **匀变速运动** | `ChForce` + `SetForce()` | F = ma 施加恒定力 |
| **抛体运动** | 默认重力 `(0,-9.81,0)` | 水平初速度 + 竖直自由落体 |
| **圆周运动** | `SetBodyFixed(True)` | 固定中心点 + 切向速度 v=ωr |
| **简谐运动** | `ChLinkTSDA` | 弹簧系数 k，F = -kx |
| **电磁场运动** | NumPy 计算洛伦兹力 | F = q(E + v×B) |

### 电磁场公式
```
洛伦兹力: F = q(E + v × B)
电场力: F_e = qE
磁场力: F_m = q(v × B)  # 叉乘
```

---

## 项目结构

```
physis3/
├── chrono/                   # Chrono 引擎
├── frontend/                 # 前端模块
│   └── src/
│       ├── components/       # UI 组件
│       ├── features/         # 业务功能
│       ├── services/         # WebSocket 服务
│       └── store/            # 状态管理
├── backend/                  # 后端模块
│   ├── api/v1/              # API 路由
│   ├── core/                # PhysicsEngine + ElectromagneticEngine
│   └── tests/               # 测试
├── negotiate/               # 接口协商
└── docs/                    # 文档
```

---

## 开发规范

### 命名规范
| 类型 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase | `Viewport3D.tsx` |
| 工具文件 | camelCase | `websocket.ts` |
| 样式文件 | kebab-case | `control-panel.css` |

### 代码组织
- **单一职责**: 每个文件一个功能
- **模块化**: 可复用独立组件
- **类型安全**: TypeScript 接口定义
- **测试覆盖**: 单元 + 集成测试

### WebSocket 消息格式
```json
// 命令
{"type": "CMD_START", "timestamp": 1735300800123, "payload": {...}}

// 状态
{"type": "STATE_UPDATE", "timestamp": 1735300800123, "payload": {...}}
```

**命令类型**: `CMD_START`, `CMD_PAUSE`, `CMD_RESET`, `CMD_UPDATE_PARAM`
**状态类型**: `STATE_UPDATE`, `SCENE_LOADED`, `ERROR`, `INFO`

---

## 待实现功能

### P0 - 高优先级
- [ ] 碰撞检测（弹性/非弹性/完全非弹性）
- [ ] 弹簧振子系统
- [ ] 一维对心碰撞

### P1 - 中优先级
- [ ] 阻尼振动、受迫振动
- [ ] 单摆、复摆
- [ ] 刚体转动、角动量守恒

### P2 - 低优先级
- [ ] 波动传播、叠加
- [ ] 光学现象（反射、折射）
- [ ] 多普勒效应

---

## 关键路径

**Chrono 引擎文档**: 见 `chrono/CLAUDE.md`
**前端文档**: 见 `frontend/CLAUDE.md`
**后端文档**: 见 `backend/CLAUDE.md`
**接口协商**: 见 `negotiate/CLAUDE.md`

---

## 常见问题

**Q: 如何扩展新物理场景？**
1. 继承 `PhysicsEngine`
2. 定义 Pydantic 配置类
3. 初始化场景（设置重力、力、物体）
4. 实现 `step(dt)`
5. 添加预设场景到 API

**Q: Chrono 与电磁力如何集成？**
使用 SciPy/NumPy 计算洛伦兹力，手动积分更新物体状态，Chrono 处理碰撞和约束。

**Q: 前后端如何通信？**
WebSocket 实时推送仿真状态，REST API 管理场景和数据导出。
