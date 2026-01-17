/**
 * useRateLimit Hooks 使用示例
 *
 * 展示如何使用各种限流策略
 */

import React, { useState } from 'react';
import {
  useThrottle,
  useDebounceFn,
  useTokenBucket,
  useSlidingWindow,
  TokenBucket,
  SlidingWindow,
  WebSocketRateLimiter,
} from '@/hooks/useRateLimit';
import { Button } from '@/components/ui/button';

// ============================================================================
// 示例 1: 节流 (Throttle)
// ============================================================================

export function Example1_Throttle() {
  const [count, setCount] = useState(0);
  const [throttledCount, setThrottledCount] = useState(0);

  // 普通点击处理
  const handleClick = () => {
    setCount(count + 1);
  };

  // 节流点击处理（每秒只执行一次）
  const [throttledHandleClick, isPending, cancel] = useThrottle(() => {
    setThrottledCount((prev) => prev + 1);
  }, 1000);

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-2xl font-bold">节流 (Throttle)</h2>

      <div className="space-y-2">
        <p>普通点击: {count} 次</p>
        <p>节流点击: {throttledCount} 次</p>
        {isPending && <p className="text-yellow-500">⏳ 等待执行中...</p>}
      </div>

      <div className="space-x-2">
        <Button onClick={handleClick}>普通点击</Button>
        <Button onClick={throttledHandleClick}>
          节流点击 (1秒)
        </Button>
        <Button variant="ghost" onClick={cancel}>
          取消等待
        </Button>
      </div>

      <p className="text-sm text-gray-600">
        节流：在固定时间窗口内只执行一次。快速点击多次，只会按固定频率执行。
      </p>
    </div>
  );
}

// ============================================================================
// 示例 2: 防抖 (Debounce)
// ============================================================================

export function Example2_Debounce() {
  const [inputValue, setInputValue] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // 防抖搜索（300ms 后执行）
  const [debouncedSearch, isPending, flush, cancel] = useDebounceFn((query: string) => {
    setSearchQuery(query);
    console.log('搜索:', query);
  }, 300);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    debouncedSearch(value);
  };

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-2xl font-bold">防抖 (Debounce)</h2>

      <div className="space-y-2">
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          placeholder="输入搜索内容..."
          className="w-full border rounded px-3 py-2"
        />
        {isPending && <p className="text-yellow-500">⏳ 等待输入完成...</p>}
        <p>输入值: {inputValue}</p>
        <p>搜索查询: {searchQuery || '(未执行)'}</p>
      </div>

      <div className="space-x-2">
        <Button variant="secondary" onClick={flush}>
          立即执行
        </Button>
        <Button variant="ghost" onClick={cancel}>
          取消
        </Button>
      </div>

      <p className="text-sm text-gray-600">
        防抖：延迟执行，如果在延迟时间内再次触发则重新计时。适合搜索输入等场景。
      </p>
    </div>
  );
}

// ============================================================================
// 示例 3: 令牌桶 (Token Bucket)
// ============================================================================

export function Example3_TokenBucket() {
  const [requestCount, setRequestCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [availableTokens, setAvailableTokens] = useState(10);

  // 令牌桶：容量 10，每秒填充 2 个令牌
  const { tryExecute, getAvailableTokens, reset } = useTokenBucket(10, 2);

  // 定期更新可用令牌数
  React.useEffect(() => {
    const interval = setInterval(() => {
      setAvailableTokens(getAvailableTokens());
    }, 100);

    return () => clearInterval(interval);
  }, [getAvailableTokens]);

  const handleRequest = () => {
    if (tryExecute(() => {
      setRequestCount((prev) => prev + 1);
      console.log('请求成功');
    }, 1)) {
      console.log('✅ 请求已发送');
    } else {
      setRejectedCount((prev) => prev + 1);
      console.log('❌ 限流中');
    }
  };

  const handleBurstRequest = () => {
    // 尝试发送 5 个请求
    let success = 0;
    for (let i = 0; i < 5; i++) {
      if (tryExecute(() => {
        setRequestCount((prev) => prev + 1);
      }, 1)) {
        success++;
      }
    }
    setRejectedCount((prev) => prev + (5 - success));
    console.log(`✅ 成功: ${success}, ❌ 被拒: ${5 - success}`);
  };

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-2xl font-bold">令牌桶 (Token Bucket)</h2>

      <div className="space-y-2">
        <p>可用令牌: {availableTokens.toFixed(1)} / 10</p>
        <p>成功请求: {requestCount}</p>
        <p>被拒绝请求: {rejectedCount}</p>
      </div>

      {/* 令牌可视化 */}
      <div className="flex gap-1 flex-wrap">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className={`w-6 h-6 rounded ${
              i < availableTokens ? 'bg-green-500' : 'bg-gray-300'
            }`}
          />
        ))}
      </div>

      <div className="space-x-2">
        <Button onClick={handleRequest}>发送请求 (1 令牌)</Button>
        <Button onClick={handleBurstRequest}>突发请求 (5 令牌)</Button>
        <Button variant="ghost" onClick={reset}>重置</Button>
      </div>

      <p className="text-sm text-gray-600">
        令牌桶：容量 10，每秒填充 2 个令牌。允许突发流量，但长期平均速率受限。
      </p>
    </div>
  );
}

// ============================================================================
// 示例 4: 滑动窗口 (Sliding Window)
// ============================================================================

export function Example4_SlidingWindow() {
  const [requestCount, setRequestCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [currentCount, setCurrentCount] = useState(0);
  const [waitTime, setWaitTime] = useState(0);

  // 滑动窗口：1 秒内最多 5 个请求
  const { tryExecute, getRequestCount, getWaitTime, reset } = useSlidingWindow(1000, 5);

  // 定期更新状态
  React.useEffect(() => {
    const interval = setInterval(() => {
      setCurrentCount(getRequestCount());
      setWaitTime(getWaitTime());
    }, 100);

    return () => clearInterval(interval);
  }, [getRequestCount, getWaitTime]);

  const handleRequest = () => {
    if (tryExecute(() => {
      setRequestCount((prev) => prev + 1);
      console.log('请求成功');
    })) {
      console.log('✅ 请求已发送');
    } else {
      setRejectedCount((prev) => prev + 1);
      console.log(`❌ 限流中，需等待 ${waitTime}ms`);
    }
  };

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-2xl font-bold">滑动窗口 (Sliding Window)</h2>

      <div className="space-y-2">
        <p>当前窗口请求数: {currentCount} / 5</p>
        <p>成功请求: {requestCount}</p>
        <p>被拒绝请求: {rejectedCount}</p>
        {waitTime > 0 && (
          <p className="text-yellow-500">
            ⏳ 需等待 {waitTime.toFixed(0)}ms 后再试
          </p>
        )}
      </div>

      {/* 窗口可视化 */}
      <div className="flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`w-8 h-8 rounded ${
              i < currentCount ? 'bg-blue-500' : 'bg-gray-300'
            }`}
          />
        ))}
      </div>

      <div className="space-x-2">
        <Button onClick={handleRequest} disabled={waitTime > 0}>
          发送请求
        </Button>
        <Button variant="ghost" onClick={reset}>重置</Button>
      </div>

      <p className="text-sm text-gray-600">
        滑动窗口：1 秒内最多 5 个请求。平滑限流，适合精确控制速率。
      </p>
    </div>
  );
}

// ============================================================================
// 示例 5: WebSocket 消息发送限流
// ============================================================================

export function Example5_WebSocketRateLimit() {
  const [sentCount, setSentCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [strategy, setStrategy] = React.useState<'tokenBucket' | 'slidingWindow'>('tokenBucket');
  const [status, setStatus] = React.useState<{ available: number; waiting?: number }>({
    available: 10,
  });

  // 创建限流器
  const limiterRef = React.useRef<WebSocketRateLimiter | null>(null);

  React.useEffect(() => {
    if (strategy === 'tokenBucket') {
      limiterRef.current = new WebSocketRateLimiter({
        strategy: 'tokenBucket',
        tokenBucket: { capacity: 10, refillRate: 5 },
      });
    } else {
      limiterRef.current = new WebSocketRateLimiter({
        strategy: 'slidingWindow',
        slidingWindow: { windowSize: 1000, maxRequests: 5 },
      });
    }
  }, [strategy]);

  // 定期更新状态
  React.useEffect(() => {
    const interval = setInterval(() => {
      if (limiterRef.current) {
        setStatus(limiterRef.current.getStatus());
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  const sendMessage = () => {
    if (!limiterRef.current) return;

    if (limiterRef.current.trySend(() => {
      setSentCount((prev) => prev + 1);
      console.log('✅ 消息已发送');
    })) {
      console.log('✅ 发送成功');
    } else {
      setRejectedCount((prev) => prev + 1);
      console.log('❌ 限流中');
    }
  };

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-2xl font-bold">WebSocket 消息发送限流</h2>

      <div className="space-y-2">
        <select
          value={strategy}
          onChange={(e) => setStrategy(e.target.value as 'tokenBucket' | 'slidingWindow')}
          className="border rounded px-3 py-2"
        >
          <option value="tokenBucket">令牌桶</option>
          <option value="slidingWindow">滑动窗口</option>
        </select>

        <p>策略: {strategy === 'tokenBucket' ? '令牌桶 (容量10, 5令牌/秒)' : '滑动窗口 (1秒内最多5个)'}</p>
        <p>
          {strategy === 'tokenBucket'
            ? `可用令牌: ${status.available.toFixed(1)} / 10`
            : `当前请求: ${status.available} / 5`
          }
        </p>
        {status.waiting !== undefined && status.waiting > 0 && (
          <p className="text-yellow-500">
            ⏳ 需等待 {status.waiting.toFixed(0)}ms 后再试
          </p>
        )}
        <p>已发送: {sentCount}</p>
        <p>被拒绝: {rejectedCount}</p>
      </div>

      <div className="space-x-2">
        <Button onClick={sendMessage}>发送消息</Button>
        <Button
          variant="secondary"
          onClick={() => {
            limiterRef.current?.reset();
            setSentCount(0);
            setRejectedCount(0);
          }}
        >
          重置
        </Button>
      </div>

      <p className="text-sm text-gray-600">
        WebSocket 限流器：支持令牌桶和滑动窗口两种策略，防止消息发送过快。
      </p>
    </div>
  );
}

// ============================================================================
// 示例 6: 参数同步中的限流使用
// ============================================================================

export function Example6_ParameterSyncWithRateLimit() {
  const [paramValue, setParamValue] = useState(50);
  const [syncCount, setSyncCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);

  // 使用令牌桶限制参数更新频率
  const { tryExecute, getAvailableTokens } = useTokenBucket(5, 10);

  const handleParameterChange = (value: number) => {
    setParamValue(value);

    // 限制参数同步频率（每秒最多 10 次更新）
    if (tryExecute(() => {
      // 模拟发送参数更新到后端
      setSyncCount((prev) => prev + 1);
      console.log('参数已同步:', value);
    })) {
      console.log('✅ 参数同步成功');
    } else {
      setRejectedCount((prev) => prev + 1);
      console.log('⏳ 参数同步限流中');
    }
  };

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-2xl font-bold">参数同步限流</h2>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">
            质量参数: {paramValue} kg
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={paramValue}
            onChange={(e) => handleParameterChange(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="space-y-2">
          <p>同步成功: {syncCount} 次</p>
          <p>被限流: {rejectedCount} 次</p>
          <p>可用令牌: {getAvailableTokens().toFixed(1)} / 5</p>
        </div>
      </div>

      <p className="text-sm text-gray-600">
        参数限流：防止用户快速拖动滑块时发送过多参数更新请求。
      </p>
    </div>
  );
}

// ============================================================================
// 示例 7: 完整的限流对比
// ============================================================================

export function Example7_RateLimitComparison() {
  return (
    <div className="p-6 space-y-8">
      <h1 className="text-3xl font-bold">限流策略对比</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border rounded-lg p-4">
          <h3 className="text-xl font-semibold mb-4">节流 (Throttle)</h3>
          <Example1_Throttle />
        </div>

        <div className="border rounded-lg p-4">
          <h3 className="text-xl font-semibold mb-4">防抖 (Debounce)</h3>
          <Example2_Debounce />
        </div>

        <div className="border rounded-lg p-4">
          <h3 className="text-xl font-semibold mb-4">令牌桶 (Token Bucket)</h3>
          <Example3_TokenBucket />
        </div>

        <div className="border rounded-lg p-4">
          <h3 className="text-xl font-semibold mb-4">滑动窗口 (Sliding Window)</h3>
          <Example4_SlidingWindow />
        </div>
      </div>

      <div className="border rounded-lg p-4">
        <h3 className="text-xl font-semibold mb-4">WebSocket 限流</h3>
        <Example5_WebSocketRateLimit />
      </div>
    </div>
  );
}
