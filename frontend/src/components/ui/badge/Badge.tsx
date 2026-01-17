import React, { MouseEvent, ReactNode } from 'react';
import { classNames } from '@/utils/string';

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'gray';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
  closable?: boolean;
  onClose?: () => void;
  className?: string;
  dataTestId?: string;
}

/**
 * Badge 标签组件
 *
 * 用于显示状态、分类或标签信息
 */
export function Badge({
  children,
  variant = 'default',
  size = 'md',
  icon,
  closable,
  onClose,
  className,
  dataTestId = 'badge',
}: BadgeProps) {
  const handleClose = (event: MouseEvent): void => {
    event.stopPropagation();
    onClose?.();
  };

  const variantStyles: Record<BadgeVariant, string> = {
    default: 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600',
    primary: 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-900 dark:text-indigo-200 dark:border-indigo-700',
    success: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900 dark:text-green-200 dark:border-green-700',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900 dark:text-yellow-200 dark:border-yellow-700',
    error: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900 dark:text-red-200 dark:border-red-700',
    info: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900 dark:text-blue-200 dark:border-blue-700',
    gray: 'bg-gray-200 text-gray-700 border-gray-400 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-500',
  };

  const solidVariantStyles: Record<BadgeVariant, string> = {
    default: 'bg-gray-800 text-white border-gray-800 dark:bg-gray-200 dark:text-gray-900 dark:border-gray-200',
    primary: 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500',
    success: 'bg-green-600 text-white border-green-600 dark:bg-green-500 dark:border-green-500',
    warning: 'bg-yellow-600 text-white border-yellow-600 dark:bg-yellow-500 dark:border-yellow-500',
    error: 'bg-red-600 text-white border-red-600 dark:bg-red-500 dark:border-red-500',
    info: 'bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500',
    gray: 'bg-gray-600 text-white border-gray-600 dark:bg-gray-500 dark:border-gray-500',
  };

  const sizeStyles: Record<BadgeSize, string> = {
    sm: 'px-2 py-0.5 text-xs font-medium',
    md: 'px-2.5 py-1 text-sm font-medium',
    lg: 'px-3 py-1.5 text-base font-semibold',
  };

  const iconSizeStyles: Record<BadgeSize, string> = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <span
      data-testid={dataTestId}
      className={classNames(
        'inline-flex items-center gap-1.5 border rounded-full transition-colors',
        variantStyles[variant],
        sizeStyles[size],
        closable && 'pr-1',
        className,
      )}
    >
      {icon && (
        <span className={classNames('flex-shrink-0', iconSizeStyles[size])}>
          {icon}
        </span>
      )}
      <span>{children}</span>
      {closable && (
        <button
          data-testid={`${dataTestId}-close`}
          type="button"
          onClick={handleClose}
          className={classNames(
            'flex-shrink-0 rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10',
            'transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1',
            'ml-0.5',
          )}
          aria-label="关闭"
        >
          <svg
            className={iconSizeStyles[size]}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </span>
  );
}

/**
 * BadgeSolid 实心样式标签
 */
export interface BadgeSolidProps extends Omit<BadgeProps, 'variant'> {
  variant?: Exclude<BadgeVariant, 'gray'>;
}

export function BadgeSolid({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  closable,
  onClose,
  className,
  dataTestId = 'badge-solid',
}: BadgeSolidProps) {
  const handleClose = (event: MouseEvent): void => {
    event.stopPropagation();
    onClose?.();
  };

  const solidVariantStyles: Record<
    Exclude<BadgeVariant, 'gray'>,
    string
  > = {
    default: 'bg-gray-800 text-white border-gray-800',
    primary: 'bg-indigo-600 text-white border-indigo-600',
    success: 'bg-green-600 text-white border-green-600',
    warning: 'bg-yellow-600 text-white border-yellow-600',
    error: 'bg-red-600 text-white border-red-600',
    info: 'bg-blue-600 text-white border-blue-600',
  };

  const sizeStyles: Record<BadgeSize, string> = {
    sm: 'px-2 py-0.5 text-xs font-medium',
    md: 'px-2.5 py-1 text-sm font-medium',
    lg: 'px-3 py-1.5 text-base font-semibold',
  };

  const iconSizeStyles: Record<BadgeSize, string> = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <span
      data-testid={dataTestId}
      className={classNames(
        'inline-flex items-center gap-1.5 border rounded-full',
        solidVariantStyles[variant],
        sizeStyles[size],
        closable && 'pr-1',
        className,
      )}
    >
      {icon && (
        <span className={classNames('flex-shrink-0', iconSizeStyles[size])}>
          {icon}
        </span>
      )}
      <span>{children}</span>
      {closable && (
        <button
          data-testid={`${dataTestId}-close`}
          type="button"
          onClick={handleClose}
          className={classNames(
            'flex-shrink-0 rounded-full p-0.5 hover:bg-white/20',
            'transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-1',
            'ml-0.5',
          )}
          aria-label="关闭"
        >
          <svg
            className={iconSizeStyles[size]}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </span>
  );
}

/**
 * BadgeDot 点状标签
 */
export interface BadgeDotProps {
  color?: 'gray' | 'red' | 'yellow' | 'green' | 'blue' | 'indigo' | 'purple' | 'pink';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  dataTestId?: string;
}

export function BadgeDot({
  color = 'gray',
  size = 'md',
  className,
  dataTestId = 'badge-dot',
}: BadgeDotProps) {
  const colorStyles: Record<BadgeDotProps['color'], string> = {
    gray: 'bg-gray-400',
    red: 'bg-red-500',
    yellow: 'bg-yellow-500',
    green: 'bg-green-500',
    blue: 'bg-blue-500',
    indigo: 'bg-indigo-500',
    purple: 'bg-purple-500',
    pink: 'bg-pink-500',
  };

  const sizeStyles: Record<BadgeSize, string> = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
    lg: 'w-2.5 h-2.5',
  };

  return (
    <span
      data-testid={dataTestId}
      className={classNames(
        'inline-block rounded-full',
        colorStyles[color],
        sizeStyles[size],
        className,
      )}
    />
  );
}

/**
 * BadgeCounter 计数标签
 */
export interface BadgeCounterProps {
  count: number;
  max?: number;
  showZero?: boolean;
  color?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
  dataTestId?: string;
}

export function BadgeCounter({
  count,
  max = 99,
  showZero = false,
  color = 'error',
  size = 'sm',
  className,
  dataTestId = 'badge-counter',
}: BadgeCounterProps) {
  if (count === 0 && !showZero) {
    return null;
  }

  const displayCount = count > max ? `${max}+` : count;

  const colorStyles: Record<BadgeVariant, string> = {
    default: 'bg-gray-800 text-white',
    primary: 'bg-indigo-600 text-white',
    success: 'bg-green-600 text-white',
    warning: 'bg-yellow-600 text-white',
    error: 'bg-red-600 text-white',
    info: 'bg-blue-600 text-white',
    gray: 'bg-gray-600 text-white',
  };

  const sizeStyles: Record<BadgeSize, string> = {
    sm: 'min-w-[1.25rem] h-5 px-1 text-xs',
    md: 'min-w-[1.5rem] h-6 px-1.5 text-sm',
    lg: 'min-w-[1.75rem] h-7 px-2 text-base',
  };

  return (
    <span
      data-testid={dataTestId}
      className={classNames(
        'inline-flex items-center justify-center rounded-full font-medium',
        colorStyles[color],
        sizeStyles[size],
        className,
      )}
    >
      {displayCount}
    </span>
  );
}
