/**
 * useCopyToClipboard - 剪贴板操作
 */
import { useState, useCallback } from 'react';
import { copyToClipboard } from '@/utils/dom';

export function useCopyToClipboard(): [boolean, (text: string) => Promise<void>] {
  const [isCopied, setIsCopied] = useState(false);

  const copy = useCallback(async (text: string) => {
    const success = await copyToClipboard(text);
    setIsCopied(success);

    if (success) {
      // 2 秒后重置状态
      setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    }
  }, []);

  return [isCopied, copy];
}
