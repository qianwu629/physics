/**
 * useToggle Hook 单元测试
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useToggle } from '../useToggle';

describe('useToggle', () => {
  it('应该初始化为 false', () => {
    const { result } = renderHook(() => useToggle());
    expect(result.current[0]).toBe(false);
  });

  it('应该支持自定义初始值', () => {
    const { result } = renderHook(() => useToggle(true));
    expect(result.current[0]).toBe(true);
  });

  it('应该正确切换状态', () => {
    const { result } = renderHook(() => useToggle());
    
    act(() => {
      result.current[1]();
    });
    expect(result.current[0]).toBe(true);
    
    act(() => {
      result.current[1]();
    });
    expect(result.current[0]).toBe(false);
  });

  it('应该支持设置特定值', () => {
    const { result } = renderHook(() => useToggle(false));
    
    act(() => {
      result.current[1](true);
    });
    expect(result.current[0]).toBe(true);
    
    act(() => {
      result.current[1](false);
    });
    expect(result.current[0]).toBe(false);
  });
});
