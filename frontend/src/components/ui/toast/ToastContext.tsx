import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { createLogger } from '@/utils/logger';
import { ToastProps, ToastType } from './Toast';

const logger = createLogger('ToastContext');

interface ToastContextValue {
  show: (toast: Omit<ToastProps, 'id'>) => string;
  success: (title: string, message?: string) => string;
  error: (title: string, message?: string) => string;
  warning: (title: string, message?: string) => string;
  info: (title: string, message?: string) => string;
  remove: (id: string) => void;
  clear: () => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let toastIdCounter = 0;

/**
 * Toast Provider 组件
 * 提供全局 Toast 通知功能
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
    logger.debug('移除 Toast:', id);
  }, []);

  const clear = useCallback(() => {
    setToasts([]);
    logger.debug('清空所有 Toast');
  }, []);

  const show = useCallback(
    (toast: Omit<ToastProps, 'id'>): string => {
      const id = `toast-${Date.now()}-${toastIdCounter++}`;
      const newToast: ToastProps = { ...toast, id };

      setToasts((prev) => [...prev, newToast]);
      logger.debug('显示 Toast:', id, toast);

      return id;
    },
    [],
  );

  const success = useCallback((title: string, message?: string): string => {
    return show({ type: 'success', title, message });
  }, [show]);

  const error = useCallback((title: string, message?: string): string => {
    return show({ type: 'error', title, message, duration: 5000 });
  }, [show]);

  const warning = useCallback((title: string, message?: string): string => {
    return show({ type: 'warning', title, message });
  }, [show]);

  const info = useCallback((title: string, message?: string): string => {
    return show({ type: 'info', title, message });
  }, [show]);

  const value: ToastContextValue = {
    show,
    success,
    error,
    warning,
    info,
    remove,
    clear,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  );
}

/**
 * useToast Hook
 * 在组件中使用 Toast 通知
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }

  return context;
}
