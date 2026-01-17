import React, { useEffect, useState } from 'react';
import { createLogger } from '@/utils/logger';

const logger = createLogger('Toast');

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  onClose?: (id: string) => void;
}

const typeConfig: Record<ToastType, { bgColor: string; icon: string }> = {
  success: { bgColor: 'bg-green-500', icon: '✓' },
  error: { bgColor: 'bg-red-500', icon: '✕' },
  warning: { bgColor: 'bg-yellow-500', icon: '⚠' },
  info: { bgColor: 'bg-blue-500', icon: 'ℹ' },
};

/**
 * Toast 单条通知组件
 * 显示成功、错误、警告、信息等消息
 */
export function Toast({ id, type, title, message, duration = 3000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // 入场动画
    requestAnimationFrame(() => {
      setIsVisible(true);
    });

    // 自动关闭定时器
    const timer = setTimeout(() => {
      handleClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration]);

  const handleClose = (): void => {
    setIsExiting(true);
    setTimeout(() => {
      onClose?.(id);
    }, 300); // 等待退场动画完成
  };

  const config = typeConfig[type];

  return (
    <div
      data-testid={`toast-${id}`}
      className={`
        flex items-start gap-3 p-4 rounded-lg shadow-xl
        ${config.bgColor} text-white
        transition-all duration-300 ease-out
        ${isVisible && !isExiting ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full'}
        ${isExiting ? 'scale-95' : 'scale-100'}
      `}
      style={{ minWidth: '320px', maxWidth: '480px' }}
    >
      {/* 图标 */}
      <span className="flex-shrink-0 text-xl" aria-label={`${type} icon`}>
        {config.icon}
      </span>

      {/* 内容 */}
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-sm">{title}</h4>
        {message && <p className="text-sm opacity-90 mt-1">{message}</p>}
      </div>

      {/* 关闭按钮 */}
      <button
        onClick={handleClose}
        className="flex-shrink-0 opacity-70 hover:opacity-100 transition-opacity"
        aria-label="关闭通知"
      >
        ✕
      </button>
    </div>
  );
}
