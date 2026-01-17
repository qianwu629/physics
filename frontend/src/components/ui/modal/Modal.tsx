import React, { useEffect, useRef, MouseEvent } from 'react';
import { createLogger } from '@/utils/logger';

const logger = createLogger('Modal');

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  dataTestId?: string;
}

const sizeStyles: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-full mx-4',
};

/**
 * Modal 对话框组件
 * 用于显示模态对话框，支持多种尺寸和关闭方式
 */
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  dataTestId = 'modal',
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      // 保存当前聚焦元素
      previousActiveElement.current = document.activeElement as HTMLElement;

      // 禁止背景滚动
      document.body.style.overflow = 'hidden';

      // 聚焦到 Modal
      modalRef.current?.focus();

      logger.debug('Modal 打开');
    } else {
      // 恢复背景滚动
      document.body.style.overflow = '';

      // 恢复焦点
      if (previousActiveElement.current) {
        previousActiveElement.current.focus();
      }

      logger.debug('Modal 关闭');
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, closeOnEscape, onClose]);

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (closeOnBackdropClick && event.target === event.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      data-testid={dataTestId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? `${dataTestId}-title` : undefined}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`
          relative bg-gray-800 rounded-lg shadow-xl
          ${sizeStyles[size]}
          w-full
          animate-in fade-in zoom-in duration-200
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between p-6 border-b border-gray-700">
            {title && (
              <h2 id={`${dataTestId}-title`} className="text-xl font-semibold text-white">
                {title}
              </h2>
            )}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors p-1 rounded hover:bg-gray-700"
                aria-label="关闭对话框"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        )}

        {/* 内容 */}
        <div className="p-6 text-gray-100">
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Modal 底部按钮区域组件
 */
export function ModalFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-3 mt-6 pt-6 border-t border-gray-700">
      {children}
    </div>
  );
}
