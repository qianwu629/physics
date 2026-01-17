import React, { useState, useRef, useEffect, ReactNode } from 'react';
import { createLogger } from '@/utils/logger';

const logger = createLogger('Tooltip');

export interface TooltipProps {
  children: ReactNode;
  content: ReactNode;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
  disabled?: boolean;
  className?: string;
  dataTestId?: string;
}

const placementStyles: Record<
  NonNullable<TooltipProps['placement']>,
  string
> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

const arrowStyles: Record<
  NonNullable<TooltipProps['placement']>,
  string
> = {
  top: 'top-full left-1/2 -translate-x-1/2 -mt-1 border-l-transparent border-r-transparent border-b-transparent border-t-gray-900',
  bottom: 'bottom-full left-1/2 -translate-x-1/2 -mb-1 border-l-transparent border-r-transparent border-t-transparent border-b-gray-900',
  left: 'left-full top-1/2 -translate-y-1/2 -ml-1 border-t-transparent border-b-transparent border-r-transparent border-l-gray-900',
  right: 'right-full top-1/2 -translate-y-1/2 -mr-1 border-t-transparent border-b-transparent border-l-transparent border-r-gray-900',
};

/**
 * Tooltip 提示组件
 * 鼠标悬停时显示提示信息
 */
export function Tooltip({
  children,
  content,
  placement = 'top',
  delay = 200,
  disabled = false,
  className,
  dataTestId = 'tooltip',
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = (): void => {
    if (disabled) return;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
      logger.debug('Tooltip 显示');
    }, delay);
  };

  const handleMouseLeave = (): void => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    setIsVisible(false);
    logger.debug('Tooltip 隐藏');
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={triggerRef}
      className="relative inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleMouseEnter}
      onBlur={handleMouseLeave}
    >
      {children}

      {isVisible && !disabled && (
        <div
          data-testid={dataTestId}
          className={`
            absolute z-50 px-2 py-1
            bg-gray-900 text-white text-sm rounded
            whitespace-nowrap
            transition-opacity duration-200
            ${placementStyles[placement]}
            ${className}
          `}
          role="tooltip"
        >
          {content}

          {/* 箭头 */}
          <div
            className={`
              absolute w-0 h-0
              border-4
              ${arrowStyles[placement]}
            `}
          />
        </div>
      )}
    </div>
  );
}
