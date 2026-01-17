# 前端工具函数库

完整的 TypeScript 工具函数集合，涵盖数值计算、数组操作、字符串处理、DOM 操作和日期时间处理。

---

## 快速开始

### 安装

工具函数已集成到项目中，无需额外安装。

### 导入使用

```typescript
// 方式 1: 从统一入口导入（推荐）
import { clamp, lerp, capitalize, formatDate } from '@/utils';

// 方式 2: 从具体模块导入
import { clamp, lerp } from '@/utils/number';
import { capitalize } from '@/utils/string';
import { formatDate } from '@/utils/date';
```

---

## 模块列表

### 1. 数值计算工具 (`number.ts`)

```typescript
import {
  clamp,           // 限制数值范围
  lerp,            // 线性插值
  mapRange,        // 映射数值到新范围
  formatNumber,    // 格式化数字
  average,         // 计算平均值
  vectorLength,    // 向量长度
  normalizeVector, // 向量归一化
  distance         // 两点间距离
} from '@/utils';

// 示例：限制数值在 0-100 之间
const value = clamp(150, 0, 100); // 100

// 示例：线性插值
const result = lerp(0, 10, 0.5); // 5

// 示例：映射数值（0-1 映射到 0-255）
const mapped = mapRange(0.5, 0, 1, 0, 255); // 127.5
```

### 2. 数组操作工具 (`array.ts`)

```typescript
import {
  unique,        // 去重
  chunk,         // 分块
  shuffle,       // 打乱
  sum,           // 求和
  sortBy,        // 排序
  groupBy,       // 分组
  paginate       // 分页
} from '@/utils';

// 示例：数组去重
const arr = [1, 2, 2, 3, 3, 3];
const uniqueArr = unique(arr); // [1, 2, 3]

// 示例：数组分页
const data = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const pageData = paginate(data, 2, 3);
// { data: [4, 5, 6], totalPages: 4, currentPage: 2 }
```

### 3. 字符串操作工具 (`string.ts`)

```typescript
import {
  capitalize,       // 首字母大写
  kebabCase,        // kebab-case
  camelCase,        // camelCase
  truncate,         // 截断字符串
  randomString,     // 随机字符串
  uuid,             // 唯一 ID
  formatBytes,      // 格式化字节
  formatDuration    // 格式化持续时间
} from '@/utils';

// 示例：首字母大写
capitalize('hello'); // 'Hello'

// 示例：转换命名风格
kebabCase('helloWorld'); // 'hello-world'
camelCase('hello-world'); // 'helloWorld'

// 示例：生成唯一 ID
const id = uuid(); // 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'

// 示例：格式化字节大小
formatBytes(1536); // '1.5 KB'
```

### 4. DOM 操作工具 (`dom.ts`)

```typescript
import {
  getElement,       // 获取元素
  createElement,    // 创建元素
  addClass,         // 添加类名
  show,             // 显示元素
  hide,             // 隐藏元素
  scrollToElement,  // 滚动到元素
  debounce,         // 防抖
  throttle,         // 节流
  copyToClipboard,  // 复制到剪贴板
  downloadFile      // 下载文件
} from '@/utils';

// 示例：获取元素
const button = getElement<HTMLButtonElement>('#submit');

// 示例：创建元素
const div = createElement('div', {
  className: 'container',
  textContent: 'Hello World',
  styles: { color: 'red' }
});

// 示例：防抖函数
const debouncedSearch = debounce((query: string) => {
  console.log('搜索:', query);
}, 300);

// 示例：复制到剪贴板
await copyToClipboard('Hello World');
```

### 5. 日期时间工具 (`date.ts`)

```typescript
import {
  formatDate,         // 格式化日期
  formatRelativeTime, // 相对时间
  parseDate,          // 解析日期
  addDays,            // 添加天数
  diffDays,           // 日期差异
  isToday             // 检查是否今天
} from '@/utils';

// 示例：格式化日期
const now = new Date();
formatDate(now); // '2026-01-09 10:48:15'
formatDate(now, 'YYYY-MM-DD'); // '2026-01-09'

// 示例：相对时间
const date = new Date(Date.now() - 3600000);
formatRelativeTime(date); // '1小时前'

// 示例：检查是否今天
isToday(new Date()); // true
```

### 6. Logger 日志工具 (`logger.ts`)

```typescript
import {
  createLogger,
  logger,
  perfMonitor
} from '@/utils';

// 示例：创建命名空间 logger
const log = createLogger('MyComponent');
log.info('组件已挂载');
log.error('发生错误', error);

// 示例：性能监控
const result = perfMonitor.measure('expensive-calculation', () => {
  return complexCalculation();
});
// [Performance] expensive-calculation - 耗时: 123.45ms

// 示例：测量异步函数
const data = await perfMonitor.measureAsync('fetch-data', async () => {
  return await fetchData();
});
```

---

## 实际应用示例

### 物理仿真参数计算

```typescript
import { clamp, lerp, formatNumber } from '@/utils';

// 限制滑块值在合理范围内
function updateParameter(value: number) {
  const clampedValue = clamp(value, 0, 100);
  // 使用 clampedValue...
}

// 平滑过渡动画
function animateTransition(current: number, target: number, progress: number) {
  return lerp(current, target, progress);
}

// 格式化显示数值
function displayValue(value: number) {
  return formatNumber(value, 2); // '3.14'
}
```

### 数据可视化

```typescript
import { sum, average, max, min, chunk } from '@/utils';

// 计算统计数据
const data = [1, 2, 3, 4, 5];
const total = sum(data);        // 15
const avg = average(data);       // 3
const maximum = max(data);       // 5
const minimum = min(data);       // 1

// 分块处理大数据集
const largeDataset = Array.from({ length: 10000 }, (_, i) => i);
const chunks = chunk(largeDataset, 100);
chunks.forEach((chunk, index) => {
  console.log(`处理第 ${index + 1} 批数据`);
});
```

### UI 交互

```typescript
import { debounce, throttle, copyToClipboard, isInViewport } from '@/utils';

// 搜索框防抖
const handleSearch = debounce((query: string) => {
  performSearch(query);
}, 300);

// 滚动事件节流
const handleScroll = throttle(() => {
  updateScrollPosition();
}, 100);

// 复制按钮
async function handleCopy() {
  const success = await copyToClipboard(textToCopy);
  if (success) {
    showMessage('已复制到剪贴板');
  }
}

// 懒加载图片
function setupLazyLoading() {
  const images = getElements<HTMLImageElement>('img[data-src]');
  images.forEach(img => {
    if (isInViewport(img)) {
      loadImage(img);
    }
  });
}
```

---

## TypeScript 类型支持

所有工具函数都有完整的 TypeScript 类型定义：

```typescript
// 类型推断
const result = clamp(100, 0, 50); // number
const items = unique([1, 2, 2, 3]); // number[]
const formatted = formatDate(new Date()); // string
```

---

## 性能考虑

### 防抖和节流

在处理高频事件时，使用防抖和节流优化性能：

```typescript
// 防抖：只在停止触发后执行一次
const handleResize = debounce(() => {
  updateLayout();
}, 200);

// 节流：按固定间隔执行
const handleScroll = throttle(() => {
  updateScrollIndicator();
}, 100);

window.addEventListener('resize', handleResize);
window.addEventListener('scroll', handleScroll);
```

---

## 最佳实践

1. **按需导入**：只导入需要的函数，减少打包体积
2. **类型安全**：充分利用 TypeScript 类型检查
3. **性能优化**：在大数据量场景使用 `chunk` 分批处理
4. **错误处理**：使用 `parseJson` 等安全函数避免异常
5. **日志记录**：使用 Logger 替代 `console.log`

---

## 更新日志

### v1.0.0 (2026-01-09)
- ✅ 初始版本
- ✅ 5 个工具模块
- ✅ 完整的 TypeScript 类型定义
- ✅ 100+ 个实用函数

---

*维护者：Physis 3 前端团队*
