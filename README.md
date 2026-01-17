# Physis 3 物理仿真器

> 基于 Web 的高中物理教学平台，通过 3D 可视化和实时仿真帮助学生理解物理概念。

![Status](https://img.shields.io/badge/状态-活跃-success)
![Version](https://img.shields.io/badge/版本-v1.0.0-blue)
![License](https://img.shields.io/badge/许可-MIT-green)

---

## 项目简介

Physis 3 是一个功能完整的物理仿真系统，支持多种物理运动的 3D 可视化和实时交互。系统采用前后端分离架构，前端使用 React 19 + Three.js，后端使用 FastAPI + Project Chrono 物理引擎。

### 核心特性

- 🎯 **19 个物理场景预设** - 覆盖力学、电磁学等多个领域
- 🌐 **零部署架构** - 纯前端 + 后端，无需额外服务器
- 📊 **实时数据可视化** - 图表、轨迹线、向量显示
- 🔧 **实时参数调节** - 滑块 + 数值输入，即时反馈
- 📚 **多文档界面 (MDI)** - 支持同时展示多个物理实验
- 🔄 **WebSocket 实时通信** - 双向数据推送，延迟 < 50ms

### 支持的物理场景

| 类别 | 场景 | 状态 |
|------|------|------|
| **力学** | 匀速/匀变速直线运动 | ✅ |
| **力学** | 抛体运动 | ✅ |
| **力学** | 圆周运动 | ✅ |
| **力学** | 简谐运动 | ✅ |
| **电磁学** | 洛伦兹力 - 回旋运动 | ✅ |
| **碰撞** | 弹性/非弹性碰撞 | ✅ |

---

## 技术栈

### 前端
- **框架**: React 19.3.0 + TypeScript 5.9.3
- **构建**: Vite 7.2.5
- **3D 渲染**: Three.js 0.170.0 + React Three Fiber 8.17.10
- **状态管理**: Zustand 5.0.2
- **图表**: Recharts 2.15.0
- **样式**: Tailwind CSS 3.4.17

### 后端
- **框架**: FastAPI (Python 3.13+)
- **物理引擎**: Project Chrono (C++ + Python 绑定)
- **WebSocket**: 原生实现，支持心跳和自动重连
- **测试**: pytest + 219 个测试用例

### 通信
- **实时通信**: WebSocket (RFC 6455)
- **API**: RESTful (FastAPI 自动生成)
- **数据格式**: JSON

---

## 快速开始

### 环境要求

- **Node.js**: >= 18.0.0
- **Python**: >= 3.10
- **Git**: 最新版本

### 1. 克隆项目

```bash
git clone <repository-url>
cd physis3
```

### 2. 安装依赖

```bash
# 前端依赖
cd frontend
npm install

# 后端依赖
cd ../backend
python -m venv venv
venv\Scripts\activate     # Windows
source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
```

### 3. 配置 Chrono 数据路径

```bash
# Windows
set CHRONO_DATA_DIR=C:/path/to/chrono/data

# Linux/Mac
export CHRONO_DATA_DIR=/path/to/chrono/data
```

### 4. 启动服务

**启动后端**（终端 1）:
```bash
cd backend
python main.py
# 服务运行在 http://localhost:8000
```

**启动前端**（终端 2）:
```bash
cd frontend
npm run dev
# 服务运行在 http://localhost:5173
```

### 5. 访问应用

打开浏览器访问: http://localhost:5173

---

## 项目结构

```
physis3/
├── frontend/              # 前端项目
│   ├── src/
│   │   ├── components/    # React 组件
│   │   ├── features/      # 功能模块
│   │   ├── services/      # WebSocket 服务
│   │   ├── store/         # Zustand 状态管理
│   │   └── utils/         # 工具函数
│   ├── e2e/               # E2E 测试 (Playwright)
│   └── package.json
├── backend/               # 后端项目
│   ├── api/v1/            # API 端点
│   ├── core/              # 核心业务逻辑
│   ├── tests/             # 单元测试 (219 个测试)
│   └── main.py            # 应用入口
├── negotiate/             # 前后端接口协商
│   ├── protocol.md        # WebSocket 协议
│   ├── types.ts           # TypeScript 类型
│   └── schemas.py         # Python Pydantic 模型
├── chrono/                # Chrono 物理引擎
│   ├── bin/pychrono/      # Python 绑定
│   └── data/              # 数据文件
└── README.md
```

---

## 开发指南

### 运行测试

**前端测试**:
```bash
cd frontend

# 单元测试
npm run test

# E2E 测试
npm run test:e2e

# 类型检查
npx tsc --noEmit

# 代码检查
npm run lint
```

**后端测试**:
```bash
cd backend

# 运行所有测试
pytest

# 运行特定测试
pytest tests/test_circular_motion_api.py

# 查看覆盖率
pytest --cov=. --cov-report=html
```

### 代码规范

- **前端**: ESLint + TypeScript
- **后端**: Black + isort + mypy
- **提交**: Conventional Commits

### 添加新的物理场景

1. 在 `backend/core/physics` 中定义场景物理
2. 在 `backend/api/v1/scenes.py` 中添加 API 端点
3. 在 `negotiate/types.ts` 中添加类型定义
4. 在 `frontend/src/features/simulation/SceneSelector.tsx` 中添加场景选项

---

## API 文档

### RESTful API

启动后端后访问: http://localhost:8000/docs

自动生成的 API 文档（Swagger UI）。

### WebSocket 协议

详见: `negotiate/protocol.md`

**连接**: `ws://localhost:8000/api/v1/ws`

**消息格式**:
```json
{
  "type": "MESSAGE_TYPE",
  "timestamp": 1735300800123,
  "payload": { ... }
}
```

---

## 性能指标

| 指标 | 目标值 | 实际值 |
|------|--------|--------|
| 3D 渲染帧率 | > 60 FPS | ~60 FPS |
| 物理仿真步长 | < 1 ms | 0.5 ms |
| WebSocket 延迟 | < 50 ms | ~20 ms |
| API 响应时间 | < 200 ms | ~50 ms |

---

## 常见问题

### Q: Chrono 数据路径配置错误？

**A**: 确保 `CHRONO_DATA_DIR` 环境变量指向正确的 Chrono 数据目录。

### Q: WebSocket 连接失败？

**A**: 检查后端是否启动，端口 8000 是否被占用。

### Q: 前端构建失败？

**A**: 删除 `node_modules` 和 `package-lock.json`，重新运行 `npm install`。

---

## 贡献指南

我们欢迎贡献！请查看 `CONTRIBUTING.md` 了解详情。

### 开发流程

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'feat: Add AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

---

## 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 联系方式

- **项目主页**: [GitHub Repository](#)
- **问题反馈**: [GitHub Issues](#)
- **邮箱**: physis3@example.com

---

## 致谢

- [Project Chrono](https://projectchrono.org/) - 物理仿真引擎
- [Three.js](https://threejs.org/) - 3D 渲染库
- [FastAPI](https://fastapi.tiangolo.com/) - 现代 Web 框架
- [React](https://react.dev/) - UI 框架

---

**最后更新**: 2026-01-09
**版本**: v1.0.0
**维护者**: Physis 3 Team
