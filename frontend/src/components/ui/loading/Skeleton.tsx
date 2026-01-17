import React from 'react';
import { classNames } from '@/utils/string';

export interface SkeletonProps {
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
  className?: string;
  animation?: 'pulse' | 'wave' | 'none';
}

const variantStyles: Record<NonNullable<SkeletonProps['variant']>, string> = {
  text: 'rounded',
  circular: 'rounded-full',
  rectangular: 'rounded-sm',
};

const animationStyles: Record<NonNullable<SkeletonProps['animation']>, string> = {
  pulse: 'animate-pulse',
  wave: 'animate-shimmer',
  none: '',
};

/**
 * Skeleton 骨架屏加载组件
 * 用于在内容加载时显示占位符
 */
export function Skeleton({
  variant = 'text',
  width = '100%',
  height,
  className,
  animation = 'pulse',
}: SkeletonProps) {
  const style: React.CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  return (
    <div
      data-testid="skeleton"
      className={classNames(
        'bg-gray-700',
        variantStyles[variant],
        animationStyles[animation],
        className,
      )}
      style={style}
      role="status"
      aria-label="加载中"
    >
      <span className="sr-only">加载中...</span>
    </div>
  );
}

/**
 * Skeleton 加载动画样式
 * 需要在全局 CSS 中添加 @keyframes shimmer
 */
export const skeletonStyles = `
  @keyframes shimmer {
    0% {
      background-position: -1000px 0;
    }
    100% {
      background-position: 1000px 0;
    }
  }

  .animate-shimmer {
    animation: shimmer 2s infinite;
    background: linear-gradient(
      90deg,
      rgb(55, 65, 81) 0px,
      rgb(75, 85, 99) 50%,
      rgb(55, 65, 81) 1000px
    );
    background-size: 1000px 100%;
  }
`;
