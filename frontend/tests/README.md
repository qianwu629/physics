# Physis 3 前端测试文档

> **最后更新**: 2026-01-09 (迭代 #31)
> **测试框架**: Vitest (单元测试) + Playwright (E2E 测试) + Jest-Axe (无障碍性)

---

## 📋 测试概览

| 测试类型 | 框架 | 覆盖范围 | 状态 |
|---------|------|---------|------|
| **单元测试** | Vitest | Hooks, 工具函数 | ✅ 已配置 |
| **组件测试** | Vitest | UI 组件 | ✅ 已配置 |
| **集成测试** | Vitest | 多组件协同 | ✅ 已配置 |
| **性能测试** | Vitest | 性能基准 | ✅ 已配置 |
| **无障碍性测试** | Jest-Axe | WCAG 2.1 标准 | ✅ 已配置 |
| **E2E 测试** | Playwright | 完整用户流程 | ✅ 已配置 |
| **覆盖率报告** | Vitest + c8 | 代码覆盖率 | ✅ 已配置 |
| **CI/CD** | GitHub Actions | 自动化测试 | ✅ 已配置 |

---

## 🚀 快速开始

### 安装依赖

```bash
cd frontend/
npm install
```

### 运行测试

```bash
npm test                  # 运行所有单元测试
npm run test:ui           # 运行测试并打开 UI
npm run test:coverage     # 生成覆盖率报告
npm run test:perf         # 运行性能基准测试
npm run test:integration  # 运行集成测试
npm run test:a11y         # 运行无障碍性测试
npm run test:e2e          # 运行 E2E 测试
npm run test:e2e:headed   # E2E 测试（有头模式）
npm run test:e2e:ui       # E2E 测试（UI 模式）
```

### 代码质量检查

```bash
npm run lint              # 运行 ESLint 检查
npm run lint:fix          # 自动修复 ESLint 错误
npm run format            # 格式化代码
npm run format:check      # 检查代码格式
npm run type-check        # TypeScript 类型检查
npm run ci                # 运行完整 CI 检查
```

---

## 📁 测试文件结构

```
frontend/
├── src/
│   ├── hooks/__tests__/           # Hooks 单元测试
│   │   ├── useToggle.test.ts
│   │   ├── useLocalStorage.test.ts
│   │   ├── useDebounce.test.ts
│   │   ├── useSceneEditor.test.ts
│   │   ├── useMDIManager.test.ts
│   │   ├── useSceneRecorder.test.ts
│   │   ├── useElectromagneticField.test.ts
│   │   ├── useScreenshot.test.ts
│   │   ├── useSettings.test.ts
│   │   ├── useRateLimit.test.ts
│   │   └── useParameterSync.test.ts
│   ├── components/__tests__/      # 组件测试
│   │   ├── button/__tests__/Button.test.tsx
│   │   ├── slider/__tests__/Slider.test.tsx
│   │   ├── switch/__tests__/Switch.test.tsx
│   │   ├── modal/__tests__/Modal.test.tsx
│   │   ├── toast/__tests__/Toast.test.tsx
│   │   ├── tooltip/__tests__/Tooltip.test.tsx
│   │   ├── panel/__tests__/FloatPanel.test.tsx
│   │   ├── charts/__tests__/EnhancedDataChart.test.tsx
│   │   └── viewport/__tests__/ViewportEnhancements.test.tsx
│   └── tests/
│       ├── setup.ts                # 测试环境设置
│       ├── performance/
│       │   ├── benchmark.test.ts  # 性能基准测试
│       │   └── rendering.performance.test.ts  # 渲染性能测试
│       ├── integration/
│       │   └── simulation.integration.test.tsx  # 集成测试
│       └── accessibility/
│           └── a11y.test.tsx    # 无障碍性测试
├── e2e/                           # E2E 测试
│   └── app.spec.ts
├── .github/workflows/
│   └── ci.yml                     # GitHub Actions CI 配置
├── tests/README.md                # 本文档
├── vitest.config.ts               # Vitest 配置
├── playwright.config.ts           # Playwright 配置
├── .eslintrc.js                   # ESLint 配置
├── prettier.config.js             # Prettier 配置
└── .prettierrc.js                 # Prettier 配置
```

---

## 🧪 单元测试

### 编写 Hooks 测试

```typescript
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMyHook } from '../useMyHook';

describe('useMyHook', () => {
  it('应该正确初始化', () => {
    const { result } = renderHook(() => useMyHook());
    expect(result.current.value).toBe('initial');
  });

  it('应该正确更新状态', () => {
    const { result } = renderHook(() => useMyHook());

    act(() => {
      result.current.setValue('new value');
    });

    expect(result.current.value).toBe('new value');
  });
});
```

### 编写组件测试

```typescript
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../Button';

describe('Button', () => {
  it('应该渲染按钮文本', () => {
    render(<Button>点击我</Button>);
    expect(screen.getByText('点击我')).toBeDefined();
  });

  it('应该响应点击事件', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>点击我</Button>);

    fireEvent.click(screen.getByText('点击我'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### 编写性能测试

```typescript
import { describe, it, expect } from 'vitest';
import { performance } from 'perf_hooks';

function measurePerformance<T>(fn: () => T): { result: T; duration: number } {
  const start = performance.now();
  const result = fn();
  const end = performance.now();
  return { result, duration: end - start };
}

describe('性能测试', () => {
  it('操作应该在 100ms 内完成', () => {
    const { duration } = measurePerformance(() => {
      // 执行要测试的操作
    });

    expect(duration).toBeLessThan(100);
  });
});
```

### 编写无障碍性测试

```typescript
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

describe('无障碍性测试', () => {
  it('组件不应该有 A11y 违规', async () => {
    const { container } = render(<MyComponent />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

---

## 📊 测试覆盖率

### 当前状态（迭代 #31）

| 类型 | 覆盖率 | 目标 | 状态 |
|------|--------|------|------|
| **Hooks 测试** | ~60% | 80% | 🟡 进行中 |
| **UI 组件测试** | ~60% | 70% | 🟡 进行中 |
| **集成测试** | ~45% | 70% | 🟡 进行中 |
| **工具函数测试** | ~60% | 90% | 🟢 良好 |
| **性能测试** | ~70% | 80% | 🟢 良好 |
| **无障碍性测试** | ~50% | 90% | 🟡 进行中 |

### 覆盖率目标

- **短期**: 核心功能 70%
- **中期**: 全部功能 80%
- **长期**: 关键路径 90%

### 生成覆盖率报告

```bash
npm run test:coverage
```

报告将生成在 `coverage/` 目录下。

---

## ♿ 无障碍性测试

### WCAG 2.1 标准

项目遵循 WCAG 2.1 AA 级别标准，确保应用对所有用户友好。

### 测试内容

- **键盘导航**: 所有交互功能可通过键盘访问
- **屏幕阅读器支持**: 正确的 ARIA 属性和语义化 HTML
- **颜色对比度**: 文本和背景至少 4.5:1 对比度
- **焦点指示器**: 可见的焦点状态
- **表单标签**: 所有表单元素有正确的标签关联
- **图像替代文本**: 所有图像有描述性 alt 文本

### 运行无障碍性测试

```bash
npm run test:a11y
```

---

## 🔧 CI/CD 配置

项目使用 GitHub Actions 进行自动化测试和代码质量检查。

### CI 工作流

CI 工作流会在以下情况自动运行:
- Push 到 `main` 或 `develop` 分支
- 创建 Pull Request 到 `main` 或 `develop` 分支

### CI 检查项

1. **代码质量检查** - ESLint + TypeScript 类型检查
2. **单元测试** - Vitest 单元测试 + 覆盖率报告
3. **性能测试** - 性能基准测试
4. **无障碍性测试** - Jest-Axe WCAG 标准检查
5. **E2E 测试** - Playwright 端到端测试
6. **构建验证** - 生产构建验证
7. **安全扫描** - 依赖漏洞扫描

### 手动运行 CI 检查

```bash
npm run ci
```

---

## 🎯 测试最佳实践

### 1. 测试命名规范

- 使用 "应该" 开头描述期望行为
- 测试名称应该清楚说明测试的内容
- 示例: `应该能够创建新窗口`

### 2. 测试结构

遵循 AAA 模式 (Arrange-Act-Assert):

```typescript
it('应该能够更新用户设置', () => {
  // Arrange - 准备测试环境
  const { result } = renderHook(() => useSettings());

  // Act - 执行操作
  act(() => {
    result.current.updateThemeSettings({ mode: 'dark' });
  });

  // Assert - 验证结果
  expect(result.current.settings.theme.mode).toBe('dark');
});
```

### 3. Mock 外部依赖

```typescript
// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
global.localStorage = localStorageMock;

// Mock WebSocket
vi.mock('../services/WebSocketService', () => ({
  getWebSocketService: () => mockWebSocketService,
}));
```

### 4. 异步测试

```typescript
it('应该正确处理异步操作', async () => {
  const { result } = renderHook(() => useAsyncHook());

  await act(async () => {
    await result.current.fetchData();
  });

  expect(result.current.data).toBeDefined();
});
```

---

## 🐛 调试测试

### 使用 Vitest UI

```bash
npm run test:ui
```

### 单独运行某个测试文件

```bash
npm test useSettings.test.ts
```

### 调试模式

```bash
npm test --inspect-brk
```

### 查看 Playwright 测试报告

```bash
npm run test:e2e:ui
```

---

## 📚 测试资源

- [Vitest 文档](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [Playwright 文档](https://playwright.dev/)
- [Jest-Axe 文档](https://github.com/nickcolley/jest-axe)
- [WCAG 2.1 标准](https://www.w3.org/WAI/WCAG21/quickref/)
- [GitHub Actions 文档](https://docs.github.com/en/actions)
- [ESLint 文档](https://eslint.org/)
- [Prettier 文档](https://prettier.io/)

---

*本文档由 Physis 3 团队维护*
*最后更新: 2026-01-09 (迭代 #31)*
