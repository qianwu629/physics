import React, { useState, useRef, MouseEvent, TouchEvent, CSSProperties } from 'react';
import { classNames } from '@/utils/string';

export interface SplitPaneProps {
  children: [React.ReactNode, React.ReactNode];
  direction?: 'horizontal' | 'vertical';
  defaultSize?: number | string;
  minSize?: number;
  maxSize?: number;
  className?: string;
  style?: CSSProperties;
  dataTestId?: string;
}

/**
 * SplitPane 可调整大小的分割面板组件
 */
export function SplitPane({
  children,
  direction = 'horizontal',
  defaultSize = '50%',
  minSize = 100,
  maxSize = Infinity,
  className,
  style,
  dataTestId = 'splitpane',
}: SplitPaneProps) {
  const [isResizing, setIsResizing] = useState(false);
  const [size, setSize] = useState(() => {
    if (typeof defaultSize === 'number') {
      return defaultSize;
    }
    // 解析百分比
    const match = defaultSize.match(/^(\d+)%$/);
    return match ? parseInt(match[1], 10) : 50;
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const startPositionRef = useRef(0);
  const startSizeRef = useRef(0);

  const isHorizontal = direction === 'horizontal';

  // 计算第一个面板的实际尺寸
  const getFirstPanelSize = (): string => {
    if (typeof size === 'number') {
      return `${size}px`;
    }
    return `${size}%`;
  };

  // 开始调整大小
  const handleMouseDown = (event: MouseEvent): void => {
    event.preventDefault();
    setIsResizing(true);

    const clientX = isHorizontal ? event.clientX : event.clientY;
    startPositionRef.current = clientX;
    startSizeRef.current = containerRef.current
      ? isHorizontal
        ? containerRef.current.offsetWidth
        : containerRef.current.offsetHeight
      : 0;

    // 添加全局事件监听
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove);
    document.addEventListener('touchend', handleTouchEnd);

    // 防止文本选择
    document.body.style.userSelect = 'none';
  };

  // 鼠标移动
  const handleMouseMove = (event: globalThis.MouseEvent): void => {
    if (!isResizing || !containerRef.current) return;

    const clientX = isHorizontal ? event.clientX : event.clientY;
    const containerSize = isHorizontal
      ? containerRef.current.offsetWidth
      : containerRef.current.offsetHeight;

    const delta = clientX - startPositionRef.current;
    let newSizePercent = ((startSizeRef.current + delta) / containerSize) * 100;

    // 限制范围
    newSizePercent = Math.max(
      (minSize / containerSize) * 100,
      Math.min((maxSize / containerSize) * 100, newSizePercent),
    );

    setSize(Math.round(newSizePercent));
  };

  // 鼠标释放
  const handleMouseUp = (): void => {
    setIsResizing(false);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.body.style.userSelect = '';
  };

  // 触摸移动
  const handleTouchMove = (event: globalThis.TouchEvent): void => {
    if (!isResizing || !containerRef.current) return;

    const touch = event.touches[0];
    const clientX = isHorizontal ? touch.clientX : touch.clientY;
    const containerSize = isHorizontal
      ? containerRef.current.offsetWidth
      : containerRef.current.offsetHeight;

    const delta = clientX - startPositionRef.current;
    let newSizePercent = ((startSizeRef.current + delta) / containerSize) * 100;

    // 限制范围
    newSizePercent = Math.max(
      (minSize / containerSize) * 100,
      Math.min((maxSize / containerSize) * 100, newSizePercent),
    );

    setSize(Math.round(newSizePercent));
  };

  // 触摸结束
  const handleTouchEnd = (): void => {
    setIsResizing(false);
    document.removeEventListener('touchmove', handleTouchMove);
    document.removeEventListener('touchend', handleTouchEnd);
    document.body.style.userSelect = '';
  };

  const firstPanelSize = getFirstPanelSize();
  const secondPanelSize = `calc(100% - ${firstPanelSize})`;

  return (
    <div
      ref={containerRef}
      data-testid={dataTestId}
      className={classNames(
        'flex overflow-hidden',
        isHorizontal ? 'flex-row' : 'flex-col',
        className,
      )}
      style={style}
    >
      {/* 第一个面板 */}
      <div
        data-testid={`${dataTestId}-first`}
        style={{
          [isHorizontal ? 'width' : 'height']: firstPanelSize,
          overflow: 'auto',
        }}
      >
        {children[0]}
      </div>

      {/* 分隔条 */}
      <div
        data-testid={`${dataTestId}-divider`}
        className={classNames(
          'flex-shrink-0 bg-gray-700 hover:bg-indigo-500 transition-colors cursor-col-resize',
          'relative z-10',
          isHorizontal ? 'w-1 cursor-col-resize' : 'h-1 cursor-row-resize',
          isResizing && 'bg-indigo-500',
        )}
        onMouseDown={handleMouseDown}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          handleMouseDown(touch as unknown as MouseEvent);
        }}
      >
        {/* 拖动手柄 */}
        <div
          className={classNames(
            'absolute bg-white/20 rounded',
            isHorizontal
              ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-4'
              : 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-1 w-4',
          )}
        />
      </div>

      {/* 第二个面板 */}
      <div
        data-testid={`${dataTestId}-second`}
        style={{
          flex: 1,
          overflow: 'auto',
        }}
      >
        {children[1]}
      </div>
    </div>
  );
}
