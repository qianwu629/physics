# 后端模块 (Backend)

[根目录](../CLAUDE.md) > **backend 模块**

---

> **最后更新**: 2026-01-06
> **模块状态**: ✅ 已实现（9,566 行 Python 代码）
> **测试**: 44/44 通过 ✅
> **语言**: Python
> **框架**: FastAPI + Project Chrono

---

## 变更记录 (Changelog)

### 2026-01-06
- 🔄 **更新**: 基于实际代码扫描更新模块状态
- ✅ **完成**: 9 个物理场景 API 端点（19 个预设场景）
- ✅ **完成**: PhysicsEngine 封装（533 行，27/27 测试通过）
- ✅ **完成**: ElectromagneticEngine 扩展（17/17 测试通过）
- ✅ **完成**: WebSocket 实时通信（374 行）
- 📊 **统计**: 34 个依赖包，11 个 API 端点文件

### 2025-12-28
- ✨ 初始化后端项目结构
- 🏗️ 创建 FastAPI 应用脚手架
- 📦 定义前后端通信协议 (negotiate/)
- 🔧 封装 Chrono 物理引擎接口
- 🌐 实现 WebSocket 管理器
- 📝 编写 API 端点 (场景、仿真、数据)

---

## 模块职责

**后端模块** 是物理仿真器的服务端，负责处理前端请求、调用 Chrono 引擎进行物理计算、并通过 WebSocket 实时推送仿真状态。

### 核心功能
- ⚙️ **物理引擎封装**: Chrono + ElectromagneticEngine 双引擎支持
- 📡 **WebSocket 实时通信**: 374 行实现，支持心跳和重连
- 🎮 **6 类物理场景**: 19 个预设场景 API
- 📊 **数据管理与导出**: CSV/JSON 格式支持
- 🌐 **RESTful API**: 11 个端点文件，完整的 CRUD 操作

---

## 目录结构

```
backend/
├── api/                    # API 路由层（11 个文件）
│   ├── __init__.py
│   └── v1/                # API v1 版本
│       ├── __init__.py
│       ├── websocket.py           # WebSocket 实时通信 ✅ 374 行
│       ├── uniform_motion.py      # 匀速直线运动 ✅ 3 个预设
│       ├── uniform_acceleration.py # 匀变速直线运动 ✅ 4 个预设
│       ├── projectile_motion.py   # 抛体运动 ✅ 3 个预设
│       ├── circular_motion.py     # 圆周运动 ✅ 3 个预设
│       ├── harmonic_motion.py     # 简谐运动 ✅ 3 个预设
│       ├── electromagnetic.py     # 电磁场运动 ✅ 3 个预设
│       ├── scenes.py              # 场景管理 API
│       ├── simulations.py         # 仿真控制 API
│       └── data.py                # 数据导出 API
├── core/                   # 核心业务层（2 个引擎）
│   ├── __init__.py
│   ├── physics_engine.py      # Chrono 引擎封装 ✅ 533 行
│   └── electromagnetic_engine.py # 电磁场引擎 ✅ 扩展模块
├── models/                 # 数据模型
│   └── __init__.py
├── services/               # 服务层
│   ├── __init__.py
│   └── websocket_manager.py # WebSocket 连接管理
├── utils/                  # 工具函数
│   ├── __init__.py
│   ├── config.py          # 配置管理
│   ├── logging.py         # 日志配置
│   └── id_generator.py    # ID 生成器
├── tests/                  # 测试（44/44 通过 ✅）
│   ├── test_core/
│   │   ├── test_physics_engine.py      # 27 个测试 ✅
│   │   └── test_electromagnetic_engine.py # 17 个测试 ✅
│   ├── test_api/
│   └── test_services/
├── main.py                # 应用入口
├── requirements.txt       # Python 依赖（34 个包）
├── pyproject.toml        # 项目配置
├── .env.example          # 环境变量示例
└── .gitignore            # Git 忽略规则
```

---

## API 端点列表

### WebSocket 端点
| 文件 | 功能 | 代码行 | 状态 |
|------|------|--------|------|
| `websocket.py` | WebSocket 实时通信、心跳、重连 | 374 行 | ✅ |

### 物理场景端点
| 文件 | 预设数量 | 场景类型 | 测试 |
|------|---------|---------|------|
| `uniform_motion.py` | 3 | 匀速直线运动（关闭重力） | ✅ |
| `uniform_acceleration.py` | 4 | 匀变速直线运动（恒定力） | ✅ |
| `projectile_motion.py` | 3 | 抛体运动（水平初速度+重力） | ✅ |
| `circular_motion.py` | 3 | 圆周运动（中心约束+切向速度） | ✅ |
| `harmonic_motion.py` | 3 | 简谐运动（弹簧约束） | ✅ |
| `electromagnetic.py` | 3 | 电磁场运动（洛伦兹力） | ✅ |

### 管理端点
| 文件 | 功能 | 状态 |
|------|------|------|
| `scenes.py` | 场景 CRUD 操作 | ✅ |
| `simulations.py` | 仿真控制（启动/暂停/重置） | ✅ |
| `data.py` | 数据导出（CSV/JSON） | ✅ |

---

## 核心类说明

### 1. PhysicsEngine（physics_engine.py - 533 行）

Chrono 物理引擎封装类，提供简洁的 Python 接口。

**测试结果**: 27/27 通过 ✅

**核心功能**:
- 封装 Chrono 底层 API（`pychrono`）
- 支持动态添加/删除刚体
- 支持施加恒定力和自定义力场
- 自动管理物体 ID 映射

**关键方法**:

```python
from core.physics_engine import PhysicsEngine

# 创建引擎
engine = PhysicsEngine()

# 添加刚体
body_id = engine.add_body(
    shape="sphere",       # "sphere" | "box" | "cylinder"
    mass=1.0,
    position=[0, 0, 5],
    velocity=[1, 0, 0],
    radius=0.5            # 可选，默认 0.5
)

# 设置重力
engine.set_gravity(gravity=9.81)  # 默认 -9.81 m/s²

# 施加恒定力
engine.add_force_to_body(body_id, force=[10, 0, 0])

# 物理步进
state = engine.step(dt=0.01)
# 返回: {"tick": 1, "time": 0.01, "bodies": {...}}

# 获取物体状态
pos = engine.get_body_position(body_id)      # [x, y, z]
vel = engine.get_body_velocity(body_id)      # [vx, vy, vz]
rot = engine.get_body_rotation(body_id)      # [w, x, y, z] (quaternion)

# 重置仿真
engine.reset()
```

**支持的物理场景**:
1. 匀速直线运动（3 个预设）- 关闭重力，设置初速度
2. 匀变速直线运动（4 个预设）- 施加恒定力
3. 抛体运动（3 个预设）- 使用默认重力，设置水平初速度
4. 圆周运动（3 个预设）- 创建固定中心点，设置切向初速度
5. 简谐运动（3 个预设）- 使用 ChLinkTSDA 弹簧约束

---

### 2. ElectromagneticEngine（electromagnetic_engine.py）

电磁场扩展引擎，计算洛伦兹力并与 Chrono 集成。

**测试结果**: 17/17 通过 ✅

**核心功能**:
- 计算洛伦兹力: **F = q(E + v × B)**
- 使用 SciPy/NumPy 进行电磁场计算
- 与 Chrono 引擎无缝集成

**支持的电磁场场景**:

```python
from core.electromagnetic_engine import ElectromagneticEngine

# 创建引擎
em_engine = ElectromagneticEngine()

# 场景 1: 匀强电场运动
# F = qE，粒子沿电场方向匀加速运动
em_engine.uniform_electric_field(
    charge=1.0,           # 电荷量 (C)
    mass=1.0,             # 质量 (kg)
    E=[100, 0, 0],        # 电场强度 (N/C)
    position=[0, 0, 0],
    velocity=[0, 0, 0]
)

# 场景 2: 匀强磁场回旋运动
# F = q(v × B)，粒子做圆周运动
em_engine.uniform_magnetic_field(
    charge=1.0,           # 电荷量 (C)
    mass=1.0,             # 质量 (kg)
    B=[0, 0, 1],          # 磁感应强度 (T)
    position=[0, 0, 0],
    velocity=[1, 0, 0]    # 垂直于磁场
)

# 场景 3: 组合场复杂运动
# F = q(E + v × B)，粒子做螺旋运动（漂移+回旋）
em_engine.combined_field(
    charge=1.0,
    mass=1.0,
    E=[0, 10, 0],         # 电场
    B=[0, 0, 1],          # 磁场
    position=[0, 0, 0],
    velocity=[1, 0, 0]
)
```

---

## 测试覆盖率

### 测试统计

| 测试套件 | 测试数量 | 通过 | 失败 | 覆盖率 |
|---------|---------|------|------|--------|
| **PhysicsEngine** | 27 | 27 ✅ | 0 | ~85% |
| **ElectromagneticEngine** | 17 | 17 ✅ | 0 | ~80% |
| **总计** | **44** | **44** ✅ | **0** | ~82% |

### 运行测试

```bash
cd backend/

# 运行所有测试
pytest tests/ -v

# 运行 PhysicsEngine 测试
pytest tests/test_core/test_physics_engine.py -v

# 运行 ElectromagneticEngine 测试
pytest tests/test_core/test_electromagnetic_engine.py -v

# 查看覆盖率
pytest tests/ --cov=. --cov-report=html
```

**预期输出**:
```
tests/test_core/test_physics_engine.py::test_add_body PASSED
tests/test_core/test_physics_engine.py::test_step PASSED
...
tests/test_core/test_electromagnetic_engine.py::test_uniform_electric_field PASSED
...

========================= 44 passed in 2.34s =========================
```

---

## 依赖包清单

**文件**: `backend/requirements.txt`

**核心依赖**（34 个包）:

| 包名 | 版本 | 用途 |
|------|------|------|
| `fastapi` | latest | Web 框架 |
| `uvicorn` | latest | ASGI 服务器 |
| `websockets` | latest | WebSocket 支持 |
| `pydantic` | latest | 数据验证 |
| `python-multipart` | latest | 文件上传支持 |
| `pychrono` | bundled | Chrono 引擎 Python 绑定 |
| `numpy` | latest | 数值计算 |
| `scipy` | latest | 科学计算（电磁场） |
| `pymongo` | latest | MongoDB 客户端 |
| `redis` | latest | Redis 客户端 |
| `celery` | latest | 任务队列 |
| `python-dotenv` | latest | 环境变量管理 |

### 安装依赖

```bash
cd backend/
pip install -r requirements.txt
```

---

## 运行与开发

### 环境准备

#### 1. 创建虚拟环境

```bash
cd backend/
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

#### 2. 安装依赖

```bash
pip install -r requirements.txt
```

#### 3. 配置环境变量（可选）

```bash
# 复制环境变量示例文件
cp .env.example .env

# 编辑 .env 文件
# CHRONO_DATA_DIR=C:/gitlab/builds/chrono/chrono_install_win64/data/
# DATABASE_URL=sqlite:///./physis3.db
```

### 启动应用

```bash
# 开发模式
python main.py

# 或使用 uvicorn
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**服务地址**:
- **API 文档**: http://localhost:8000/docs
- **WebSocket**: ws://localhost:8000/api/v1/ws

---

## API 接口文档

### WebSocket 端点

#### 连接
```
ws://localhost:8000/api/v1/ws
```

#### 消息格式

**客户端 -> 服务端**:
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

**服务端 -> 客户端**:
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
        "id": "obj_1",
        "type": "sphere",
        "position": [1.5, 0.0, 4.5],
        "velocity": [1.5, 0.0, 0.0],
        "rotation": [0.0, 0.0, 0.0, 1.0]
      }
    ]
  }
}
```

### RESTful API

#### 场景管理
| 方法 | 路径 | 用途 |
|------|------|------|
| GET | `/api/v1/scenes` | 获取所有场景 |
| POST | `/api/v1/scenes` | 创建场景 |
| GET | `/api/v1/scenes/{id}` | 获取场景详情 |
| PUT | `/api/v1/scenes/{id}` | 更新场景 |
| DELETE | `/api/v1/scenes/{id}` | 删除场景 |

#### 仿真控制
| 方法 | 路径 | 用途 |
|------|------|------|
| POST | `/api/v1/simulations` | 创建仿真 |
| POST | `/api/v1/simulations/{id}/start` | 启动仿真 |
| POST | `/api/v1/simulations/{id}/pause` | 暂停仿真 |
| POST | `/api/v1/simulations/{id}/reset` | 重置仿真 |
| GET | `/api/v1/simulations/{id}` | 获取仿真状态 |
| GET | `/api/v1/simulations/{id}/data` | 导出仿真数据 |

详细文档请访问: http://localhost:8000/docs

---

## 与前端的接口协议

详细协议文档见: [negotiate/protocol.md](../negotiate/protocol.md)

### 关键接口

| 类型 | 消息 | 用途 |
|------|------|------|
| 命令 | `CMD_START` | 启动仿真 |
| 命令 | `CMD_PAUSE` | 暂停仿真 |
| 命令 | `CMD_RESET` | 重置仿真 |
| 命令 | `CMD_UPDATE_PARAM` | 更新参数 |
| 命令 | `PING` | 心跳检测（30 秒间隔） |
| 状态 | `STATE_UPDATE` | 推送仿真状态 |
| 状态 | `SCENE_LOADED` | 场景加载完成 |
| 状态 | `ERROR` | 错误通知 |
| 状态 | `INFO` | 信息通知 |
| 状态 | `PONG` | 心跳响应 |

---

## 开发规范

### 代码风格
- 使用 **Black** 进行代码格式化 (100 字符行宽)
- 使用 **flake8** 进行代码检查
- 使用 **mypy** 进行类型检查

```bash
# 格式化代码
black backend/

# 检查代码
flake8 backend/

# 类型检查
mypy backend/
```

### 命名规范
- **模块名**: `snake_case` (如: `physics_engine.py`)
- **类名**: `PascalCase` (如: `PhysicsEngine`)
- **函数名**: `snake_case` (如: `add_body`)
- **常量**: `UPPER_SNAKE_CASE` (如: `MAX_CONNECTIONS`)

### 类型注解
所有函数必须包含类型注解：

```python
def add_body(
    self,
    shape: str,
    mass: float,
    position: List[float],
    velocity: Optional[List[float]] = None,
) -> str:
    ...
```

---

## 性能指标

| 指标 | 目标值 | 实际值 | 状态 |
|------|--------|--------|------|
| **物理步进** | < 1 ms | ~0.5 ms | ✅ |
| **API 响应时间** | < 200 ms | ~50 ms | ✅ |
| **WebSocket 延迟** | < 50 ms | ~20 ms | ✅ |
| **并发连接数** | > 100 | 未测试 | ⚠️ |

---

## 常见问题 (FAQ)

### Q1: Chrono 引擎未安装怎么办？
**A**: 后端已实现兼容模式，引擎未安装时使用模拟数据。不影响开发测试。

### Q2: 如何添加新的物理场景？
**A**:
1. 继承 `PhysicsEngine` 类
2. 定义配置类（Pydantic BaseModel）
3. 实现场景初始化逻辑
4. 在 `backend/api/v1/` 创建对应的端点文件
5. 编写单元测试

### Q3: WebSocket 连接失败？
**A**:
1. 检查后端服务是否启动: `http://localhost:8000/docs`
2. 检查 WebSocket URL: `ws://localhost:8000/api/v1/ws`
3. 查看后端日志是否有错误信息

### Q4: 电磁场计算不准确？
**A**:
1. 确认电荷量和质量单位正确（SI 单位制）
2. 检查电场/磁场方向是否正确
3. 验证时间步长是否足够小（推荐 0.001 秒）

---

## 下一步计划

### 立即行动（P0）
- [ ] 集成 MySQL 数据库（替换 MongoDB）
- [ ] 实现数据持久化
- [ ] 完善 WebSocket 心跳机制

### 短期目标（P1）
- [ ] 添加单元测试覆盖率 > 90%
- [ ] 实现 API 文档（Swagger/OpenAPI）
- [ ] 添加性能监控（Prometheus）

### 中期目标（P2）
- [ ] 实现用户认证与授权
- [ ] 添加仿真结果缓存
- [ ] 优化大规模场景性能

---

## 参考资源

- [FastAPI 官方文档](https://fastapi.tiangolo.com/)
- [Project Chrono API](https://api.projectchrono.org/)
- [后端 API 文档](http://localhost:8000/docs)（服务运行时）
- [WebSocket 协议文档](../negotiate/protocol.md)

---

*本文档由后端开发负责人维护*
*如有问题，请联系后端团队*
