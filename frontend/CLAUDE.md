# Frontend 模块 - 前端表现层

> [← 返回根目录](../CLAUDE.md)
>
> **状态**: ✅ P0-P3 核心功能已全部完成！
> **完成度**: 95%
> **最后更新**: 2026-01-09 (迭代 #26)

---

## 📋 模块概述

**Frontend** 是 Physis 3 的前端表现层，负责用户界面、3D 渲染、交互控制和实时通信。

### 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| **React** | 19.3.0 | UI 框架 |
| **TypeScript** | 5.9.3 | 类型安全 |
| **Vite** | 7.2.5 | 构建工具 |
| **Three.js** | 0.170.0 | 3D 渲染 |
| **React Three Fiber** | 8.17.10 | React + Three.js 集成 |
| **Zustand** | 5.0.2 | 状态管理 |
| **Recharts** | 2.15.0 | 数据可视化 |
| **Tailwind CSS** | 3.4.17 | 样式框架 |

---

## 📁 目录结构

```
frontend/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   └── AppShell.tsx          # 应用主框架 ✅
│   │   └── ui/                       # Shadcn UI 组件 (待添加)
│   ├── features/
│   │   ├── viewport/
│   │   │   └── Viewport3D.tsx        # Three.js 3D 渲染 ✅
│   │   └── simulation/
│   │       ├── SceneSelector.tsx     # 场景选择器 ✅
│   │       ├── ControlPanel.tsx      # 仿真控制面板 ✅
│   │       ├── DataChart.tsx         # 实时数据图表 ✅
│   │       └── SimulationConnection.tsx  # WebSocket 连接管理 ✅
│   ├── services/
│   │   └── WebSocketService.ts       # WebSocket 客户端 ✅
│   ├── store/
│   │   └── useSimulationStore.ts     # Zustand 状态管理 ✅
│   ├── types/                        # 类型定义 (使用 negotiate/types.ts)
│   ├── utils/                        # 工具函数 (待添加)
│   ├── App.tsx                       # 应用入口 ✅
│   ├── main.tsx                      # 主入口 ✅
│   └── index.css                     # 全局样式 ✅
├── public/                           # 静态资源
├── index.html                        # HTML 模板 ✅
├── package.json                      # 依赖配置 ✅
├── vite.config.ts                    # Vite 配置 ✅
├── tsconfig.json                     # TypeScript 配置 ✅
├── tailwind.config.js                # Tailwind 配置 ✅
└── postcss.config.js                 # PostCSS 配置 ✅
```

---

## ✅ 已完成组件

### 核心组件 (7/7)

| 组件 | 文件 | 状态 | 功能 |
|------|------|------|------|
| **AppShell** | `components/layout/AppShell.tsx` | ✅ | 应用主框架，布局容器 |
| **Viewport3D** | `features/viewport/Viewport3D.tsx` | ✅ | Three.js 3D 渲染视口 |
| **WebSocketService** | `services/WebSocketService.ts` | ✅ | WebSocket 客户端服务 |
| **ControlPanel** | `features/simulation/ControlPanel.tsx` | ✅ | 仿真控制面板 |
| **SceneSelector** | `features/simulation/SceneSelector.tsx` | ✅ | 场景选择器 |
| **DataChart** | `features/simulation/DataChart.tsx` | ✅ | 实时数据图表 |
| **SimulationConnection** | `features/simulation/SimulationConnection.tsx` | ✅ | WebSocket 连接状态 |

---

## 🎨 设计风格 - Physics Zen

### 玻璃拟态 (Glassmorphism)

```css
/* 玻璃拟态效果 */
.glass {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

/* 深色玻璃拟态 */
.glass-dark {
  background: rgba(17, 24, 39, 0.8);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
```

### 色彩系统

```css
--primary-500: #6366F1;   /* 主色（Indigo） */
--success-500: #10B981;   /* 绿色 - 运行正常 */
--warning-500: #F59E0B;   /* 橙色 - 警告 */
--error-500: #EF4444;     /* 红色 - 错误 */
```

### 布局结构

```
┌─────────────────────────────────────────────────────┐
│  顶部工具栏 (Toolbar)                                 │
│  [Logo] [播放/暂停/重置] [时间显示]           [连接状态] │
├──────┬────────────────────────────────────────┬───────┤
│      │                                         │       │
│ 左侧 │           中间 3D 视口                   │ 右侧  │
│ 场景 │         (Viewport3D)                    │ 控制面板 │
│ 选择器│                                         │       │
│      │                                         │       │
│      │                                         │ 数据图表 │
│      │                                         │       │
└──────┴────────────────────────────────────────┴───────┘
```

---

## 🔌 WebSocket 集成

### 连接管理

```typescript
import { getWebSocketService } from '@/services/WebSocketService';

// 获取 WebSocket 服务单例
const wsService = getWebSocketService();

// 连接
wsService.connect();

// 订阅消息
const unsubscribe = wsService.on(MessageType.STATE_UPDATE, (message) => {
  console.log('状态更新:', message.payload);
});

// 发送消息
wsService.send({
  type: MessageType.CMD_START,
  timestamp: Date.now(),
  payload: {
    simulation_id: 'sim_123',
    scene_id: 'uniform_motion_basic',
  },
});

// 取消订阅
unsubscribe();
```

### 消息类型

- `CMD_START` - 启动仿真
- `CMD_PAUSE` - 暂停仿真
- `CMD_RESET` - 重置仿真
- `CMD_UPDATE_PARAM` - 更新参数
- `PING/PONG` - 心跳检测
- `STATE_UPDATE` - 状态更新推送
- `SCENE_LOADED` - 场景加载完成
- `ERROR/INFO` - 错误/信息通知

---

## 🎯 状态管理 (Zustand)

### useSimulationStore

```typescript
import { useSimulationStore } from '@/store/useSimulationStore';

function MyComponent() {
  const {
    status,
    currentTime,
    bodies,
    isPlaying,
    setStatus,
    setIsPlaying,
  } = useSimulationStore();

  return (
    <div>
      <p>状态: {status}</p>
      <p>时间: {currentTime}s</p>
      <button onClick={() => setIsPlaying(!isPlaying)}>
        {isPlaying ? '暂停' : '播放'}
      </button>
    </div>
  );
}
```

### Store 状态

| 状态 | 类型 | 说明 |
|------|------|------|
| `status` | `SimulationStatus` | 仿真状态 |
| `simulationId` | `string \| null` | 仿真 ID |
| `sceneId` | `string \| null` | 场景 ID |
| `currentTime` | `number` | 当前仿真时间 |
| `bodies` | `Record<string, BodyState>` | 物体状态 |
| `connected` | `boolean` | WebSocket 连接状态 |
| `isPlaying` | `boolean` | 是否正在播放 |
| `timeStep` | `number` | 时间步长 |
| `playbackSpeed` | `number` | 播放速度 |

---

## 🖥️ Three.js 集成

### Viewport3D 组件

```typescript
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';

function Viewport3D() {
  return (
    <Canvas shadows camera={{ position: [5, 5, 5] }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} castShadow />
      <Grid args={[20, 20]} />
      <OrbitControls enableDamping dampingFactor={0.05} />
      {/* 物体 */}
    </Canvas>
  );
}
```

### 性能优化

**已实现的优化**:
- ✅ 增强版性能监控组件 (PerformanceMonitor)
  - 实时 FPS 监控
  - 帧时间追踪（最近 60 帧平均值）
  - 可视化性能条（颜色编码状态）
  - 可折叠面板设计
- ✅ Canvas 渲染优化
  - 禁用抗锯齿 (antialias: false)
  - 限制 DPI 范围 [1, 1.5]
  - 高性能模式 (powerPreference: 'high-performance')
  - 禁用模板缓冲 (stencil: false)
  - 性能自适应 (performance: { min: 0.5 })
- ✅ InstancedMesh 实例化渲染
  - 批量渲染相同类型物体（球体、立方体、圆柱体）
  - 减少绘制调用 (Draw Call)
  - 支持每个物体独立的位置、旋转、颜色
  - 自动按类型分组优化
- ✅ LOD (Level of Detail) 细节层次技术
  - 根据与相机距离自动调整几何体细节
  - 三个距离级别：近距离（32 分段）、中距离（16 分段）、远距离（8 分段）
  - LODInstancedSpheres 组件结合实例化渲染
  - 自动监听相机移动并更新细节级别
  - 远处物体减少 87.5% 的三角形数量

**性能优化效果**:
- InstancedMesh: N 个物体从 N 次 Draw Call 减少到 3 次
- LOD: 远处物体三角形数量减少 87.5%（32x32 → 8x8）
- 两者结合：大规模场景性能提升显著

**待实现的优化**:
- [ ] 目标帧率: > 60 FPS

---

## 📊 数据可视化

### Recharts 集成

```typescript
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

function PositionChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="time" />
        <YAxis />
        <Tooltip />
        <Line type="monotone" dataKey="x" stroke="#6366f1" />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

---

## 🚀 运行与开发

### 安装依赖

```bash
cd frontend/
npm install
```

### 开发模式

```bash
npm run dev
```

访问: `http://localhost:5173`

### 生产构建

```bash
npm run build
```

### 代码检查

```bash
npm run lint
```

---

## ⏳ 待完成功能

### UI 组件

#### 已完成组件
- ✅ Toast 通知组件 (`components/ui/toast/Toast.tsx`)
- ✅ Modal 对话框组件 (`components/ui/modal/Modal.tsx`)
- ✅ Tooltip 提示组件 (`components/ui/tooltip/Tooltip.tsx`)
- ✅ FloatPanel 浮动面板组件 (`components/ui/panel/FloatPanel.tsx`)
- ✅ Slider 滑块组件 (`components/ui/slider/Slider.tsx`) - 新增
  - 双向绑定（滑块 + 输入框）
  - 渐变色进度条
  - 当前值指示器
  - 支持单位显示
- ✅ Switch 开关组件 (`components/ui/switch/Switch.tsx`) - 新增
  - 4 种主题颜色
  - 3 种尺寸
  - 状态文本支持
  - 键盘导航
- ✅ Button 按钮组件 (`components/ui/button/Button.tsx`) - 新增
  - 6 种样式变体
  - 加载状态
  - 图标支持
  - 按钮组支持

#### 待实现组件
- [ ] Shadcn UI 组件库集成
- [ ] 更多输入组件（下拉选择、日期选择等）

### 3D 视口增强

#### 已完成功能
- ✅ 3D 渲染视口 (Viewport3D.tsx)
- ✅ 轨迹线绘制
- ✅ 性能监控系统
- ✅ InstancedMesh 实例化渲染
- ✅ LOD 细节层次技术
- ✅ 截图功能 (`hooks/useScreenshot.ts`)
  - Canvas 截图支持
  - Three.js 渲染器截图
  - 多格式支持（PNG、JPEG、WebP）
  - 自动下载功能
- ✅ 向量可视化 (`components/visualization/VectorVisualization.tsx`)
  - 力向量（红色）
  - 速度向量（绿色）
  - 加速度向量（橙色）
  - 标签显示
- ✅ 增强版数据图表 (`components/charts/EnhancedDataChart.tsx`) - 新增
  - 加速度图表（ax、ay、az）
  - 能量图表（动能、势能、总能量）
  - 多物体选择
  - CSV 导出功能
  - 统计信息面板
- ✅ 视口增强组件 (`components/viewport/ViewportEnhancements.tsx`) - 新增
  - 彩色坐标轴（X-红、Y-绿、Z-蓝）
  - 可配置网格（大小、分段、类型）
  - 环境光照支持
  - 实时设置面板

#### 待实现功能
- [ ] 多物体渲染优化（已完成基础，待增强）

### 交互增强

#### 已完成功能
- ✅ 参数联动更新 (`hooks/useParameterSync.ts`) - 新增
  - `useParameterSync` - 通用参数同步 Hook
  - `useParameterSyncForBody` - 单物体参数同步 Hook
  - `useParameterChangeListener` - 参数变化监听器
  - 防抖处理（100ms 默认延迟）
  - 自动 WebSocket 通信集成
  - 连接状态监控

#### 待实现功能
- [ ] 拖拽创建物体
- [ ] 点击选择物体
- [ ] 右键上下文菜单
- [ ] 快捷键支持（测量工具已有示例）

### 测量工具 ✅

#### 已完成功能
- ✅ 距离测量（2 点间直线距离）
- ✅ 角度测量（3 点间角度，第 1 点为顶点）
- ✅ 速度测量（基于时间的位置变化）
- ✅ 测量可视化（标记、线条、标签）
- ✅ 测量控制面板（FloatPanel 集成）
- ✅ 测量结果导出（JSON/CSV 格式）
- ✅ 快捷键支持（D/A/V 切换模式）

#### 测量工具 API
```typescript
import { useMeasurementTool } from '@/hooks';
import { MeasurementOverlay, MeasurementPanel } from '@/components/measurement';

function MeasurementExample() {
  const measurementTool = useMeasurementTool({
    enabled: true,
    autoClear: false,
  });

  const handleSceneClick = (event: any) => {
    if (!measurementTool.isMeasuring) return;
    const point = event.point;
    if (point) {
      measurementTool.addPoint(point);
    }
  };

  return (
    <Canvas onClick={handleSceneClick}>
      <MeasurementOverlay measurements={measurementTool.measurements} />
      <MeasurementPanel
        activeType={measurementTool.activeType}
        measurements={measurementTool.measurements}
        isMeasuring={measurementTool.isMeasuring}
        onStartMeasurement={measurementTool.startMeasurement}
        onCancelMeasurement={measurementTool.cancelMeasurement}
        onClearMeasurements={measurementTool.clearMeasurements}
        onDeleteMeasurement={measurementTool.deleteMeasurement}
      />
    </Canvas>
  );
}
```

#### 测量类型说明
- **距离测量**: 点击 2 个点，显示直线距离（单位：米，精确到 0.01）
- **角度测量**: 点击 3 个点（第 1 个为顶点），显示角度（单位：度/弧度）
- **速度测量**: 自动跟踪物体位置变化，计算速度（单位：米/秒）

---

## 🔧 P2 优化任务 ✅

### 用户设置管理 ✅
#### 已完成功能
- ✅ **useSettings Hook** (`hooks/useSettings.ts`) - 新增
  - 主题设置（mode、primaryColor、fontSize、animations）
  - 仿真设置（timeStep、playbackSpeed、autoStart、showVectors、showTrails）
  - 视口设置（showAxes、showGrid、gridSize、cameraPosition）
  - 数据设置（sampleRate、maxDataPoints、autoExport、exportFormat）
  - localStorage 持久化
  - 设置导入/导出（JSON 格式）
  - 分类重置功能
- ✅ **快捷 Hooks** - 新增
  - `useThemeSettings` - 主题设置快捷 Hook
  - `useSimulationSettings` - 仿真设置快捷 Hook
  - `useViewportSettings` - 视口设置快捷 Hook
  - `useDataSettings` - 数据设置快捷 Hook

### 请求限流 ✅
#### 已完成功能
- ✅ **useThrottle Hook** (`hooks/useRateLimit.ts`) - 新增
  - 节流功能（固定时间窗口内只执行一次）
  - 待执行状态跟踪
  - 取消待执行调用
- ✅ **useDebounceFn Hook** (`hooks/useRateLimit.ts`) - 新增
  - 防抖功能（延迟执行，重新计时）
  - 立即执行
  - 取消待执行调用
- ✅ **TokenBucket** - 令牌桶限流器类 - 新增
  - 可配置容量和填充速率
  - 等待令牌功能
  - 适用于突发流量控制
- ✅ **useTokenBucket Hook** (`hooks/useRateLimit.ts`) - 新增
  - 令牌桶限流器 Hook 封装
- ✅ **SlidingWindow** - 滑动窗口限流器类 - 新增
  - 可配置窗口大小和最大请求数
  - 获取等待时间功能
  - 适用于精确速率控制
- ✅ **useSlidingWindow Hook** (`hooks/useRateLimit.ts`) - 新增
  - 滑动窗口限流器 Hook 封装
- ✅ **WebSocketRateLimiter** - WebSocket 消息限流器 - 新增
  - 支持令牌桶和滑动窗口两种策略
  - 防止消息发送过快

### 断线重连机制 ✅
#### 已完成功能
- ✅ **ReconnectionStrategy** (`utils/reconnectionStrategy.ts`) - 新增
  - 4 种重连策略：固定延迟、指数退避、线性退避、抖动
  - 可配置最大重连次数、初始延迟、最大延迟
  - 重连事件监听（onAttempt、onSuccess、onFailed）
  - 重连状态跟踪
- ✅ **预设策略** - 新增
  - `getFastReconnectConfig()` - 快速重连（内网环境）
  - `getStandardReconnectConfig()` - 标准重连（公网环境）
  - `getConservativeReconnectConfig()` - 保守重连（不稳定网络）
- ✅ **EnhancedWebSocketService** (`services/EnhancedWebSocketService.ts`) - 新增
  - 集成可配置重连策略
  - 优先级消息队列（MessagePriority: LOW/NORMAL/HIGH/CRITICAL）
  - 消息持久化（localStorage）
  - WebSocket 限流器集成
  - 重连事件订阅（onReconnecting）

### 消息队列增强 ✅
#### 已完成功能
- ✅ **优先级消息队列** (`EnhancedWebSocketService.ts`) - 新增
  - 4 级优先级（LOW/NORMAL/HIGH/CRITICAL）
  - 自动排序（高优先级在前）
  - LRU 淘汰策略
- ✅ **消息持久化** (`EnhancedWebSocketService.ts`) - 新增
  - localStorage 持久化
  - 自动保存/加载队列
  - 连接成功后自动发送

### 数据查询优化 ✅
#### 已完成功能
- ✅ **DataCache** (`hooks/useDataCache.ts`) - 新增
  - 内存缓存（快速访问）
  - localStorage 持久化
  - TTL 过期时间
  - LRU 淘汰策略
  - 缓存统计（命中率、内存使用）
- ✅ **useDataCache Hook** (`hooks/useDataCache.ts`) - 新增
  - 数据缓存 Hook 封装
  - 自动过期清理
- ✅ **useCachedFetch Hook** (`hooks/useDataCache.ts`) - 新增
  - 带缓存的 fetch Hook
  - 自动缓存管理
  - 强制刷新支持
- ✅ **usePagination Hook** (`hooks/usePagination.ts`) - 新增
  - 分页加载
  - 无限滚动支持
  - 预加载下一页
  - 分页状态管理
- ✅ **useInfiniteScroll Hook** (`hooks/usePagination.ts`) - 新增
  - 简化版无限滚动 Hook
  - 自动加载更多
  - 可配置预加载阈值

---

## 🚀 P3 扩展功能

### MDI 多文档界面 ✅

#### 已完成功能
- ✅ **useMDIManager Hook** (`hooks/useMDIManager.ts`) - 新增
  - 场景窗口创建、切换、关闭
  - 窗口布局管理（平铺、层叠、垂直/水平分栏、网格）
  - 窗口状态同步
  - z-index 管理（自动置顶）
- ✅ **useMultiSceneSync Hook** (`hooks/useMultiSceneSync.ts`) - 新增
  - 多场景同步控制（播放状态、时间步长、参数变化）
  - 主从窗口管理
  - 同步事件系统
  - 播放状态映射
- ✅ **SceneWindow 组件** (`components/mdi/SceneWindow.tsx`) - 新增
  - 窗口拖拽（标题栏拖动）
  - 窗口调整大小（8 个方向调整手柄）
  - 最小化/最大化/关闭
  - 活动状态指示
  - 玻璃拟态设计
- ✅ **MDIContainer 组件** (`components/mdi/MDIContainer.tsx`) - 新增
  - 窗口工具栏（新建、布局切换、关闭全部）
  - 窗口视口（窗口容器）
  - 最小化窗口栏
  - 空状态提示
- ✅ **SyncControlPanel 组件** (`components/mdi/SyncControlPanel.tsx`) - 新增
  - 同步选项切换（播放、步长、参数）
  - 主窗口选择器
  - 同步状态显示
  - 事件日志（实时显示同步操作）

#### MDI 功能 API

**基础用法**:
```typescript
import { MDIContainer } from '@/components/mdi';

function App() {
  return (
    <MDIContainer
      defaultWindows={[
        {
          id: 'window_1',
          title: '匀速直线运动',
          sceneId: 'uniform_motion_basic',
          position: { x: 50, y: 50 },
          size: { width: 600, height: 400 },
        },
      ]}
      style={{ height: '600px' }}
    />
  );
}
```

**窗口管理器**:
```typescript
import { useMDIManager } from '@/hooks';

function WindowManager() {
  const {
    windows,
    activeWindowId,
    createWindow,
    closeWindow,
    activateWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    updateWindowPosition,
    updateWindowSize,
    setLayout,
    tileWindows,
    cascadeWindows,
    gridWindows,
  } = useMDIManager();

  // 创建新窗口
  const handleCreate = () => {
    createWindow({
      id: `window_${Date.now()}`,
      title: '抛体运动',
      sceneId: 'projectile_motion_basic',
      position: { x: 100, y: 100 },
      size: { width: 600, height: 400 },
    });
  };

  // 切换到水平平铺布局
  const handleTileHorizontal = () => {
    setLayout(WindowLayout.TILE_HORIZONTAL);
  };

  return <div>...</div>;
}
```

**多场景同步控制**:
```typescript
import { useMultiSceneSync } from '@/hooks';

function SyncControl() {
  const {
    syncConfig,
    masterWindowId,
    updateSyncConfig,
    setMasterWindow,
    syncPlaybackState,
    syncTimeStep,
    syncParameterChange,
  } = useMultiSceneSync(windows, {
    syncPlayback: true,
    syncTimeStep: true,
    syncParameters: true,
  });

  // 同步播放状态
  const handlePlayPause = (windowId: string) => {
    syncPlaybackState(windowId, {
      isPlaying: true,
      currentTime: 0,
      timeStep: 0.01,
      playbackSpeed: 1,
    });
  };

  return <div>...</div>;
}
```

#### 窗口布局模式

| 模式 | 说明 | 使用场景 |
|------|------|----------|
| **CASCADE** | 层叠窗口 | 多窗口对比查看 |
| **TILE_HORIZONTAL** | 水平平铺 | 左右对比 |
| **TILE_VERTICAL** | 垂直平铺 | 上下对比 |
| **GRID** | 网格布局 | 多窗口同时查看 |

#### 同步功能

| 同步类型 | 说明 | 适用场景 |
|----------|------|----------|
| **播放同步** | 同步播放/暂停和时间 | 对比不同参数下的运动 |
| **步长同步** | 同步时间步长 | 保证仿真精度一致 |
| **参数同步** | 同步参数变化 | 多窗口展示不同视角 |

### 自定义场景编辑器 ✅

#### 已完成功能
- ✅ **useSceneEditor Hook** (`hooks/useSceneEditor.ts`) - 新增
  - 物体创建（6 种类型：球体、立方体、圆柱体、平面、圆锥体、圆环）
  - 物体选择和操作
  - 参数编辑（变换、物理属性、颜色）
  - 场景保存和加载（JSON 格式）
  - localStorage 持久化
  - 撤销/重做（最多 50 条历史记录）
- ✅ **ObjectToolbar 组件** (`components/sceneEditor/ObjectToolbar.tsx`) - 新增
  - 编辑模式切换（选择、创建、平移、旋转、缩放）
  - 物体类型选择
  - 实时模式提示
- ✅ **PropertiesPanel 组件** (`components/sceneEditor/PropertiesPanel.tsx`) - 新增
  - 变换属性编辑（位置、旋转、缩放）
  - 物理属性编辑（质量、弹性系数、摩擦系数）
  - 外观属性编辑（预设颜色、自定义颜色）
  - 物体操作按钮（显示/隐藏、锁定/解锁、复制、删除）
- ✅ **SceneObjectRenderer 组件** (`components/sceneEditor/SceneObjectRenderer.tsx`) - 新增
  - Three.js 物体渲染
  - 选中状态可视化（包围盒、方向指示器）
  - TransformControls 集成（拖拽变换）
- ✅ **SceneEditor 组件** (`components/sceneEditor/SceneEditor.tsx`) - 新增
  - 完整的场景编辑器界面
  - 3D 视口 + 工具栏 + 属性面板 + 物体列表
  - 撤销/重做按钮
  - 导入/导出场景

#### 场景编辑器 API

**基础用法**:
```typescript
import { SceneEditor } from '@/components/sceneEditor';

function App() {
  return (
    <SceneEditor
      style={{ height: '100vh' }}
    />
  );
}
```

**场景编辑器 Hook**:
```typescript
import { useSceneEditor, ObjectType, EditMode } from '@/hooks';

const {
  sceneData,
  selectedObjectId,
  editMode,
  createObject,
  selectObject,
  deleteObject,
  updateObjectTransform,
  undo,
  redo,
  canUndo,
  canRedo,
  setEditMode,
} = useSceneEditor();

// 创建球体
const sphereId = createObject(ObjectType.SPHERE, [0, 1, 0]);

// 选择物体
selectObject(sphereId);

// 更新位置
updateObjectTransform(sphereId, {
  position: [1, 2, 3],
});

// 撤销
if (canUndo) undo();
```

#### 物体类型

| 类型 | 图标 | 说明 | 几何体 |
|------|------|------|--------|
| **SPHERE** | ⚪ | 球体 | SphereGeometry |
| **BOX** | ⬜ | 立方体 | BoxGeometry |
| **CYLINDER** | 🔷 | 圆柱体 | CylinderGeometry |
| **PLANE** | ▬ | 平面 | PlaneGeometry |
| **CONE** | 🔺 | 圆锥体 | ConeGeometry |
| **TORUS** | ⭕ | 圆环 | TorusGeometry |

#### 编辑模式

| 模式 | 图标 | 说明 |
|------|------|------|
| **SELECT** | 👆 | 选择物体 |
| **CREATE** | ➕ | 创建物体 |
| **TRANSLATE** | ✥ | 平移物体 |
| **ROTATE** | 🔄 | 旋转物体 |
| **SCALE** | ⤢ | 缩放物体 |

#### 场景数据格式

```typescript
interface SceneData {
  id: string;
  name: string;
  description?: string;
  objects: SceneObject[];
  environment: {
    gravity: [number, number, number];
    groundEnabled: boolean;
    groundLevel: number;
  };
  createdAt: number;
  updatedAt: number;
}

interface SceneObject {
  id: string;
  name: string;
  type: ObjectType;
  transform: Transform;
  physics: PhysicsProperties;
  color: string;
  isSelected: boolean;
  isVisible: boolean;
  isLocked: boolean;
  createdAt: number;
}
```

### 场景录制与回放 ✅

#### 已完成功能
- ✅ **useSceneRecorder Hook** (`hooks/useSceneRecorder.ts`) - 新增
  - 录制控制（开始、暂停、停止）
  - 关键帧系统（自动捕获场景状态）
  - 回放控制（播放、暂停、停止、跳转）
  - 状态插值（线性、球面线性插值）
  - 数据管理（导出、导入、删除录制）
  - 播放速度控制（0.25x - 2.0x）
  - 循环播放模式
- ✅ **RecordingControlPanel 组件** (`components/recording/RecordingControlPanel.tsx`) - 新增
  - 录制控制按钮（开始、暂停、停止）
  - 实时统计（录制时长、关键帧数量）
  - 录制配置（采样间隔、是否记录速度）
  - 导出/保存功能
- ✅ **PlaybackControlPanel 组件** (`components/recording/PlaybackControlPanel.tsx`) - 新增
  - 播放控制（播放、暂停、停止）
  - 可拖动时间轴
  - 7 种播放速度（0.25x, 0.5x, 0.75x, 1x, 1.25x, 1.5x, 2x）
  - 循环播放开关
  - 时间显示（当前时间/总时长）
- ✅ **RecordingTimeline 组件** (`components/recording/RecordingTimeline.tsx`) - 新增
  - 可视化时间轴
  - 关键帧标记显示
  - 播放进度指示器
  - 点击跳转功能
  - 悬停提示（关键帧时间戳）

#### 录制回放 API

**基础用法**:
```typescript
import { SceneRecorder } from '@/components/recording';

function App() {
  return (
    <SceneRecorder
      sampleInterval={16} // 60 FPS
      recordVelocity={true}
      style={{ height: '100vh' }}
    />
  );
}
```

**录制器 Hook**:
```typescript
import { useSceneRecorder, RecordingStatus } from '@/hooks';

const {
  recordingStatus,      // 录制状态
  playbackState,        // 播放状态
  recordingData,        // 录制数据
  currentTime,          // 当前时间
  duration,             // 总时长
  keyframeCount,        // 关键帧数量
  startRecording,       // 开始录制
  pauseRecording,       // 暂停录制
  stopRecording,        // 停止录制
  startPlayback,        // 开始回放
  pausePlayback,        // 暂停回放
  stopPlayback,         // 停止回放
  seekTo,               // 跳转到指定时间
  setPlaybackSpeed,     // 设置播放速度
  toggleLoop,           // 切换循环播放
  exportRecording,      // 导出录制数据
  importRecording,      // 导入录制数据
  deleteRecording,      // 删除录制
} = useSceneRecorder({
  sampleInterval: 16,
  recordVelocity: true,
  autoSave: true,
});

// 开始录制
startRecording('我的仿真实验');

// 播放
startPlayback();

// 设置 2 倍速
setPlaybackSpeed(2.0);

// 跳转到 5 秒
seekTo(5000);

// 导出
exportRecording();
```

#### 关键帧数据格式

```typescript
interface Keyframe {
  id: string;
  timestamp: number;              // 时间戳（毫秒）
  objectStates: Record<string, ObjectState>;
  recordedAt: number;             // 录制时间
}

interface ObjectState {
  transform: {
    position: [number, number, number];
    rotation: [number, number, number];
    scale: [number, number, number];
  };
  velocity?: [number, number, number];
  acceleration?: [number, number, number];
}

interface RecordingData {
  id: string;
  name: string;
  keyframes: Keyframe[];
  duration: number;
  createdAt: number;
  config: RecordingConfig;
}
```

#### 插值算法

| 算法 | 适用场景 | 说明 |
|------|----------|------|
| **线性插值 (LERP)** | 位置、缩放 | 匀速变化 |
| **球面线性插值 (SLERP)** | 旋转（四元数） | 平滑旋转 |

### 电磁学扩展 ✅

#### 已完成功能
- ✅ **useElectromagneticField Hook** (`hooks/useElectromagneticField.ts`) - 新增
  - 时变场系统（正弦、余弦、恒定、线性、指数衰减函数）
  - 电场计算（点电荷电场、时变电场）
  - 磁场计算（无限长直导线磁场、时变磁场）
  - 洛伦兹力计算（F = q(E + v × B)）
  - 电磁感应计算（法拉第定律、楞次定律）
  - 磁通量计算（Φ = B·A）
  - 物理常数库（库仑常数、真空磁导率、电子电荷/质量）
- ✅ **ElectricFieldLines 组件** (`components/electromagnetic/ElectricFieldLines.tsx`) - 新增
  - 电场线生成（从网格起点追踪）
  - 自适应采样（根据电场强度动态调整）
  - 箭头指示（显示电场方向）
  - 边界检测（自动截断超出边界的场线）
  - 可配置参数（线条数量、长度、分段数、颜色、透明度）
- ✅ **MagneticFieldLines 组件** (`components/electromagnetic/MagneticFieldLines.tsx`) - 新增
  - 环形磁场线（螺线管/线圈）
  - 直导线磁场线（右手定则）
  - 金属质感导线渲染
  - 可配置参数（线圈半径、导线位置/方向、电流强度）
- ✅ **ChargeRenderer 组件** (`components/electromagnetic/ChargeRenderer.tsx`) - 新增
  - 电荷球体（大小基于电荷量）
  - 颜色编码（正电荷红色、负电荷蓝色、中性灰色）
  - 轨迹绘制（运动轨迹显示）
  - 向量可视化（速度绿色、力橙色）
  - 发光效果（emissive 材质）
- ✅ **InductionIndicator 组件** (`components/electromagnetic/InductionIndicator.tsx`) - 新增
  - 磁通量显示 Φ (Wb)
  - 磁通量变化率 dΦ/dt (Wb/s)
  - 感应电动势 ε = -dΦ/dt (V)
  - 电流方向图标（顺时针/逆时针）
  - 法拉第定律公式显示
  - 3D 线圈渲染（InductionCoil 子组件）

#### 电磁场 API

**基础用法**:
```typescript
import {
  useElectromagneticField,
  ElectricFieldLines,
  MagneticFieldLines,
  ChargeRenderer,
  InductionIndicator,
} from '@/hooks';

function ElectromagneticSimulation() {
  const {
    electricFieldConfig,
    magneticFieldConfig,
    currentTime,
    charges,
    getElectricFieldAt,
    getMagneticFieldAt,
    addCharge,
    calculateInduction,
    calculateLorentzForceAt,
    setElectricField,
    setMagneticField,
    setTime,
  } = useElectromagneticField();

  // 设置时变电场: E = 1000 * sin(2πt) V/m
  useEffect(() => {
    setElectricField({
      type: FieldType.ELECTRIC,
      function: sineFunction(1000, 2 * Math.PI), // 1Hz 正弦场
      direction: [0, 1, 0], // Y 方向
    });
  }, [setElectricField]);

  // 设置时变磁场: B = 0.5 * cos(πt) T
  useEffect(() => {
    setMagneticField({
      type: FieldType.MAGNETIC,
      function: cosineFunction(0.5, Math.PI), // 0.5Hz 余弦场
      direction: [0, 0, 1], // Z 方向
    });
  }, [setMagneticField]);

  // 添加电子
  const addElectron = () => {
    addCharge({
      charge: -1.6e-19,      // 电子电荷
      mass: 9.11e-31,        // 电子质量
      position: [0, 0, 0],
      velocity: [1e6, 0, 0], // 1 Mm/s
    });
  };

  // 计算洛伦兹力
  const lorentzForce = calculateLorentzForceAt(chargeId);
  console.log('总力:', lorentzForce.force);
  console.log('电场力:', lorentzForce.electricForce);
  console.log('磁场力:', lorentzForce.magneticForce);

  // 计算电磁感应
  const induction = calculateInduction([0, 1, 0]); // 面积向量
  console.log('磁通量:', induction.flux, 'Wb');
  console.log('感应电动势:', induction.emf, 'V');
  console.log('电流方向:', induction.currentDirection);

  return (
    <Canvas>
      <ElectricFieldLines
        config={electricFieldConfig}
        time={currentTime}
        getElectricFieldAt={getElectricFieldAt}
      />
      <MagneticFieldLines
        config={magneticFieldConfig}
        time={currentTime}
        getMagneticFieldAt={getMagneticFieldAt}
      />
      {charges.map((charge) => (
        <ChargeRenderer
          key={charge.id}
          charge={charge}
          showTrajectory={true}
          showVelocity={true}
          showForce={true}
          force={calculateLorentzForceAt(charge.id).force}
        />
      ))}
      <InductionIndicator
        induction={induction}
        area={[0, 1, 0]}
        showFlux={true}
        showEMF={true}
        showCurrentDirection={true}
      />
    </Canvas>
  );
}
```

#### 时变场函数

| 函数 | 表达式 | 参数 | 说明 |
|------|--------|------|------|
| **sineFunction** | A·sin(ωt + φ) | amplitude, angularFrequency, phase | 正弦函数 |
| **cosineFunction** | A·cos(ωt + φ) | amplitude, angularFrequency, phase | 余弦函数 |
| **constantFunction** | A | amplitude | 恒定值 |
| **linearFunction** | k·t | slope | 线性函数 |
| **exponentialDecayFunction** | A·e^(-λt) | amplitude, decayConstant | 指数衰减 |

#### 物理公式

**库仑定律**（点电荷电场）:
```
E = k·q / r²
```
- k = 8.99×10⁹ N·m²/C²（库仑常数）
- q = 电荷量 (C)
- r = 距离 (m)

**毕奥-萨伐尔定律**（直导线磁场）:
```
B = (μ₀·I) / (2π·r)
```
- μ₀ = 4π×10⁻⁷ T·m/A（真空磁导率）
- I = 电流强度 (A)
- r = 距离导线的距离 (m)

**洛伦兹力**:
```
F = q(E + v × B)
```
- q = 电荷量 (C)
- E = 电场强度 (V/m)
- v = 速度 (m/s)
- B = 磁感应强度 (T)

**法拉第电磁感应定律**:
```
ε = -dΦ/dt
```
- ε = 感应电动势 (V)
- Φ = 磁通量 (Wb)
- t = 时间 (s)

**磁通量**:
```
Φ = B·A = |B|·|A|·cos(θ)
```
- B = 磁感应强度 (T)
- A = 面积向量 (m²)
- θ = B 与 A 的夹角

#### 物理常数

```typescript
import { PHYSICS_CONSTANTS } from '@/hooks';

console.log('库仑常数:', PHYSICS_CONSTANTS.COULOMB_CONSTANT);      // 8.99e9 N·m²/C²
console.log('真空磁导率:', PHYSICS_CONSTANTS.VACUUM_PERMEABILITY);  // 4π × 10⁻⁷ T·m/A
console.log('电子电荷:', PHYSICS_CONSTANTS.ELECTRON_CHARGE);        // -1.6 × 10⁻¹⁹ C
console.log('电子质量:', PHYSICS_CONSTANTS.ELECTRON_MASS);          // 9.11 × 10⁻³¹ kg
```

#### 类型定义

```typescript
// 场类型
enum FieldType {
  ELECTRIC = 'electric',
  MAGNETIC = 'magnetic',
}

// 时变场配置
interface TimeVaryingFieldConfig {
  type: FieldType;
  function: TimeVaryingFunction;
  direction: [number, number, number];
}

// 电荷状态
interface ChargeState {
  id: string;
  charge: number;
  mass: number;
  position: [number, number, number];
  velocity: [number, number, number];
  trajectory: Array<[number, number, number]>;
}

// 洛伦兹力
interface LorentzForce {
  force: [number, number, number];           // 总力 F
  electricForce: [number, number, number];   // 电场力 Fe = qE
  magneticForce: [number, number, number];   // 磁场力 Fm = q(v × B)
}

// 电磁感应
interface ElectromagneticInduction {
  flux: number;                  // 磁通量 Φ (Wb)
  fluxChangeRate: number;        // 磁通量变化率 dΦ/dt (Wb/s)
  emf: number;                   // 感应电动势 ε = -dΦ/dt (V)
  currentDirection: 'clockwise' | 'counterclockwise' | null;
}
```

---

## 📚 相关文档

- [根架构文档](../CLAUDE.md)
- [通信协议](../negotiate/protocol.md)
- [后端模块文档](../backend/CLAUDE.md)

---

*本模块由 Physis 3 团队维护*
*最后更新: 2026-01-09 (迭代 #21)*
