/**
 * useInterval - 定时器管理
 */
import { useEffect, useRef } from 'react';

export function useInterval(
  callback: () => void,
  delay: number | null,
  immediate = false
): void {
  const savedCallback = useRef(callback);

  // 记住最新的 callback
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  // 设置 interval
  useEffect(() => {
    if (delay === null) {
      return;
    }

    if (immediate) {
      savedCallback.current();
    }

    const tick = () => {
      savedCallback.current();
    };

    const id = setInterval(tick, delay);
    return () => clearInterval(id);
  }, [delay, immediate]);
}
