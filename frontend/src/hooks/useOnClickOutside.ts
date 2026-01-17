/**
 * useOnClickOutside - 点击外部关闭
 */
import { useEffect, RefObject } from 'react';

export function useOnClickOutside(
  refs: RefObject<HTMLElement>[],
  handler: (event: Event) => void,
  enabled = true
): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    const listener = (event: Event) => {
      // 检查点击是否在所有 ref 元素外部
      const isOutside = refs.every(ref => {
        const element = ref.current;
        if (!element) {
          return true;
        }
        return !element.contains(event.target as Node);
      });

      if (isOutside) {
        handler(event);
      }
    };

    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);

    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [refs, handler, enabled]);
}
