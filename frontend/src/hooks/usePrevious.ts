/**
 * usePrevious - 获取上一次的值
 */
import { useRef, useEffect } from 'react';

export function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T>();

  // 在 effect 中更新 ref，确保在渲染后执行
  useEffect(() => {
    ref.current = value;
  }, [value]);

  // 返回上一次的值（首次渲染时返回 undefined）
  return ref.current;
}
