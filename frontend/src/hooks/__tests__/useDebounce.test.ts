/**
 * useDebounce Hook 单元测试
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useDebounce } from '../useDebounce';

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('应该返回初始值', () => {
    const { result } = renderHook(() => useDebounce('initial', 500));
    expect(result.current).toBe('initial');
  });

  it('应该在延迟后更新值', async () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 500 } }
    );

    expect(result.current).toBe('initial');

    rerender({ value: 'updated', delay: 500 });
    expect(result.current).toBe('initial');

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe('updated');
  });

  it('应该在多次更新后只保留最后的值', async () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 500 } }
    );

    rerender({ value: 'update1', delay: 500 });
    act(() => vi.advanceTimersByTime(200));
    
    rerender({ value: 'update2', delay: 500 });
    act(() => vi.advanceTimersByTime(200));
    
    rerender({ value: 'update3', delay: 500 });
    act(() => vi.advanceTimersByTime(200));

    // 总共经过 600ms，超过 500ms 延迟
    expect(result.current).toBe('update3');
  });

  it('应该支持不同的延迟时间', async () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 1000 } }
    );

    rerender({ value: 'updated', delay: 1000 });
    act(() => vi.advanceTimersByTime(500));

    // 500ms 未达到 1000ms 延迟
    expect(result.current).toBe('initial');

    act(() => vi.advanceTimersByTime(500));

    // 1000ms 达到延迟
    expect(result.current).toBe('updated');
  });

  it('应该支持延迟为 0', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 0 } }
    );

    rerender({ value: 'updated', delay: 0 });
    expect(result.current).toBe('updated');
  });
});
