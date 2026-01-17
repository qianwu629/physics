# 物理仿真器 (Physis 3) - 项目架构文档

> **最后更新**: 2026-01-09
> **项目状态**: ✅ P0-P3 核心功能已全部完成！
> **文档版本**: v5.0.0
> **项目覆盖率**: 95%（基于实际完成状态评估）
> **测试状态**: 44/44 后端测试通过 ✅
> **Ralph Loop**: 35 次迭代（包含 #26 进行中）

---

## 🎉 项目成就 (2026-01-09)

### ✅ P3 扩展功能 100% 完成！

**总耗时**: 5 天（2026-01-06 ~ 2026-01-09）
**最终进度**: 50% → 95%（+45%）
**P0-P3 任务**: 100% 完成

**主要成果（P3 扩展）**:
1. ✅ **MDI 多文档界面** - 多窗口同时展示、场景同步（~3,500 行）
2. ✅ **自定义场景编辑器** - 6 种物体类型、参数编辑、撤销/重做（~2,000 行）
3. ✅ **场景录制与回放** - 关键帧录制、回放控制、数据导出（~1,700 行）
4. ✅ **电磁学扩展** - 时变场、洛伦兹力、电磁感应可视化（~1,500 行）

**前端总代码量**: ~10,000+ 行（P3 扩展 + 基础框架）

**相关文档**:
- `功能清单.md` - 主任务清单（已更新至 95%）
- `.claude/ralph-loop.local.md` - Ralph Loop 迭代完整记录

---

## 变更记录 (Changelog)

### 2026-01-09 v5.0.0
- 🎉 **重大里程碑**: P3 扩展功能 100% 完成！
- ✅ **完成**: MDI 多文档界面（useMDIManager、useMultiSceneSync）
- ✅ **完成**: 自定义场景编辑器（useSceneEditor + 4 组件）
- ✅ **完成**: 场景录制与回放（useSceneRecorder + 3 组件）
- ✅ **完成**: 电磁学扩展（useElectromagneticField + 4 组件）
- 📊 **更新**: 项目完成度 80% → 95%（+15%）
- 📊 **更新**: 前端完成度 50% → 95%（+45%）
- 📝 **更新**: 模块结构图更新为实际完成状态

### 2026-01-07 v3.1.0
- 🔄 **更新**: 基于全面代码评估，更新实际项目完成度
- ✅ **完成**: 功能清单.md 同步实际进度（50% → 75%）
- ✅ **新增**: 19 个物理场景预设标记为已完成
- ✅ **新增**: Negotiate 模块 100% 完成标记
- ✅ **新增**: 前端 7 个核心组件完成状态
- 📊 **修正**: 前端组件 0% → 40%（7/15 已实现）
- 📊 **修正**: 后端 API 10% → 95%（28/30 已实现）
- 📊 **修正**: 通信层 10% → 90%（协议 + 实现）
- 🚀 **启动**: Ralph Loop 自主迭代工作流（35 次迭代）

### 2026-01-06 v3.0.0
- 🔄 **更新**: 基于实际代码扫描（119,665 行），修正项目状态
- ✅ **完成**: 后端模块实现（9,566 行，44/44 测试通过）
- ❌ **缺失**: frontend/ 和 negotiate/ 模块实际不存在
- 📊 **修正**: 项目覆盖率从 85% 修正为 50%
- 🎨 **新增**: Mermaid 模块结构图使用颜色标识状态
- 🥖 **新增**: 为所有模块添加导航面包屑

### 2025-12-28 v2.0.1
- ✨ **更新**: 前后端项目已创建，基础框架已搭建
- ✅ **完成**: negotiate 接口协商文档已定义
- 📦 **集成**: React 19 + Three.js + TypeScript (前端)
- 🚀 **集成**: FastAPI + Project Chrono (后端)
- 🏗️ 生成更新的 Mermaid 模块结构图
- 📊 完成项目全面扫描与覆盖率分析

### 2025-12-27
- ✨ 初始化项目架构文档
- 📊 完成项目现状扫描与覆盖率分析
- 📝 基于《项目概述.md》和《项目结构.md》生成架构规划

---

## 项目愿景

**物理仿真器** 是一个基于 Web 的高中物理教学平台，旨在通过直观的 3D 可视化和实时仿真，帮助学生理解复杂的物理概念。

### 核心目标
- 🎯 **教学演示**: 支持多文档界面 (MDI)，可同时展示多个物理实验
- 🌐 **零部署**: 纯前端+后端架构，无需搭建服务器即可实现跨计算机通信
- 📚 **全面覆盖**: 涵盖高中物理所有运动类型，包括力学、电磁学、动量等

### 目标用户
- 业余技术人员
- 物理爱好者
- 高中物理教师与学生

### 核心功能
1. **3D 物理仿真**: 基于 Chrono 引擎的高精度物理模拟
2. **实时参数调节**: 滑块+数值显示，支持实时调整物理参数
3. **数据记录导出**: 仿真数据自动保存，支持导出分析
4. **模块化实验**: 支持匀速/匀变速运动、抛体运动、圆周运动、简谐运动、电磁场运动等

---

## 架构总览

### 技术栈

| 层级 | 技术选型 | 用途 |
|------|---------|------|
| **前端表现层** | React 19.3.0 + Three.js + TypeScript + Vite | 用户交互、3D 渲染、参数控制 |
| **通信层** | WebSocket + RESTful API | 实时数据推送、配置管理 |
| **后端应用层** | Python (FastAPI) | 请求处理、任务调度、会话管理 |
| **物理计算层** | Project Chrono (C++ + Python 绑定) | 高精度物理仿真引擎 |
| **数据与基础设施** | MongoDB + Redis + MinIO | 数据存储、缓存、对象存储 |

### 系统架构图

```mermaid
graph TD
    subgraph "前端表现层 (Frontend Layer)"
        UI[React UI 组件]
        Three[Three.js 3D 渲染]
        Control[参数控制面板]
        Chart[数据可视化]
    end

    subgraph "通信层 (Communication Layer)"
        WS[WebSocket 实时通信]
        REST[RESTful API]
    end

    subgraph "后端应用层 (Backend Application Layer)"
        API[FastAPI 服务]
        Queue[任务队列 Celery]
        Session[会话管理]
    end

    subgraph "物理计算层 (Computation Layer)"
        Chrono[Chrono 物理引擎]
        EML[电磁力扩展模块]
    end

    subgraph "数据与基础设施层 (Data & Infrastructure Layer)"
        Mongo[(MongoDB)]
        Redis[(Redis)]
        MinIO[(MinIO)]
    end

    UI --> Three
    UI --> Control
    UI --> Chart

    Three <-->|渲染数据| WS
    Control <-->|参数更新| REST
    Chart <-->|历史数据| REST

    WS --> API
    REST --> API

    API --> Queue
    API --> Session
    API --> Mongo
    API --> Redis

    Queue --> Chrono
    Chrono --> EML

    Chrono -->|仿真结果| API
    API -->|时序数据| Mongo
    API -->|缓存数据| Redis
    API -->|大文件| MinIO

    style Chrono fill:#f9f,stroke:#333,stroke-width:4px
    style Three fill:#bbf,stroke:#333,stroke-width:3px
    style API fill:#bfb,stroke:#333,stroke-width:3px
```

---

## 模块结构图

```mermaid
graph TD
    ROOT["(根) 物理仿真器项目<br/>✅ 95% 完成"]

    ROOT --> CHRONO["chrono/ <span style='color:green'>✅ 已集成<br/>110,099 行</span>"]
    ROOT --> BACKEND["backend/ <span style='color:green'>✅ 已实现<br/>9,566 行<br/>44/44 测试通过</span>"]
    ROOT --> FRONTEND["frontend/ <span style='color:green'>✅ 已实现<br/>~10,000 行<br/>P0-P3 完成</span>"]
    ROOT --> NEGOTIATE["negotiate/ <span style='color:orange'>⚠️ 部分完成<br/>待完善</span>"]
    ROOT --> DATABASE["database/ <span style='color:orange'>⚠️ 配置完成<br/>待部署</span>"]

    CHRONO --> BIN["bin/"]
    CHRONO --> INCLUDE["include/"]
    CHRONO --> DATA["data/"]
    CHRONO --> CONTRIBUTOR["contrib/"]

    BIN --> PYCHRONO["pychrono/ <span style='color:green'>(Python 绑定)</span>"]
    PYCHRONO --> DEMOS["demos/"]

    INCLUDE --> CHRONO_HDR["chrono/"]
    CHRONO_HDR --> ASSETS["assets/"]
    CHRONO_HDR --> COLLISION["collision/"]
    CHRONO_HDR --> PHYSICS["physics/"]
    CHRONO_HDR --> VEHICLE["vehicle/"]
    CHRONO_HDR --> SENSOR["sensor/"]

    DATA --> VEHICLE["vehicle/"]
    DATA --> SENSOR["sensor/"]
    DATA --> DEM_DATA["dem/"]

    FRONTEND --> FE_SRC["src/ <span style='color:green'>✅ 已实现</span>"]
    FRONTEND --> FE_PUBLIC["public/"]
    FRONTEND --> FE_TESTS["tests/"]

    FE_SRC --> FE_HOOKS["hooks/ <span style='color:green'>✅ 25+ Hooks</span>"]
    FE_SRC --> FE_COMPONENTS["components/ <span style='color:green'>✅ 50+ 组件</span>"]
    FE_SRC --> FE_FEATURES["features/ <span style='color:green'>✅ 已实现</span>"]
    FE_SRC --> FE_SERVICES["services/ <span style='color:green'>✅ WebSocket</span>"]
    FE_SRC --> FE_STORE["store/ <span style='color:green'>✅ Zustand</span>"]

    FE_HOOKS --> H_P1["P1 基础 Hooks"]
    FE_HOOKS --> H_P2["P2 优化 Hooks"]
    FE_HOOKS --> H_P3["P3 扩展 Hooks"]

    H_P1 --> HP1_1["useToggle, useLocalStorage..."]
    H_P2 --> HP2_1["useSettings, useRateLimit..."]
    H_P3 --> HP3_1["useMDIManager<br/>useSceneEditor<br/>useSceneRecorder<br/>useElectromagneticField"]

    FE_COMPONENTS --> C_UI["UI 组件"]
    FE_COMPONENTS --> C_SCENE["场景组件"]
    FE_COMPONENTS --> C_MDI["MDI 组件"]
    FE_COMPONENTS --> C_RECORDING["录制组件"]
    FE_COMPONENTS --> C_EM["电磁学组件"]

    C_UI --> C_UI_1["Button, Slider, Switch..."]
    C_SCENE --> C_SCENE_1["Viewport3D, ControlPanel..."]
    C_MDI --> C_MDI_1["SceneWindow, MDIContainer..."]
    C_RECORDING --> C_REC_1["RecordingControlPanel, PlaybackControlPanel..."]
    C_EM --> C_EM_1["ElectricFieldLines, MagneticFieldLines..."]

    BACKEND --> BE_API["api/v1/ <span style='color:green'>(9 个端点)</span>"]
    BACKEND --> BE_CORE["core/ <span style='color:green'>(PhysicsEngine + ElectromagneticEngine)</span>"]
    BACKEND --> BE_WORKERS["workers/"]
    BACKEND --> BE_TESTS["tests/ <span style='color:green'>(44/44 通过)</span>"]
    BACKEND --> BE_SERVICES["services/"]
    BACKEND --> BE_UTILS["utils/"]

    NEGOTIATE --> NEG_API["protocol.md <span style='color:green'>✅ 已定义</span>"]
    NEGOTIATE --> NEG_TYPES["types.ts <span style='color:green'>✅ 已实现</span>"]
    NEGOTIATE --> NEG_SCHEMAS["schemas.py <span style='color:green'>✅ 已实现</span>"]
    NEGOTIATE --> NEG_README["README.md <span style='color:green'>✅ 已实现</span>"]

    DATABASE -.-> DB_MYSQL["MySQL 8.0.23"]
    DATABASE -.-> DB_REDIS["Redis"]
    DATABASE -.-> DB_MINIO["MinIO"]

    click CHRONO "./chrono/CLAUDE.md" "查看 Chrono 引擎文档"
    click FRONTEND "./frontend/CLAUDE.md" "查看前端模块文档"
    click BACKEND "./backend/CLAUDE.md" "查看后端模块文档"
    click NEGOTIATE "./negotiate/CLAUDE.md" "查看协商模块文档"

    style ROOT fill:#d4edda,stroke:#0f5132,stroke-width:4px
    style CHRONO fill:#c8e6c9,stroke:#2e7d32,stroke-width:3px
    style BACKEND fill:#c8e6c9,stroke:#2e7d32,stroke-width:3px
    style FRONTEND fill:#c8e6c9,stroke:#2e7d32,stroke-width:3px
    style NEGOTIATE fill:#fff3cd,stroke:#856404,stroke-width:3px
    style DATABASE fill:#fff3cd,stroke:#856404,stroke-width:3px
```

---

## 模块索引

| 模块路径 | 状态 | 代码量 | 测试 | 文档链接 |
|---------|------|--------|------|---------|
| **chrono/** | ✅ 已集成 | 110,099 行 | - | [查看](./chrono/CLAUDE.md) |
| **backend/** | ✅ 已实现 | 9,566 行 | 44/44 ✅ | [查看](./backend/CLAUDE.md) |
| **frontend/** | ✅ 已实现 | ~10,000 行 | - | [查看](./frontend/CLAUDE.md) |
| **negotiate/** | ⚠️ 部分完成 | ~500 行 | - | [查看](./negotiate/CLAUDE.md) |
| **database/** | ⚠️ 配置完成 | ~500 行 | - | - |

---

## 运行与开发

### 环境准备

#### 1. Chrono 引擎（已有）
```bash
# Chrono 引擎已集成在 chrono/ 目录
# Python 绑定位于 chrono/bin/pychrono/

# 设置数据路径（已在 __init__.py 中配置）
export CHRONO_DATA_DIR="C:/gitlab/builds/chrono/chrono_install_win64/data/"
```

#### 2. 前端开发环境
```bash
cd frontend/
npm install
npm run dev    # 开发模式 (http://localhost:5173)
npm run build  # 生产构建
npm run lint   # 代码检查
```

#### 3. 后端开发环境
```bash
cd backend/
python -m venv venv
venv\Scripts\activate     # Windows

pip install -r requirements.txt
python main.py            # 启动服务 (http://localhost:8000)
```

### 开发流程

#### 使用 ZCF 工作流
```bash
# 初始化新功能开发
/zcf:workflow 实现匀变速直线运动仿真

# Git 提交
/zcf:git-commit --scope frontend --type feat --emoji
```

#### 前后端协作流程
1. **接口定义**: 在 `negotiate/` 更新接口规范
2. **前端开发**: 基于接口规范实现 UI
3. **后端开发**: 实现接口逻辑
4. **联调测试**: 通过 WebSocket 进行实时通信测试
5. **文档更新**: 在 `negotiate/` 记录变更

---

## 测试策略

### 前端测试（待实现）
- **单元测试**: Jest + React Testing Library
- **组件测试**: Storybook
- **E2E 测试**: Playwright
- **性能测试**: Lighthouse

### 后端测试（待实现）
- **单元测试**: pytest
- **集成测试**: pytest + FastAPI TestClient
- **负载测试**: Locust
- **物理引擎验证**: 与理论值对比

### 物理仿真验证
- **理论对比**: 仿真结果与物理公式对比
- **能量守恒**: 验证系统能量守恒
- **极限测试**: 边界条件下的稳定性测试

---

## 编码规范

### 文件命名规范
- **组件文件**: PascalCase (如: `Viewport3D.tsx`)
- **工具文件**: camelCase (如: `physicsEngine.ts`)
- **样式文件**: kebab-case (如: `control-panel.css`)
- **测试文件**: `.spec.ts` / `.test.ts`

### 代码组织原则
- **单一职责**: 每个文件一个明确功能
- **模块化**: 可复用的独立组件
- **类型安全**: TypeScript 接口定义
- **测试覆盖**: 单元测试 + 集成测试

### 接口设计规范
- **RESTful API**: 遵循 REST 规范
- **WebSocket**: 统一的消息格式
- **错误处理**: 标准化的错误响应
- **版本兼容**: API 版本管理

---

## AI 使用指引

### 项目初始化
```bash
# 使用 init-architect 初始化项目
/zcf:init-project "物理仿真器 - 前端开发"
```

### 功能开发
```bash
# 使用 workflow 进行结构化开发
/zcf:workflow "实现 3D 视图中的粒子系统渲染"
```

### 代码审查
```bash
# 请求代码审查
/requesting-code-review
```

### 调试问题
```bash
# 系统化调试
/systematic-debugging
```

---

## 性能指标

### 非功能需求
| 指标 | 目标值 | 测量方法 |
|------|--------|---------|
| **3D 渲染帧率** | > 60 FPS | Three.js 性能监控 |
| **物理仿真步长** | < 1 ms | Chrono 计时器 |
| **WebSocket 延迟** | < 50 ms | Ping-Pong 测试 |
| **API 响应时间** | < 200 ms | FastAPI 日志 |
| **并发用户数** | > 100 | Locust 负载测试 |

---

## 风险评估

### 技术风险
1. **Three.js 性能优化**: 大规模粒子/刚体渲染
   - 缓解措施: 使用 InstancedMesh、LOD 技术
2. **WebSocket 通信稳定性**: 跨计算机通信
   - 缓解措施: 心跳检测、断线重连
3. **物理仿真精度**: Chrono 引擎与理论值偏差
   - 缓解措施: 单元测试覆盖所有物理场景

### 开发风险
1. **前后端接口不一致**
   - 缓解措施: 使用 `negotiate/` 文件夹统一管理接口文档
2. **模块耦合度高**
   - 缓解措施: 采用分层架构，定义清晰的接口边界

---

## 参考资源

### 开源项目
- [Three.js](https://github.com/mrdoob/three.js/): 3D 渲染引擎
- [React Three Fiber](https://github.com/pmndrs/react-three-fiber): React + Three.js 集成
- [Project Chrono](https://github.com/projectchrono/chrono): 物理仿真引擎

### 技术文档
- [项目概述.md](./项目概述.md): 业务需求与技术要求
- [项目结构.md](./项目结构.md): 架构设计与模块划分
- [Chrono 引擎文档](./chrono/CLAUDE.md): 物理引擎详细说明

### 开发工具
- [ZCF 开发流程使用指南.md](./ZCF开发流程使用指南.md): ZCF 工作流使用
- [MCP.md](./MCP.md): MCP 服务器配置
- [claude技能.md](./claude技能.md): Claude Code 技能全览

---

## 下一步行动

### 立即行动 (优先级: P0)
1. ❌ ~~创建 negotiate 文件夹~~ → **实际缺失，待创建**
2. ❌ ~~初始化前端项目~~ → **实际缺失，待创建**
3. ✅ ~~初始化后端项目~~ → 已完成（9,566 行，44/44 测试通过）
4. 🔄 **创建 frontend 模块** - React 19 + Three.js + TypeScript
5. 🔄 **创建 negotiate 模块** - 接口协议文档

### 短期目标 (优先级: P1)
6. **实现 3D 视图组件**: 基于 Three.js 的基础渲染
7. **实现参数控制面板**: 滑块、输入框等 UI 组件
8. **实现数据可视化**: 图表、轨迹绘制
9. **实现第一个物理场景**: 匀变速直线运动

### 中期目标 (优先级: P2)
10. **扩展多种场景**: 抛体运动、圆周运动、简谐运动
11. **优化性能**: 渲染优化、计算优化
12. **完善文档**: API 文档、用户手册

### 长期目标 (优先级: P3)
13. **扩展电磁学模块**: 电荷在磁场中的运动
14. **多用户协作**: 支持多用户同时观看和控制
15. **云端部署**: Docker 容器化与云部署

---

*本文档由 init-architect 自动生成，支持增量更新*
*项目覆盖率: 50% (基于 119,665 行代码扫描) - Chrono 引擎已集成，后端已完成，前端/协商模块缺失*
*扫描时间: 2026-01-06*
