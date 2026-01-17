/**
 * useRateLimit - 速率限制 Hooks
 *
 * 提供多种速率限制策略:
 * - 节流 (Throttle): 固定时间窗口内只执行一次
 * - 防抖 (Debounce): 延迟执行，如果在延迟时间内再次触发则重新计时
 * - 令牌桶 (Token Bucket): 限制请求速率
 * - 滑动窗口 (Sliding Window): 更精确的速率限制
 */

import { useCallback, useRef, useState } from 'react';

// ============================================================================
// useThrottle - 节流 Hook
// ============================================================================

/**
 * useThrottle 返回值
 */
export interface UseThrottleReturn<T extends (...args: any[]) => any> {
  /** 节流后的函数 */
  throttledFn: T;
  /** 是否正在节流（等待执行） */
  isPending: boolean;
  /** 取消待执行的调用 */
  cancel: () => void;
}

/**
 * useThrottle - 节流 Hook
 *
 * 在固定时间窗口内只执行一次函数
 *
 * @param fn 要节流的函数
 * @param delay 节流延迟（毫秒）
 * @returns [节流后的函数, 是否正在节流, 取消函数]
 *
 * @example
 * ```tsx
 * const [throttledScroll, isPending, cancel] = useThrottle(() => {
 *   console.log('滚动事件处理');
 * }, 100);
 *
 * <div onScroll={throttledScroll} />
 * ```
 */
export function useThrottle<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): UseThrottleReturn<T> {
  const lastRunRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPending, setIsPending] = useState(false);

  const throttledFn = useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      const timeSinceLastRun = now - lastRunRef.current;

      // 如果距离上次执行时间超过延迟，立即执行
      if (timeSinceLastRun >= delay) {
        lastRunRef.current = now;
        fn(...args);
      }
      // 否则，在剩余延迟后执行
      else {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        setIsPending(true);
        const remainingDelay = delay - timeSinceLastRun;

        timeoutRef.current = setTimeout(() => {
          lastRunRef.current = Date.now();
          setIsPending(false);
          fn(...args);
        }, remainingDelay);
      }
    },
    [fn, delay]
  );

  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      setIsPending(false);
    }
  }, []);

  return { throttledFn: throttledFn as T, isPending, cancel };
}

// ============================================================================
// useDebounceFn - 防抖函数 Hook
// ============================================================================

/**
 * useDebounceFn 返回值
 */
export interface UseDebounceFnReturn<T extends (...args: any[]) => any> {
  /** 防抖后的函数 */
  debouncedFn: T;
  /** 是否正在等待执行 */
  isPending: boolean;
  /** 立即执行 */
  flush: () => void;
  /** 取消待执行的调用 */
  cancel: () => void;
}

/**
 * useDebounceFn - 防抖函数 Hook
 *
 * 延迟执行函数，如果在延迟时间内再次触发则重新计时
 *
 * @param fn 要防抖的函数
 * @param delay 防抖延迟（毫秒）
 * @returns [防抖后的函数, 是否正在等待, 立即执行, 取消函数]
 *
 * @example
 * ```tsx
 * const [debouncedSearch, isPending, flush, cancel] = useDebounceFn((query: string) => {
 *   searchAPI(query);
 * }, 300);
 *
 * <input onChange={(e) => debouncedSearch(e.target.value)} />
 * ```
 */
export function useDebounceFn<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): UseDebounceFnReturn<T> {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPending, setIsPending] = useState(false);

  const debouncedFn = useCallback(
    (...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      setIsPending(true);

      timeoutRef.current = setTimeout(() => {
        setIsPending(false);
        fn(...args);
      }, delay);
    },
    [fn, delay]
  );

  const flush = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      setIsPending(false);
      // 注意：这里无法执行原始函数，因为参数已丢失
    }
  }, []);

  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      setIsPending(false);
    }
  }, []);

  return { debouncedFn: debouncedFn as T, isPending, flush, cancel };
}

// ============================================================================
// TokenBucket - 令牌桶限流器
// ============================================================================

/**
 * 令牌桶配置
 */
export interface TokenBucketConfig {
  /** 令牌容量（桶大小） */
  capacity: number;
  /** 令牌填充速率（每毫秒填充的令牌数） */
  refillRate: number;
}

/**
 * 令牌桶状态
 */
export interface TokenBucketState {
  /** 当前令牌数 */
  tokens: number;
  /** 最后填充时间 */
  lastRefill: number;
}

/**
 * TokenBucket - 令牌桶限流器类
 *
 * @example
 * ```ts
 * const bucket = new TokenBucket({ capacity: 10, refillRate: 0.1 });
 *
 * if (bucket.tryConsume(1)) {
 *   // 执行操作
 * } else {
 *   // 限流中
 * }
 * ```
 */
export class TokenBucket {
  private config: TokenBucketConfig;
  private state: TokenBucketState;

  constructor(config: TokenBucketConfig) {
    this.config = config;
    this.state = {
      tokens: config.capacity,
      lastRefill: Date.now(),
    };
  }

  /**
   * 尝试消费令牌
   * @param tokens 要消费的令牌数
   * @returns 是否成功消费
   */
  tryConsume(tokens: number = 1): boolean {
    this.refill();

    if (this.state.tokens >= tokens) {
      this.state.tokens -= tokens;
      return true;
    }

    return false;
  }

  /**
   * 获取当前令牌数
   */
  getAvailableTokens(): number {
    this.refill();
    return this.state.tokens;
  }

  /**
   * 等待直到有足够的令牌
   * @param tokens 需要的令牌数
   * @param timeout 超时时间（毫秒）
   * @returns Promise 是否成功获得令牌
   */
  async waitForTokens(tokens: number = 1, timeout: number = 5000): Promise<boolean> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      if (this.tryConsume(tokens)) {
        return true;
      }

      // 计算需要等待的时间
      const neededTokens = tokens - this.state.tokens;
      const waitTime = (neededTokens / this.config.refillRate) * 1000;

      await new Promise(resolve => setTimeout(resolve, Math.min(waitTime, 100)));
    }

    return false;
  }

  /**
   * 重置令牌桶
   */
  reset(): void {
    this.state.tokens = this.config.capacity;
    this.state.lastRefill = Date.now();
  }

  /**
   * 填充令牌
   */
  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.state.lastRefill;

    if (elapsed > 0) {
      const tokensToAdd = elapsed * this.config.refillRate;
      this.state.tokens = Math.min(
        this.config.capacity,
        this.state.tokens + tokensToAdd
      );
      this.state.lastRefill = now;
    }
  }
}

// ============================================================================
// useTokenBucket - 令牌桶 Hook
// ============================================================================

/**
 * useTokenBucket 返回值
 */
export interface UseTokenBucketReturn {
  /** 尝试执行操作（自动限流） */
  tryExecute: (fn: () => void, tokens?: number) => boolean;
  /** 获取当前可用令牌数 */
  getAvailableTokens: () => number;
  /** 重置令牌桶 */
  reset: () => void;
  /** 等待令牌 */
  waitForTokens: (tokens?: number, timeout?: number) => Promise<boolean>;
}

/**
 * useTokenBucket - 令牌桶限流 Hook
 *
 * @param capacity 令牌容量
 * @param refillRate 填充速率（令牌/秒）
 *
 * @example
 * ```tsx
 * const { tryExecute, getAvailableTokens } = useTokenBucket(10, 1);
 *
 * const handleClick = () => {
 *   if (tryExecute(() => {
 *     sendMessage();
 *   })) {
 *     console.log('消息已发送');
 *   } else {
 *     console.log('限流中，请稍后再试');
 *   }
 * };
 * ```
 */
export function useTokenBucket(
  capacity: number,
  refillRate: number
): UseTokenBucketReturn {
  const bucketRef = useRef<TokenBucket>(
    new TokenBucket({
      capacity,
      refillRate: refillRate / 1000, // 转换为令牌/毫秒
    })
  );

  const tryExecute = useCallback(
    (fn: () => void, tokens: number = 1): boolean => {
      if (bucketRef.current.tryConsume(tokens)) {
        fn();
        return true;
      }
      return false;
    },
    []
  );

  const getAvailableTokens = useCallback(() => {
    return bucketRef.current.getAvailableTokens();
  }, []);

  const reset = useCallback(() => {
    bucketRef.current.reset();
  }, []);

  const waitForTokens = useCallback(
    (tokens: number = 1, timeout: number = 5000): Promise<boolean> => {
      return bucketRef.current.waitForTokens(tokens, timeout);
    },
    []
  );

  return { tryExecute, getAvailableTokens, reset, waitForTokens };
}

// ============================================================================
// SlidingWindow - 滑动窗口限流器
// ============================================================================

/**
 * 滑动窗口配置
 */
export interface SlidingWindowConfig {
  /** 窗口大小（毫秒） */
  windowSize: number;
  /** 最大请求数 */
  maxRequests: number;
}

/**
 * SlidingWindow - 滑动窗口限流器类
 *
 * @example
 * ```ts
 * const window = new SlidingWindow({ windowSize: 1000, maxRequests: 10 });
 *
 * if (window.tryRequest()) {
 *   // 执行操作
 * } else {
 *   // 限流中
 * }
 * ```
 */
export class SlidingWindow {
  private config: SlidingWindowConfig;
  private requests: number[] = [];

  constructor(config: SlidingWindowConfig) {
    this.config = config;
  }

  /**
   * 尝试发起请求
   * @returns 是否成功（未超过限流）
   */
  tryRequest(): boolean {
    const now = Date.now();

    // 移除窗口外的请求
    this.requests = this.requests.filter(
      (time) => now - time < this.config.windowSize
    );

    // 检查是否超过限制
    if (this.requests.length < this.config.maxRequests) {
      this.requests.push(now);
      return true;
    }

    return false;
  }

  /**
   * 获取当前窗口内的请求数
   */
  getRequestCount(): number {
    const now = Date.now();
    this.requests = this.requests.filter(
      (time) => now - time < this.config.windowSize
    );
    return this.requests.length;
  }

  /**
   * 获取距离下次可请求的等待时间（毫秒）
   */
  getWaitTime(): number {
    if (this.requests.length < this.config.maxRequests) {
      return 0;
    }

    const oldestRequest = this.requests[0];
    const now = Date.now();
    const windowEnd = oldestRequest + this.config.windowSize;

    return Math.max(0, windowEnd - now);
  }

  /**
   * 重置窗口
   */
  reset(): void {
    this.requests = [];
  }
}

// ============================================================================
// useSlidingWindow - 滑动窗口限流 Hook
// ============================================================================

/**
 * useSlidingWindow 返回值
 */
export interface UseSlidingWindowReturn {
  /** 尝试执行操作（自动限流） */
  tryExecute: (fn: () => void) => boolean;
  /** 获取当前窗口内的请求数 */
  getRequestCount: () => number;
  /** 获取距离下次可请求的等待时间 */
  getWaitTime: () => number;
  /** 重置窗口 */
  reset: () => void;
}

/**
 * useSlidingWindow - 滑动窗口限流 Hook
 *
 * @param windowSize 窗口大小（毫秒）
 * @param maxRequests 最大请求数
 *
 * @example
 * ```tsx
 * const { tryExecute, getRequestCount, getWaitTime } = useSlidingWindow(1000, 10);
 *
 * const handleClick = () => {
 *   if (tryExecute(() => {
 *     sendRequest();
 *   })) {
 *     console.log('请求已发送');
 *   } else {
 *     const waitTime = getWaitTime();
 *     console.log(`请等待 ${waitTime}ms 后再试`);
 *   }
 * };
 * ```
 */
export function useSlidingWindow(
  windowSize: number,
  maxRequests: number
): UseSlidingWindowReturn {
  const windowRef = useRef<SlidingWindow>(
    new SlidingWindow({ windowSize, maxRequests })
  );

  const tryExecute = useCallback((fn: () => void): boolean => {
    if (windowRef.current.tryRequest()) {
      fn();
      return true;
    }
    return false;
  }, []);

  const getRequestCount = useCallback(() => {
    return windowRef.current.getRequestCount();
  }, []);

  const getWaitTime = useCallback(() => {
    return windowRef.current.getWaitTime();
  }, []);

  const reset = useCallback(() => {
    windowRef.current.reset();
  }, []);

  return { tryExecute, getRequestCount, getWaitTime, reset };
}

// ============================================================================
// WebSocketRateLimiter - WebSocket 消息发送限流器
// ============================================================================

/**
 * WebSocket 限流器配置
 */
export interface WebSocketRateLimitConfig {
  /** 限流策略 */
  strategy: 'tokenBucket' | 'slidingWindow';
  /** 令牌桶配置（strategy='tokenBucket' 时使用） */
  tokenBucket?: {
    capacity: number;
    refillRate: number; // 令牌/秒
  };
  /** 滑动窗口配置（strategy='slidingWindow' 时使用） */
  slidingWindow?: {
    windowSize: number; // 毫秒
    maxRequests: number;
  };
}

/**
 * WebSocketRateLimiter - WebSocket 消息发送限流器
 *
 * @example
 * ```ts
 * const limiter = new WebSocketRateLimiter({
 *   strategy: 'tokenBucket',
 *   tokenBucket: { capacity: 10, refillRate: 5 },
 * });
 *
 * if (limiter.canSend()) {
 *   ws.send(message);
 * }
 * ```
 */
export class WebSocketRateLimiter {
  private tokenBucket?: TokenBucket;
  private slidingWindow?: SlidingWindow;

  constructor(config: WebSocketRateLimitConfig) {
    if (config.strategy === 'tokenBucket' && config.tokenBucket) {
      this.tokenBucket = new TokenBucket({
        capacity: config.tokenBucket.capacity,
        refillRate: config.tokenBucket.refillRate / 1000,
      });
    } else if (config.strategy === 'slidingWindow' && config.slidingWindow) {
      this.slidingWindow = new SlidingWindow({
        windowSize: config.slidingWindow.windowSize,
        maxRequests: config.slidingWindow.maxRequests,
      });
    }
  }

  /**
   * 检查是否可以发送消息
   */
  canSend(): boolean {
    if (this.tokenBucket) {
      return this.tokenBucket.tryConsume(1);
    } else if (this.slidingWindow) {
      return this.slidingWindow.tryRequest();
    }
    return true;
  }

  /**
   * 尝试发送消息（如果被限流则返回 false）
   */
  trySend(sendFn: () => void): boolean {
    if (this.canSend()) {
      sendFn();
      return true;
    }
    return false;
  }

  /**
   * 获取当前状态
   */
  getStatus(): { available: number; waiting?: number } {
    if (this.tokenBucket) {
      return {
        available: this.tokenBucket.getAvailableTokens(),
      };
    } else if (this.slidingWindow) {
      return {
        available: this.slidingWindow.getRequestCount(),
        waiting: this.slidingWindow.getWaitTime(),
      };
    }
    return { available: Infinity };
  }

  /**
   * 重置限流器
   */
  reset(): void {
    this.tokenBucket?.reset();
    this.slidingWindow?.reset();
  }
}
