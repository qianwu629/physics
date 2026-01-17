import { useEffect } from 'react';
import { createLogger } from '@/utils/logger';

const logger = createLogger('useHotkey');

export type HotkeyOptions = {
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  enabled?: boolean;
  preventDefault?: boolean;
};

/**
 * 单个快捷键 Hook
 * 简化版的 useKeyboardShortcuts，用于单个快捷键
 */
export function useHotkey(
  key: string,
  handler: () => void,
  options: HotkeyOptions = {},
  deps: unknown[] = [],
): void {
  const {
    ctrlKey = false,
    shiftKey = false,
    altKey = false,
    metaKey = false,
    enabled = true,
    preventDefault = true,
  } = options;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (
        event.key.toLowerCase() === key.toLowerCase() &&
        event.ctrlKey === ctrlKey &&
        event.shiftKey === shiftKey &&
        event.altKey === altKey &&
        event.metaKey === metaKey
      ) {
        if (preventDefault) {
          event.preventDefault();
          event.stopPropagation();
        }

        logger.debug('触发快捷键:', key);
        handler();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [key, handler, ctrlKey, shiftKey, altKey, metaKey, enabled, preventDefault, ...deps]);
}
