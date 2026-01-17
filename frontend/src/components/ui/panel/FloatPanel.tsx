/**
 * FloatPanel - 可拖动浮动面板组件
 *
 * 特性:
 * - 可拖动定位
 * - 可折叠/展开
 * - 玻璃拟态设计
 * - 支持 header 和 content 插槽
 * - 记忆位置（使用 localStorage）
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';

export interface FloatPanelProps {
  /** 面板标题 */
  title?: string;
  /** 是否默认展开 */
  defaultExpanded?: boolean;
  /** 默认位置 [x, y] */
  defaultPosition?: [number, number];
  /** 面板宽度 */
  width?: number;
  /** 面板高度 */
  height?: number;
  /** 是否可折叠 */
  collapsible?: boolean;
  /** 是否可拖动 */
  draggable?: boolean;
  /** 存储键（用于记忆位置） */
  storageKey?: string;
  /** 自定义类名 */
  className?: string;
  /** 子元素 */
  children: React.ReactNode;
}

export function FloatPanel({
  title,
  defaultExpanded = true,
  defaultPosition = [20, 20],
  width = 300,
  height,
  collapsible = true,
  draggable = true,
  storageKey,
  className = '',
  children,
}: FloatPanelProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [position, setPosition] = useState<[number, number]>(() => {
    // 从 localStorage 读取位置
    if (storageKey) {
      try {
        const saved = localStorage.getItem(`float-panel-${storageKey}`);
        if (saved) {
          return JSON.parse(saved);
        }
      } catch (e) {
        console.warn('Failed to load panel position:', e);
      }
    }
    return defaultPosition;
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState<[number, number]>([0, 0]);

  const panelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  // 保存位置到 localStorage
  useEffect(() => {
    if (storageKey) {
      try {
        localStorage.setItem(`float-panel-${storageKey}`, JSON.stringify(position));
      } catch (e) {
        console.warn('Failed to save panel position:', e);
      }
    }
  }, [position, storageKey]);

  // 处理拖动开始
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!draggable || !panelRef.current) return;

    // 只有点击 header 时才能拖动
    if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
      return;
    }

    setIsDragging(true);
    const rect = panelRef.current.getBoundingClientRect();
    setDragOffset([e.clientX - rect.left, e.clientY - rect.top]);

    // 添加全局事件监听
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [draggable]);

  // 处理拖动移动
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;

    const x = e.clientX - dragOffset[0];
    const y = e.clientY - dragOffset[1];

    // 限制在视口内
    const maxX = window.innerWidth - (panelRef.current?.offsetWidth || 0);
    const maxY = window.innerHeight - (panelRef.current?.offsetHeight || 0);

    setPosition([
      Math.max(0, Math.min(x, maxX)),
      Math.max(0, Math.min(y, maxY)),
    ]);
  }, [isDragging, dragOffset]);

  // 处理拖动结束
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove, handleMouseUp]);

  // 清理事件监听器
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const panelStyle: React.CSSProperties = {
    position: 'fixed',
    left: position[0],
    top: position[1],
    width,
    height: height ?? 'auto',
    zIndex: isDragging ? 1000 : 100,
    cursor: isDragging ? 'grabbing' : 'auto',
  };

  return (
    <div
      ref={panelRef}
      className={`float-panel glass-dark rounded-lg shadow-xl overflow-hidden ${className} ${isDragging ? 'shadow-2xl' : ''}`}
      style={panelStyle}
      onMouseDown={handleMouseDown}
    >
      {/* Header */}
      <div
        ref={headerRef}
        className={`flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 border-b border-white/10 ${draggable ? 'cursor-grab hover:from-indigo-600/30 hover:to-purple-600/30' : ''}`}
        onDoubleClick={() => collapsible && setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          {title && (
            <h3 className="text-sm font-semibold text-white/90">{title}</h3>
          )}
        </div>

        <div className="flex items-center gap-1">
          {collapsible && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(!isExpanded);
              }}
              className="p-1 rounded hover:bg-white/10 transition-colors"
              aria-label={isExpanded ? '折叠' : '展开'}
            >
              <svg
                className={`w-4 h-4 text-white/70 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="p-4 overflow-auto" style={{ maxHeight: height ? `${height - 50}px` : 'calc(100vh - 200px)' }}>
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * FloatPanelGroup - 浮动面板组
 * 用于管理多个浮动面板的布局和冲突
 */
export interface FloatPanelGroupProps {
  children: React.ReactNode;
  /** 面板之间的间距 */
  spacing?: number;
  /** 起始位置 */
  startPosition?: [number, number];
}

export function FloatPanelGroup({
  children,
  spacing = 10,
  startPosition = [20, 20],
}: FloatPanelGroupProps) {
  const [panels, setPanels] = useState<React.ReactNode[]>([]);

  useEffect(() => {
    // 将子元素转换为数组并分配位置
    const childrenArray = React.Children.toArray(children);
    const positionedPanels = childrenArray.map((child, index) => {
      if (React.isValidElement(child) && child.type === FloatPanel) {
        return React.cloneElement(child, {
          ...child.props,
          defaultPosition: [
            startPosition[0],
            startPosition[1] + index * (320 + spacing), // 假设默认高度约 320px
          ] as [number, number],
        } as FloatPanelProps);
      }
      return child;
    });

    setPanels(positionedPanels);
  }, [children, spacing, startPosition]);

  return <>{panels}</>;
}
