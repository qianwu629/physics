import React from 'react';
import { Toast, ToastProps } from './Toast';

export interface ToastContainerProps {
  toasts: ToastProps[];
  onClose: (id: string) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center';
}

const positionStyles: Record<
  Exclude<ToastContainerProps['position'], undefined>,
  string
> = {
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
};

/**
 * Toast 容器组件
 * 管理多个 Toast 通知的显示位置和布局
 */
export function ToastContainer({ toasts, onClose, position = 'top-right' }: ToastContainerProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="toast-container"
      className={`
        fixed z-50 flex flex-col gap-2
        ${positionStyles[position]}
      `}
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} {...toast} onClose={onClose} />
      ))}
    </div>
  );
}
