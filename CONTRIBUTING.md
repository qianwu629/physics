# 贡献指南

感谢您对 Physis 3 物理仿真器项目的关注！我们欢迎各种形式的贡献。

---

## 如何贡献

### 报告问题

如果您发现了 bug 或有功能建议：

1. 检查 [Issues](../../issues) 确保问题尚未被报告
2. 创建新 Issue，使用清晰的标题描述问题
3. 在 Issue 中提供：
   - 复现步骤
   - 期望行为
   - 实际行为
   - 环境信息（操作系统、浏览器版本等）
   - 截图或错误日志

### 提交代码

#### 1. 准备工作

```bash
# Fork 并克隆项目
git clone <your-fork-url>
cd physis3

# 添加上游远程仓库
git remote add upstream https://github.com/original/physis3.git

# 安装依赖
cd frontend && npm install
cd ../backend && pip install -r requirements.txt
```

#### 2. 创建功能分支

```bash
# 从 main 分支创建新分支
git checkout main
git pull upstream main
git checkout -b feature/your-feature-name

# 或修复 bug
git checkout -b fix/your-bug-fix
```

**分支命名规范**:
- `feature/` - 新功能
- `fix/` - Bug 修复
- `docs/` - 文档更新
- `refactor/` - 代码重构
- `test/` - 测试相关
- `chore/` - 构建/工具相关

#### 3. 开发和测试

**前端开发**:
```bash
cd frontend
npm run dev        # 启动开发服务器
npm run test       # 运行测试
npm run lint       # 代码检查
npm run build      # 构建生产版本
```

**后端开发**:
```bash
cd backend
python main.py              # 启动开发服务器
pytest                     # 运行所有测试
pytest tests/test_xxx.py    # 运行特定测试
pytest --cov=.             # 检查测试覆盖率
```

#### 4. 提交代码

遵循 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

```bash
# 功能
git commit -m "feat: 添加洛伦兹力场景预设"

# Bug 修复
git commit -m "fix: 修复 WebSocket 重连逻辑错误"

# 文档
git commit -m "docs: 更新 API 文档"

# 重构
git commit -m "refactor: 优化 PhysicsEngine 类结构"

# 性能
git commit -m "perf: 优化 3D 渲染性能"

# 测试
git commit -m "test: 添加碰撞检测单元测试"

# 构建/工具
git commit -m "chore: 更新依赖版本"
```

#### 5. 推送和创建 PR

```bash
# 推送到你的 fork
git push origin feature/your-feature-name

# 在 GitHub 上创建 Pull Request
```

**PR 标题格式**:
- `[Feature]` - 新功能
- `[Fix]` - Bug 修复
- `[Docs]` - 文档更新
- `[Refactor]` - 代码重构
- `[Test]` - 测试相关

**PR 描述模板**:
```markdown
## 变更类型
- [ ] Bug 修复
- [ ] 新功能
- [ ] 代码重构
- [ ] 文档更新
- [ ] 性能优化
- [ ] 测试补充

## 变更说明
简要描述你的变更内容。

## 相关 Issue
Closes #(issue number)

## 测试
- [ ] 前端单元测试通过
- [ ] 后端单元测试通过
- [ ] E2E 测试通过
- [ ] 手动测试通过

## 截图（如果适用）
添加截图或 GIF 展示变更效果。

## 检查清单
- [ ] 代码遵循项目规范
- [ ] 添加了必要的测试
- [ ] 更新了相关文档
- [ ] 所有测试通过
- [ ] 没有引入新的警告
```

---

## 开发规范

### 代码风格

**前端 (TypeScript/React)**:
```typescript
// ✅ 好的命名
const simulationTime = 10.5;
function calculateVelocity(distance: number, time: number): number {
  return distance / time;
}

// ❌ 避免
const t = 10.5;
function calc(d: any, t: any): any {
  return d / t;
}
```

**后端 (Python)**:
```python
# ✅ 好的命名
simulation_time = 10.5
def calculate_velocity(distance: float, time: float) -> float:
    return distance / time

# ❌ 避免
t = 10.5
def calc(d, t):
    return d / t
```

### 注释规范

```typescript
/**
 * 计算物体的速度
 *
 * @param distance - 移动的距离（米）
 * @param time - 时间（秒）
 * @returns 速度（米/秒）
 *
 * @example
 * ```typescript
 * const velocity = calculateVelocity(100, 10);
 * console.log(velocity); // 10
 * ```
 */
function calculateVelocity(distance: number, time: number): number {
  return distance / time;
}
```

### 测试规范

**前端测试**:
```typescript
describe('calculateVelocity', () => {
  it('should calculate velocity correctly', () => {
    const result = calculateVelocity(100, 10);
    expect(result).toBe(10);
  });

  it('should handle zero time', () => {
    expect(() => calculateVelocity(100, 0)).toThrow();
  });
});
```

**后端测试**:
```python
class TestCalculateVelocity:
    def test_calculate_velocity_correctly(self):
        result = calculate_velocity(100, 10)
        assert result == 10

    def test_zero_time_raises_error(self):
        with pytest.raises(ValueError):
            calculate_velocity(100, 0)
```

---

## 项目结构理解

### 前后端通信

```
Frontend (React)              Backend (FastAPI)
     │                              │
     │  1. WebSocket 连接             │
     ├─────────────────────────────>│
     │                              │
     │  2. 发送 CMD_START             │
     ├─────────────────────────────>│
     │                              │
     │                              │ 3. 启动物理引擎
     │                              │    (Chrono)
     │                              │
     │  4. 推送 STATE_UPDATE          │
     │<─────────────────────────────┤
     │                              │
     │  5. 渲染 3D 视图              │
     │     (Three.js)                │
```

### 关键文件说明

| 文件 | 说明 |
|------|------|
| `negotiate/protocol.md` | WebSocket 通信协议文档 |
| `frontend/src/services/WebSocketService.ts` | WebSocket 客户端 |
| `backend/api/v1/websocket.py` | WebSocket 服务端 |
| `frontend/src/store/useSimulationStore.ts` | 全局状态管理 |
| `backend/core/physics_engine.py` | 物理引擎封装 |

---

## 开发工具推荐

### IDE/编辑器
- **VS Code** + 推荐插件
  - Python
  - ESLint
  - Prettier
  - Tailwind CSS IntelliSense
  - Material Icon Theme

### 浏览器扩展
- **React Developer Tools**
- **Redux DevTools**（用于 Zustand 调试）

### API 测试
- **Postman** 或 **Insomnia**
- **WebSocket 测试工具**

---

## 常见任务

### 添加新的物理场景

1. **后端**:
   ```python
   # backend/core/physics/new_scene.py
   def create_new_scene(config):
       # 实现场景物理
       pass
   ```

2. **API**:
   ```python
   # backend/api/v1/scenes.py
   @router.post("/scenes/new_scene")
   async def create_scene(scene: SceneCreate):
       pass
   ```

3. **前端类型**:
   ```typescript
   // negotiate/types.ts
   export interface NewScenePayload {
     // 定义类型
   }
   ```

4. **前端 UI**:
   ```typescript
   // frontend/src/features/simulation/SceneSelector.tsx
   // 添加场景选项
   ```

### 添加新的 API 端点

1. 在 `negotiate/protocol.md` 中定义
2. 在 `negotiate/types.ts` 中添加 TypeScript 类型
3. 在 `negotiate/schemas.py` 中添加 Pydantic 模型
4. 在 `backend/api/v1/` 中实现
5. 在 `frontend/src/services/` 中调用

---

## 性能优化建议

### 前端
- 使用 `React.memo()` 避免不必要的重渲染
- 使用 `useMemo()` 和 `useCallback()` 优化计算
- 虚拟化长列表（react-window）
- 懒加载组件（React.lazy）

### 后端
- 使用异步 I/O（async/await）
- 数据库查询优化（索引、分页）
- 缓存热点数据（Redis）
- 批量操作减少网络往返

---

## 获取帮助

- 📖 查看 [项目文档](./CLAUDE.md)
- 💬 加入讨论组
- 🐛 [提交 Issue](../../issues)
- 📧 发送邮件到 physis3@example.com

---

## 行为准则

- 尊重所有贡献者
- 欢迎不同观点和建设性批评
- 关注对社区最有利的事情
- 对其他社区成员表示同理心

---

**再次感谢你的贡献！** 🙏
