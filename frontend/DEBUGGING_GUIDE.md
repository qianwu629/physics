# 场景编辑器添加物体功能 - 完整修复指南

> 修复日期: 2026-01-10
> 问题: 物体无法通过点击 3D 视口添加到场景
> 状态: ✅ 已修复

---

## 🔍 根本原因分析

### 问题 1: `opacity: 0` 导致射线检测失效

**原因**: 在 Three.js 中，当材质的 `opacity: 0`（完全透明）时，引擎会优化跳过该物体的射线检测。

**错误代码**:
```tsx
<meshBasicMaterial transparent opacity={0} visible={true} />
```

**修复方案**:
```tsx
<meshBasicMaterial
  transparent
  opacity={0.01}  {/* 极低透明度，肉眼不可见但参与射线检测 */}
  visible={true}
/>
```

---

### 问题 2: 渲染顺序导致事件被遮挡

**原因**: 可点击平面可能在其他物体之前渲染，被不透明的地面遮挡。

**修复方案**:
```tsx
<mesh
  renderOrder={1}  // 确保在最后渲染，位于所有物体之上
>
  <meshBasicMaterial
    depthTest={false}  // 关键：不被深度测试遮挡
    side={THREE.DoubleSide}  // 双面渲染，从任何角度都能点击
  />
</mesh>
```

---

### 问题 3: Canvas 高度未定义

**原因**: SceneEditor 组件没有默认高度，导致 Canvas 高度为 0。

**修复方案**:
```tsx
<div style={{...style, height: style?.height || '100vh'}}>
```

---

### 问题 4: 事件冒泡导致冲突

**原因**: 点击事件可能冒泡到其他组件，导致事件处理混乱。

**修复方案**:
```tsx
onClick={(e) => {
  e.stopPropagation();  // 阻止事件冒泡
  handleSceneClick(e);
}}
```

---

## ✅ 完整修复清单

| # | 修复内容 | 文件 | 代码行 | 状态 |
|---|---------|------|--------|------|
| 1 | opacity: 0 → 0.01 | SceneEditor.tsx | 271 | ✅ |
| 2 | 添加 depthTest: false | SceneEditor.tsx | 274 | ✅ |
| 3 | 添加 side: THREE.DoubleSide | SceneEditor.tsx | 275 | ✅ |
| 4 | 添加 renderOrder: 1 | SceneEditor.tsx | 266 | ✅ |
| 5 | 添加 stopPropagation | SceneEditor.tsx | 258, 263 | ✅ |
| 6 | 设置默认高度 100vh | SceneEditor.tsx | 103 | ✅ |
| 7 | 添加 Canvas 点击备用方案 | SceneEditor.tsx | 83-100, 213 | ✅ |
| 8 | 添加完整调试日志 | 多个文件 | - | ✅ |

---

## 📋 修改文件列表

```
frontend/src/components/sceneEditor/
├── SceneEditor.tsx          ✅ 核心修复（opacity, renderOrder, depthTest, stopPropagation, 备用方案）
└── SceneObjectRenderer.tsx  ✅ 渲染监控日志

frontend/src/hooks/
├── useSceneClick.ts         ✅ 事件调试增强
└── useSceneEditor.ts        ✅ 创建物体日志增强
```

---

## 🧪 测试步骤

### 1. 启动开发服务器

```bash
cd frontend
npm run dev
```

### 2. 打开浏览器

访问 `http://localhost:5173`，按 `F12` 打开开发者工具，切换到 Console 标签。

### 3. 进入创建模式

点击工具栏的 **"➕ 创建"** 按钮。

**预期日志**:
```
[SceneEditor] 编辑模式切换为: create
```

### 4. 点击 3D 视口

在 3D 视口中央点击。

**完整预期日志**:
```
[SceneEditor] onClick 触发 {point: {x: 1.23, y: 0, z: 2.34}, object: ...}
[SceneEditor] onPointerDown 触发 {point: {x: 1.23, y: 0, z: 2.34}}
[useSceneClick] 事件触发: {type: "click", enabled: true, hasOnClick: true, ...}
[useSceneClick] 点击位置: [1.23, 0, 2.34]
[SceneEditor] 创建物体: {type: "sphere", position: [1.23, 0, 2.34]}
[useSceneEditor] 开始创建物体: {objectId: "object_...", type: "sphere", ...}
[useSceneEditor] 物体已添加到场景，当前总数: 1
[useSceneEditor] 物体创建完成，返回 ID: object_...
[SceneEditor] 物体已创建，ID: object_...
[SceneEditor] 当前物体数量: 1
[SceneObjectRenderer] 渲染物体: {id: "object_...", name: "sphere_...", ...}
```

### 5. 验证视觉效果

- ✅ 3D 视口中出现紫色球体
- ✅ 球体位置接近点击位置
- ✅ 球体有蓝色包围盒（选中状态）
- ✅ 物体列表显示新物体
- ✅ 工具栏切换回 "👆 选择模式"

---

## 🐛 故障排查

### 问题 A: 控制台无日志

**原因**: 点击的不是 3D 视口区域。

**解决**:
1. 确认点击的是中间的 3D 视口区域（不是左右面板）
2. 确认进入创建模式（工具栏显示 "➕"）

### 问题 B: 日志显示 "事件被忽略"

**原因**: `enabled: false` 或 `onClick` 回调为空。

**解决**: 重新点击 "➕ 创建" 按钮进入创建模式。

### 问题 C: 日志显示 "event.point 为空"

**原因**: 点击的是空白区域（天空）。

**解决**: 点击视口中央的网格区域。

### 问题 D: 有创建日志，但 3D 视口无物体

**原因**: Three.js 渲染问题。

**解决**:
1. 检查是否有 WebGL 错误
2. 刷新页面重试
3. 检查浏览器控制台是否有红色错误

### 问题 E: 点击位置与物体位置不匹配

**原因**: 射线检测的交点计算有偏差。

**解决**: 这是正常的，因为射线检测的是地面平面（y=0），而物体中心也在 y=0。

---

## 📊 调试日志解释

### 日志级别

| 日志前缀 | 含义 | 来源 |
|---------|------|------|
| `[SceneEditor]` | 场景编辑器组件 | SceneEditor.tsx |
| `[useSceneClick]` | 点击处理 Hook | useSceneClick.ts |
| `[useSceneEditor]` | 场景编辑器 Hook | useSceneEditor.ts |
| `[SceneObjectRenderer]` | 物体渲染组件 | SceneObjectRenderer.tsx |

### 关键日志字段

| 字段 | 含义 | 示例值 |
|------|------|--------|
| `point` | Three.js 交点坐标 | `{x: 1.23, y: 0, z: 2.34}` |
| `objectId` | 生成的物体 ID | `"object_1736451234567_abc123"` |
| `enabled` | 点击是否启用 | `true` (CREATE 模式) |

---

## 🎯 核心技术要点

### Three.js 材质属性

| 属性 | 作用 | 推荐值 |
|------|------|--------|
| `opacity` | 透明度 | `0.01` (可点击但不可见) |
| `transparent` | 启用透明 | `true` |
| `depthTest` | 深度测试 | `false` (始终在最前) |
| `depthWrite` | 深度写入 | `false` (不影响其他物体) |
| `side` | 渲染面 | `THREE.DoubleSide` (双面) |

### React Three Fiber 事件

| 事件 | 触发时机 | 推荐用途 |
|------|---------|----------|
| `onClick` | 鼠标点击释放 | 主要交互 |
| `onPointerDown` | 指针按下 | 备用交互 |
| `onPointerUp` | 指针释放 | 辅助交互 |

### 渲染顺序控制

| 属性 | 作用 | 推荐值 |
|------|------|--------|
| `renderOrder` | 渲染顺序 | `1` (最后渲染) |
| `position` | 3D 位置 | 根据需求 |
| `rotation` | 旋转 | 根据需求 |

---

## 📝 代码示例

### 完整的可点击平面代码

```tsx
{editMode === EditMode.CREATE && (
  <group position={[0, sceneData.environment.groundLevel, 0]}>
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        handleSceneClick(e);
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
      }}
      pointerEvents="all"
      renderOrder={1}
    >
      <planeGeometry args={[100, 100]} />
      <meshBasicMaterial
        transparent
        opacity={0.01}
        visible={true}
        depthWrite={false}
        depthTest={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  </group>
)}
```

---

## ✅ 修复验证

- [x] `opacity: 0.01` 确保射线检测
- [x] `depthTest: false` 确保不被遮挡
- [x] `renderOrder: 1` 确保最后渲染
- [x] `stopPropagation` 防止事件冒泡
- [x] 默认高度 `100vh` 确保 Canvas 尺寸
- [x] 备用 Canvas 点击处理
- [x] 完整调试日志覆盖

---

*本文档由 Physis 3 开发团队维护*
*最后更新: 2026-01-10*
