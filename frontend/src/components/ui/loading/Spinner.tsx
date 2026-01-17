import React from 'react';
import { classNames } from '@/utils/string';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'primary' | 'white' | 'gray';
  className?: string;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  sm: 'w-4 h-4 border-2',
  md: 'w-8 h-8 border-3',
  lg: 'w-12 h-12 border-4',
  xl: 'w-16 h-16 border-4',
};

const colorStyles: Record<NonNullable<SpinnerProps['color']>, string> = {
  primary: 'border-indigo-500 border-t-transparent',
  white: 'border-white border-t-transparent',
  gray: 'border-gray-400 border-t-transparent',
};

/**
 * Spinner 旋转加载指示器
 */
export function Spinner({ size = 'md', color = 'primary', className }: SpinnerProps) {
  return (
    <div
      data-testid="spinner"
      className={classNames(
        'rounded-full animate-spin',
        sizeStyles[size],
        colorStyles[color],
        className,
      )}
      role="status"
      aria-label="加载中"
    >
      <span className="sr-only">加载中...</span>
    </div>
  );
}
