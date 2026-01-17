/**
 * Button - 按钮组件
 *
 * 通用的按钮组件，支持：
 * - 多种样式变体
 * - 多种尺寸
 * - 图标支持
 * - 加载状态
 * - 禁用状态
 */

import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** 按钮样式变体 */
  variant?: ButtonVariant;
  /** 按钮尺寸 */
  size?: ButtonSize;
  /** 是否为块级按钮（宽度 100%） */
  block?: boolean;
  /** 是否为加载状态 */
  loading?: boolean;
  /** 图标（React 元素） */
  icon?: React.ReactNode;
  /** 图标位置 */
  iconPosition?: 'left' | 'right';
  /** 子元素 */
  children?: React.ReactNode;
}

/**
 * Button 按钮组件
 */
export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  loading = false,
  icon,
  iconPosition = 'left',
  children,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  // 样式变体映射
  const variantClasses: Record<ButtonVariant, string> = {
    primary: 'bg-primary-600 hover:bg-primary-700 text-white border-transparent',
    secondary: 'bg-gray-600 hover:bg-gray-700 text-white border-transparent',
    success: 'bg-success-600 hover:bg-success-700 text-white border-transparent',
    warning: 'bg-warning-600 hover:bg-warning-700 text-white border-transparent',
    error: 'bg-error-600 hover:bg-error-700 text-white border-transparent',
    ghost: 'bg-transparent hover:bg-white/10 text-white border-white/20',
  };

  // 尺寸映射
  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const iconSizeClasses: Record<ButtonSize, string> = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  const isDisabled = disabled || loading;

  return (
    <button
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center gap-2
        font-medium rounded-lg
        border transition-colors duration-200
        focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-gray-900
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${block ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {/* 加载图标 */}
      {loading && (
        <svg
          className={`animate-spin ${iconSizeClasses[size]}`}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}

      {/* 左侧图标 */}
      {icon && iconPosition === 'left' && !loading && (
        <span className={iconSizeClasses[size]}>{icon}</span>
      )}

      {/* 文本内容 */}
      {children}

      {/* 右侧图标 */}
      {icon && iconPosition === 'right' && !loading && (
        <span className={iconSizeClasses[size]}>{icon}</span>
      )}
    </button>
  );
}

/**
 * ButtonGroup - 按钮组组件
 */
export interface ButtonGroupProps {
  /** 按钮数组 */
  buttons: Array<{
    key: string;
    label: string;
    icon?: React.ReactNode;
    disabled?: boolean;
    onClick: () => void;
  }>;
  /** 按钮样式变体 */
  variant?: ButtonVariant;
  /** 按钮尺寸 */
  size?: ButtonSize;
  /** 是否垂直排列 */
  vertical?: boolean;
  /** 额外的 CSS 类名 */
  className?: string;
}

/**
 * ButtonGroup 按钮组组件
 */
export function ButtonGroup({
  buttons,
  variant = 'primary',
  size = 'md',
  vertical = false,
  className = '',
}: ButtonGroupProps) {
  return (
    <div
      className={`
        flex ${vertical ? 'flex-col' : 'flex-row'}
        gap-2
        ${className}
      `}
    >
      {buttons.map((button) => (
        <Button
          key={button.key}
          variant={variant}
          size={size}
          icon={button.icon}
          disabled={button.disabled}
          onClick={button.onClick}
          className={flex ? 'flex-1' : ''}
        >
          {button.label}
        </Button>
      ))}
    </div>
  );
}
