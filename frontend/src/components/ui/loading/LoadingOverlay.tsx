import React from 'react';
import { Spinner } from './Spinner';

export interface LoadingOverlayProps {
  isLoading: boolean;
  message?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * LoadingOverlay 全屏加载遮罩
 * 用于覆盖整个区域显示加载状态
 */
export function LoadingOverlay({
  isLoading,
  message = '加载中...',
  size = 'lg',
  className,
}: LoadingOverlayProps) {
  if (!isLoading) {
    return null;
  }

  return (
    <div
      data-testid="loading-overlay"
      className={classNames(
        'absolute inset-0 z-50',
        'flex flex-col items-center justify-center gap-4',
        'bg-gray-900/80 backdrop-blur-sm',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <Spinner size={size} color="primary" />
      {message && (
        <p className="text-gray-300 text-sm font-medium">{message}</p>
      )}
    </div>
  );
}
