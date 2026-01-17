# Logger 使用示例

## 基础用法

```typescript
import { createLogger } from '@/utils/logger';

// 创建命名空间的 Logger
const logger = createLogger('MyComponent');

// 输出不同级别的日志
logger.debug('调试信息');
logger.info('普通信息');
logger.warn('警告信息');
logger.error('错误信息');
```

## 子 Logger

```typescript
const parentLogger = createLogger('Parent');
const childLogger = parentLogger.child('Child');
// 输出: [Parent:Child]
```

## 性能监控

```typescript
import { perfMonitor } from '@/utils/logger';

// 方式 1: 手动计时
perfMonitor.start('my-operation');
// ... 执行操作
const duration = perfMonitor.end('my-operation');

// 方式 2: 自动测量函数
const result = perfMonitor.measure('my-function', () => {
  return expensiveCalculation();
});

// 方式 3: 测量异步函数
const result = await perfMonitor.measureAsync('my-async-function', async () => {
  return await fetchData();
});

// 方式 4: 使用 Logger 的时间测量
const logger = createLogger('MyComponent');
const result = logger.time('operation', () => {
  return doSomething();
});
```

## 环境自适应

```typescript
// 开发环境: 输出所有日志
// 生产环境: 只输出 WARN 和 ERROR 以上级别

const logger = createLogger('MyComponent', LogLevel.INFO);
logger.debug('这条日志在生产环境不会显示');
logger.warn('这条日志会显示');
```

## WebSocketService 示例

WebSocketService 已完全集成 Logger：

```
[10:48:15.123] [INFO] (WebSocketService) 正在连接到 ws://localhost:8000/api/v1/ws...
[10:48:15.234] [INFO] (WebSocketService) 连接成功
[10:48:16.456] [DEBUG] (WebSocketService) 延迟: 222ms
[10:48:45.789] [WARN] (WebSocketService) PONG 响应超时，可能连接已断开
[10:48:45.790] [INFO] (WebSocketService) 连接关闭: code=1006, reason=
[10:48:46.791] [INFO] (WebSocketService) 将在 1000ms 后尝试第 1 次重连...
```
