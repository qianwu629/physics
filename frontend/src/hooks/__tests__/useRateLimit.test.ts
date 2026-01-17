/**
 * useRateLimit Hooks 单元测试
 * 测试节流、防抖、令牌桶和滑动窗口功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  useThrottle,
  useDebounceFn,
  TokenBucket,
  SlidingWindow,
  useTokenBucket,
  useSlidingWindow,
} from '../useRateLimit';

describe('useThrottle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('应该节流函数调用', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottle(callback, 1000));

    // 第一次调用应该立即执行
    result.current('arg1');
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('arg1');

    // 在节流期间内的调用应该被忽略
    result.current('arg2');
    result.current('arg3');
    expect(callback).toHaveBeenCalledTimes(1);

    // 前进到节流期结束
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    // 节流期结束后的调用应该执行
    result.current('arg4');
    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback).toHaveBeenCalledWith('arg4');
  });

  it('应该支持取消待执行的调用', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottle(callback, 1000));

    result.current('arg1');
    expect(callback).toHaveBeenCalledTimes(1);

    // 取消待执行的调用
    act(() => {
      result.current.cancel();
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    // 不应该再次执行
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('应该正确跟踪待执行状态', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useThrottle(callback, 1000));

    result.current('arg1');
    expect(result.current.isPending).toBe(false);

    result.current('arg2');
    expect(result.current.isPending).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.isPending).toBe(false);
  });
});

describe('useDebounceFn', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('应该防抖函数调用', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDebounceFn(callback, 500));

    // 第一次调用不会立即执行
    result.current('arg1');
    expect(callback).not.toHaveBeenCalled();

    // 在延迟期间的调用会重置计时器
    act(() => {
      vi.advanceTimersByTime(400);
    });
    result.current('arg2');
    expect(callback).not.toHaveBeenCalled();

    // 只有在延迟期满后没有新调用时才执行
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('arg2');
  });

  it('应该支持立即执行', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDebounceFn(callback, 500));

    // 立即执行第一次调用
    result.current('arg1');
    act(() => {
      result.current.flush();
    });

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('arg1');
  });

  it('应该支持取消待执行的调用', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDebounceFn(callback, 500));

    result.current('arg1');

    // 取消待执行的调用
    act(() => {
      result.current.cancel();
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(callback).not.toHaveBeenCalled();
  });
});

describe('TokenBucket', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('应该正确消耗和填充令牌', () => {
    const bucket = new TokenBucket(10, 1); // 容量 10，每秒填充 1 个

    // 初始应该有 10 个令牌
    expect(bucket.tryConsume(5)).toBe(true);
    expect(bucket.tokens).toBe(5);

    // 消耗超过容量的令牌应该失败
    expect(bucket.tryConsume(10)).toBe(false);
    expect(bucket.tokens).toBe(5);

    // 前进 1 秒，应该填充 1 个令牌
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    bucket.fill();
    expect(bucket.tokens).toBe(6);
  });

  it('应该支持等待令牌', async () => {
    const bucket = new TokenBucket(1, 1); // 容量 1，每秒填充 1 个

    // 消耗唯一的令牌
    expect(bucket.tryConsume(1)).toBe(true);

    // 等待令牌的 Promise
    let resolved = false;
    bucket.waitForTokens(1).then(() => {
      resolved = true;
    });

    // 前进 1 秒，应该填充令牌并 resolve
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    bucket.fill();

    // 需要等待微任务队列
    await act(async () => {
      await new Promise(resolve => setImmediate(resolve));
    });

    expect(resolved).toBe(true);
  });

  it('应该能够获取等待时间', () => {
    const bucket = new TokenBucket(5, 5); // 容量 5，每秒填充 5 个

    // 消耗所有令牌
    bucket.tryConsume(5);

    // 需要 3 个令牌，应该等待 0.6 秒
    const waitTime = bucket.getWaitTime(3);
    expect(waitTime).toBeCloseTo(600, 0); // 600ms
  });
});

describe('SlidingWindow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('应该正确限制请求速率', () => {
    const window = new SlidingWindow(1000, 5); // 1 秒内最多 5 个请求

    // 前 5 个请求应该成功
    for (let i = 0; i < 5; i++) {
      expect(window.tryRecord()).toBe(true);
    }

    // 第 6 个请求应该被拒绝
    expect(window.tryRecord()).toBe(false);

    // 前进 500ms，仍然应该被拒绝
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(window.tryRecord()).toBe(false);

    // 前进到 1000ms，最早的请求应该过期
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(window.tryRecord()).toBe(true);
  });

  it('应该能够获取等待时间', () => {
    const window = new SlidingWindow(1000, 5); // 1 秒内最多 5 个请求

    // 记录 5 个请求
    for (let i = 0; i < 5; i++) {
      window.tryRecord();
    }

    // 需要等待最早的请求过期
    const waitTime = window.getWaitTime();
    expect(waitTime).toBeCloseTo(1000, 0);
  });

  it('应该能够重置窗口', () => {
    const window = new SlidingWindow(1000, 5);

    // 记录 5 个请求
    for (let i = 0; i < 5; i++) {
      window.tryRecord();
    }

    // 第 6 个请求应该被拒绝
    expect(window.tryRecord()).toBe(false);

    // 重置窗口
    window.reset();

    // 现在应该能够记录请求
    expect(window.tryRecord()).toBe(true);
  });
});

describe('useTokenBucket', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('应该提供令牌桶 Hook 封装', () => {
    const { result } = renderHook(() =>
      useTokenBucket({ capacity: 10, refillRate: 1 })
    );

    expect(result.current.tryConsume(5)).toBe(true);
    expect(result.current.tokens).toBe(5);
    expect(result.current.tryConsume(10)).toBe(false);
  });

  it('应该自动填充令牌', () => {
    const { result } = renderHook(() =>
      useTokenBucket({ capacity: 10, refillRate: 5 })
    );

    // 消耗所有令牌
    result.current.tryConsume(10);

    // 前进 200ms，应该填充 1 个令牌
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(result.current.tokens).toBe(1);
  });
});

describe('useSlidingWindow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('应该提供滑动窗口 Hook 封装', () => {
    const { result } = renderHook(() =>
      useSlidingWindow({ windowSize: 1000, maxRequests: 5 })
    );

    // 前 5 个请求应该成功
    for (let i = 0; i < 5; i++) {
      expect(result.current.tryRecord()).toBe(true);
    }

    // 第 6 个请求应该被拒绝
    expect(result.current.tryRecord()).toBe(false);
  });

  it('应该自动清理过期记录', () => {
    const { result } = renderHook(() =>
      useSlidingWindow({ windowSize: 1000, maxRequests: 5 })
    );

    // 记录 5 个请求
    for (let i = 0; i < 5; i++) {
      result.current.tryRecord();
    }

    // 前进到窗口外
    act(() => {
      vi.advanceTimersByTime(1001);
    });

    // 现在应该能够记录新请求
    expect(result.current.tryRecord()).toBe(true);
  });
});
