import { useEffect, useRef, useCallback } from 'react';
import { createLogger } from '@/utils/logger';

const logger = createLogger('useKeyboardShortcuts');

export type KeyboardShortcut = {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  handler: () => void;
  description?: string;
};

export type KeyboardShortcutMap = Record<string, KeyboardShortcut>;

/**
 * 键盘快捷键 Hook
 * 用于管理全局或局部键盘快捷键
 */
export function useKeyboardShortcuts(
  shortcuts: KeyboardShortcut[],
  enabled = true,
  deps: unknown[] = [],
): void {
  const shortcutsRef = useRef(shortcuts);

  // 更新 ref
  useEffect(() => {
    shortcutsRef.current = shortcuts;
  }, [shortcuts, ...deps]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent): void => {
      if (!enabled) return;

      // 忽略在输入框中的按键
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      for (const shortcut of shortcutsRef.current) {
        if (
          event.key.toLowerCase() === shortcut.key.toLowerCase() &&
          (shortcut.ctrlKey === undefined || event.ctrlKey === shortcut.ctrlKey) &&
          (shortcut.shiftKey === undefined || event.shiftKey === shortcut.shiftKey) &&
          (shortcut.altKey === undefined || event.altKey === shortcut.altKey) &&
          (shortcut.metaKey === undefined || event.metaKey === shortcut.metaKey)
        ) {
          event.preventDefault();
          event.stopPropagation();

          logger.debug('触发快捷键:', shortcut.key, shortcut.description);
          shortcut.handler();

          break;
        }
      }
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, handleKeyDown]);
}

/**
 * 创建快捷键配置的辅助函数
 */
export function createShortcut(
  key: string,
  handler: () => void,
  options?: {
    ctrlKey?: boolean;
    shiftKey?: boolean;
    altKey?: boolean;
    metaKey?: boolean;
    description?: string;
  },
): KeyboardShortcut {
  return {
    key,
    handler,
    ctrlKey: options?.ctrlKey,
    shiftKey: options?.shiftKey,
    altKey: options?.altKey,
    metaKey: options?.metaKey,
    description: options?.description,
  };
}

/**
 * 获取快捷键显示文本
 */
export function getShortcutDisplayText(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];

  if (shortcut.ctrlKey) parts.push('Ctrl');
  if (shortcut.metaKey) parts.push('⌘');
  if (shortcut.shiftKey) parts.push('Shift');
  if (shortcut.altKey) parts.push('Alt');

  parts.push(shortcut.key.toUpperCase());

  return parts.join(' + ');
}
