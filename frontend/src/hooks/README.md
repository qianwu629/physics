# React Hooks 库

完整的自定义 React Hooks 集合，简化常见组件逻辑。

---

## 快速开始

### 导入使用

```typescript
// 方式 1: 从统一入口导入（推荐）
import { useToggle, useLocalStorage, useDebounce } from '@/hooks';

// 方式 2: 从具体模块导入
import { useToggle } from '@/hooks/useToggle';
```

---

## Hooks 列表

### 1. useToggle - 布尔值切换

```typescript
import { useToggle } from '@/hooks';

function MyComponent() {
  const [isOn, toggle, setIsOn] = useToggle(false);

  return (
    <button onClick={toggle}>
      {isOn ? 'ON' : 'OFF'}
    </button>
  );
}
```

### 2. useLocalStorage - 本地存储同步

```typescript
import { useLocalStorage } from '@/hooks';

function Settings() {
  const [theme, setTheme] = useLocalStorage('theme', 'dark');

  return (
    <select value={theme} onChange={e => setTheme(e.target.value)}>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  );
}
```

### 3. useDebounce - 防抖值

```typescript
import { useDebounce } from '@/hooks';

function SearchInput() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    // 使用 debouncedQuery 进行搜索
    performSearch(debouncedQuery);
  }, [debouncedQuery]);

  return <input value={query} onChange={e => setQuery(e.target.value)} />;
}
```

### 4. useInterval - 定时器管理

```typescript
import { useInterval } from '@/hooks';

function Timer() {
  const [count, setCount] = useState(0);

  // 每秒递增
  useInterval(() => {
    setCount(c => c + 1);
  }, 1000);

  return <div>计数: {count}</div>;
}
```

### 5. usePrevious - 获取上一次的值

```typescript
import { usePrevious } from '@/hooks';

function Counter() {
  const [count, setCount] = useState(0);
  const prevCount = usePrevious(count);

  return (
    <div>
      <div>当前: {count}</div>
      <div>上一次: {prevCount ?? 'N/A'}</div>
      <button onClick={() => setCount(c => c + 1)}>递增</button>
    </div>
  );
}
```

### 6. useIntersectionObserver - 元素可见性

```typescript
import { useIntersectionObserver } from '@/hooks';

function LazyImage({ src }) {
  const [ref, isIntersecting] = useIntersectionObserver({
    threshold: 0.1,
  });

  return (
    <img
      ref={ref}
      src={isIntersecting ? src : '/placeholder.png'}
      alt="Lazy loaded"
    />
  );
}
```

### 7. useMediaQuery - 响应式媒体查询

```typescript
import { useMediaQuery } from '@/hooks';

function ResponsiveComponent() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const isDark = useMediaQuery('(prefers-color-scheme: dark)');

  return (
    <div className={isMobile ? 'mobile' : 'desktop'}>
      {isDark ? '暗色模式' : '亮色模式'}
    </div>
  );
}
```

### 8. useWindowSize - 窗口尺寸

```typescript
import { useWindowSize } from '@/hooks';

function WindowSize() {
  const { width, height } = useWindowSize();

  return (
    <div>
      窗口尺寸: {width} x {height}
    </div>
  );
}
```

### 9. useOnClickOutside - 点击外部关闭

```typescript
import { useOnClickOutside } from '@/hooks';
import { useRef } from 'react';

function Dropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useOnClickOutside([dropdownRef], () => {
    setIsOpen(false);
  }, isOpen);

  return (
    <div ref={dropdownRef} className="dropdown">
      <button onClick={() => setIsOpen(!isOpen)}>
        切换菜单
      </button>
      {isOpen && (
        <div className="dropdown-menu">
          <div>选项 1</div>
          <div>选项 2</div>
        </div>
      )}
    </div>
  );
}
```

### 10. useFetch - 数据获取

```typescript
import { useFetch } from '@/hooks';

function UserProfile({ userId }) {
  const { data, loading, error, refetch } = useFetch<User>(
    `/api/users/${userId}`
  );

  if (loading) return <div>加载中...</div>;
  if (error) return <div>错误: {error.message}</div>;
  if (!data) return null;

  return (
    <div>
      <h1>{data.name}</h1>
      <p>{data.email}</p>
      <button onClick={refetch}>刷新</button>
    </div>
  );
}
```

### 11. useCopyToClipboard - 剪贴板操作

```typescript
import { useCopyToClipboard } from '@/hooks';

function CopyButton({ text }) {
  const [isCopied, copy] = useCopyToClipboard();

  return (
    <button onClick={() => copy(text)}>
      {isCopied ? '已复制！' : '复制'}
    </button>
  );
}
```

### 12. useLogger - 组件日志

```typescript
import { useLogger } from '@/hooks';

function MyComponent() {
  const logger = useLogger('MyComponent');

  useEffect(() => {
    logger.info('组件初始化完成');
  }, [logger]);

  const handleClick = () => {
    logger.debug('按钮被点击');
  };

  return <button onClick={handleClick}>点击</button>;
}
```

---

## 组合使用示例

### 响应式数据加载

```typescript
import { useFetch, useMediaQuery, useWindowSize } from '@/hooks';

function ResponsiveData() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const { width } = useWindowSize();
  const { data, loading } = useFetch('/api/data');

  if (loading) return <div>加载中...</div>;

  return (
    <div>
      <div>屏幕: {isMobile ? '手机' : '桌面'}</div>
      <div>宽度: {width}px</div>
      <div>数据: {JSON.stringify(data)}</div>
    </div>
  );
}
```

### 智能搜索框

```typescript
import { useState } from 'react';
import { useDebounce, useLocalStorage } from '@/hooks';

function SmartSearch() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 500);
  const [searchHistory, setSearchHistory] = useLocalStorage<string[]>('search-history', []);

  useEffect(() => {
    if (debouncedQuery) {
      // 保存到历史记录
      setSearchHistory(prev => [debouncedQuery, ...prev.slice(0, 9)]);
      // 执行搜索
      performSearch(debouncedQuery);
    }
  }, [debouncedQuery, setSearchHistory]);

  return (
    <div>
      <input
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="搜索..."
      />
      <div>历史记录: {searchHistory.join(', ')}</div>
    </div>
  );
}
```

---

## 最佳实践

1. **按需导入**：只导入需要的 Hook
2. **性能优化**：使用 `useDebounce` 和 `useThrottle` 优化高频操作
3. **内存管理**：定时器记得清理（`useInterval` 已自动处理）
4. **错误处理**：使用 `useFetch` 的 error 状态处理错误
5. **可访问性**：结合 `useMediaQuery` 实现响应式设计

---

## TypeScript 支持

所有 Hooks 都有完整的类型定义：

```typescript
const [isOn, toggle] = useToggle(false); // [boolean, () => void]
const [value, setValue] = useLocalStorage('key', 'default'); // [T, (value: T) => void]
const debouncedValue = useDebounce(value, 300); // T
```

---

*维护者：Physis 3 前端团队*
