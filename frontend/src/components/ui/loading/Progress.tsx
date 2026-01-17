import React from 'react';
import { classNames } from '@/utils/string';

export interface ProgressProps {
  value: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'error';
  showLabel?: boolean;
  className?: string;
  dataTestId?: string;
}

const sizeStyles: Record<NonNullable<ProgressProps['size']>, { h: string; text: string }> = {
  sm: { h: 'h-1', text: 'text-xs' },
  md: { h: 'h-2', text: 'text-sm' },
  lg: { h: 'h-3', text: 'text-base' },
};

const colorStyles: Record<NonNullable<ProgressProps['color']>, string> = {
  primary: 'bg-indigo-500',
  success: 'bg-green-500',
  warning: 'bg-yellow-500',
  error: 'bg-red-500',
};

/**
 * Progress 进度条组件
 */
export function Progress({
  value,
  max = 100,
  size = 'md',
  color = 'primary',
  showLabel = false,
  className,
  dataTestId = 'progress',
}: ProgressProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div
      data-testid={dataTestId}
      className={classNames('w-full', className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div className="flex items-center gap-3">
        <div className={classNames('flex-1 bg-gray-700 rounded-full overflow-hidden', sizeStyles[size].h)}>
          <div
            className={classNames(
              'h-full transition-all duration-300 ease-out rounded-full',
              colorStyles[color],
              sizeStyles[size].h,
            )}
            style={{ width: `${percentage}%` }}
          />
        </div>

        {showLabel && (
          <span className={classNames('text-gray-300 font-medium min-w-[3rem] text-right', sizeStyles[size].text)}>
            {Math.round(percentage)}%
          </span>
        )}
      </div>
    </div>
  );
}
