/**
 * useLocalStorage Hook 单元测试
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLocalStorage } from '../useLocalStorage';

describe('useLocalStorage', () => {
  const TEST_KEY = 'test_key';

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('应该使用默认值初始化', () => {
    const { result } = renderHook(() => useLocalStorage(TEST_KEY, 'default'));
    expect(result.current[0]).toBe('default');
  });

  it('应该从 localStorage 读取已有值', () => {
    localStorage.setItem(TEST_KEY, JSON.stringify('existing'));
    const { result } = renderHook(() => useLocalStorage(TEST_KEY, 'default'));
    expect(result.current[0]).toBe('existing');
  });

  it('应该正确更新值', () => {
    const { result } = renderHook(() => useLocalStorage(TEST_KEY, 'default'));
    
    act(() => {
      result.current[1]('updated');
    });
    
    expect(result.current[0]).toBe('updated');
    expect(localStorage.getItem(TEST_KEY)).toBe(JSON.stringify('updated'));
  });

  it('应该支持对象类型', () => {
    const initialObj = { name: 'Test', value: 123 };
    const updatedObj = { name: 'Updated', value: 456 };
    
    const { result } = renderHook(() => useLocalStorage(TEST_KEY, initialObj));
    expect(result.current[0]).toEqual(initialObj);
    
    act(() => {
      result.current[1](updatedObj);
    });
    
    expect(result.current[0]).toEqual(updatedObj);
  });

  it('应该支持数组类型', () => {
    const initialArr = [1, 2, 3];
    const updatedArr = [4, 5, 6];
    
    const { result } = renderHook(() => useLocalStorage(TEST_KEY, initialArr));
    expect(result.current[0]).toEqual(initialArr);
    
    act(() => {
      result.current[1](updatedArr);
    });
    
    expect(result.current[0]).toEqual(updatedArr);
  });

  it('应该支持函数式更新', () => {
    const { result } = renderHook(() => useLocalStorage(TEST_KEY, 0));
    
    act(() => {
      result.current[1]((prev) => prev + 1);
    });
    
    expect(result.current[0]).toBe(1);
    
    act(() => {
      result.current[1]((prev) => prev * 2);
    });
    
    expect(result.current[0]).toBe(2);
  });

  it('应该正确处理 JSON 解析错误', () => {
    localStorage.setItem(TEST_KEY, 'invalid json');
    const { result } = renderHook(() => useLocalStorage(TEST_KEY, 'default'));
    expect(result.current[0]).toBe('default');
  });
});
