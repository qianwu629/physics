/**
 * FloatingPanel - 浮动面板组件
 *
 * 可拖拽、可调整大小的浮动面板，用于显示各种内容
 * 支持多面板管理、最小化/最大化、堆叠等
 */

import React, { useState, useRef, useCallback, useEffect, MouseEvent as ReactMouseEvent } from 'react';

// ============================================================================
// 类型定义
// ============================================================================

export interface FloatingPanelProps {
  /** 面板 ID */
  id?: string;
  /** 面板标题 */
  title: string;
  /** 初始位置 */
  initialPosition?: { x: number; y: number };
  /** 初始尺寸 */
  initialSize?: { width: number; height: number };
  /** 是否可拖拽 */
  draggable?: boolean;
  /** 是否可调整大小 */
  resizable?: boolean;
  /** 是否可最小化 */
  minimizable?: boolean;
  /** 是否可关闭 */
  closeable?: boolean;
  /** 是否显示阴影 */
  shadow?: boolean;
  /** z-index */
  zIndex?: number;
  /** 内容 */
  children: React.ReactNode;
  /** 关闭回调 */
  onClose?: () => void;
  /** 最小化回调 */
  onMinimize?: () => void;
  /** 位置变化回调 */
  onPositionChange?: (position: { x: number; y: number }) => void;
  /** 尺寸变化回调 */
  onSizeChange?: (size: { width: number; height: number }) => void;
}

interface Position {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

// ============================================================================
// FloatingPanel 组件
// ============================================================================

export const FloatingPanel: React.FC<FloatingPanelProps> = ({
  id,
  title,
  initialPosition = { x: 100, y: 100 },
  initialSize = { width: 320, height: 400 },
  draggable = true,
  resizable = true,
  minimizable = true,
  closeable = true,
  shadow = true,
  zIndex = 1000,
  children,
  onClose,
  onMinimize,
  onPositionChange,
  onSizeChange,
}) => {
  // 状态
  const [position, setPosition] = useState<Position>(initialPosition);
  const [size, setSize] = useState<Size>(initialSize);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  // Refs
  const panelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const dragStartPosRef = useRef<Position>({ x: 0, y: 0 });
  const dragOffsetRef = useRef<Position>({ x: 0, y: 0 });
  const resizeStartPosRef = useRef<Position>({ x: 0, y: 0 });
  const resizeStartSizeRef = useRef<Size>({ width: 0, height: 0 });

  // 保存之前的状态（用于最大化恢复）
  const prevPositionRef = useRef<Position>(initialPosition);
  const prevSizeRef = useRef<Size>(initialSize);

  // 拖拽开始
  const handleDragStart = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    if (!draggable || isMaximized) return;

    setIsDragging(true);
    dragStartPosRef.current = { x: e.clientX, y: e.clientY };
    dragOffsetRef.current = { x: e.clientX - position.x, y: e.clientY - position.y };

    // 添加全局事件监听
    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
  }, [draggable, isMaximized, position]);

  // 拖拽移动
  const handleDragMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;

    const newPosition: Position = {
      x: e.clientX - dragOffsetRef.current.x,
      y: e.clientY - dragOffsetRef.current.y,
    };

    // 边界限制
    const maxX = window.innerWidth - size.width;
    const maxY = window.innerHeight - 50;

    newPosition.x = Math.max(0, Math.min(newPosition.x, maxX));
    newPosition.y = Math.max(0, Math.min(newPosition.y, maxY));

    setPosition(newPosition);
    onPositionChange?.(newPosition);
  }, [isDragging, size, onPositionChange]);

  // 拖拽结束
  const handleDragEnd = useCallback(() => {
    setIsDragging(false);

    // 移除全局事件监听
    document.removeEventListener('mousemove', handleDragMove);
    document.removeEventListener('mouseup', handleDragEnd);
  }, [handleDragMove]);

  // 调整大小开始
  const handleResizeStart = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    if (!resizable || isMaximized) return;

    e.stopPropagation();
    setIsResizing(true);
    resizeStartPosRef.current = { x: e.clientX, y: e.clientY };
    resizeStartSizeRef.current = { ...size };

    // 添加全局事件监听
    document.addEventListener('mousemove', handleResizeMove);
    document.addEventListener('mouseup', handleResizeEnd);
  }, [resizable, isMaximized, size]);

  // 调整大小移动
  const handleResizeMove = useCallback((e: MouseEvent) => {
    if (!isResizing) return;

    const deltaX = e.clientX - resizeStartPosRef.current.x;
    const deltaY = e.clientY - resizeStartPosRef.current.y;

    const newSize: Size = {
      width: Math.max(250, resizeStartSizeRef.current.width + deltaX),
      height: Math.max(150, resizeStartSizeRef.current.height + deltaY),
    };

    // 最大尺寸限制
    newSize.width = Math.min(newSize.width, window.innerWidth - position.x);
    newSize.height = Math.min(newSize.height, window.innerHeight - position.y - 50);

    setSize(newSize);
    onSizeChange?.(newSize);
  }, [isResizing, position, onSizeChange]);

  // 调整大小结束
  const handleResizeEnd = useCallback(() => {
    setIsResizing(false);

    // 移除全局事件监听
    document.removeEventListener('mousemove', handleResizeMove);
    document.removeEventListener('mouseup', handleResizeEnd);
  }, [handleResizeMove]);

  // 最小化切换
  const handleToggleMinimize = useCallback(() => {
    setIsMinimized(prev => {
      const newState = !prev;
      onMinimize?.();
      return newState;
    });
  }, [onMinimize]);

  // 最大化切换
  const handleToggleMaximize = useCallback(() => {
    if (isMaximized) {
      // 恢复之前的状态
      setPosition(prevPositionRef.current);
      setSize(prevSizeRef.current);
      setIsMaximized(false);
    } else {
      // 保存当前状态并最大化
      prevPositionRef.current = position;
      prevSizeRef.current = size;
      setPosition({ x: 0, y: 0 });
      setSize({ width: window.innerWidth, height: window.innerHeight - 60 });
      setIsMaximized(true);
    }
  }, [isMaximized, position, size]);

  // 关闭面板
  const handleClose = useCallback(() => {
    onClose?.();
  }, [onClose]);

  // 清理事件监听
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleDragMove);
      document.removeEventListener('mouseup', handleDragEnd);
      document.removeEventListener('mousemove', handleResizeMove);
      document.removeEventListener('mouseup', handleResizeEnd);
    };
  }, [handleDragMove, handleDragEnd, handleResizeMove, handleResizeEnd]);

  // 面板样式
  const panelStyle: React.CSSProperties = {
    position: 'fixed',
    left: `${position.x}px`,
    top: `${position.y}px`,
    width: isMinimized ? 'auto' : `${size.width}px`,
    height: isMinimized ? 'auto' : `${size.height}px`,
    zIndex,
    background: 'rgba(30, 41, 59, 0.95)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '12px',
    boxShadow: shadow ? '0 20px 40px rgba(0, 0, 0, 0.3)' : undefined,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    transition: isDragging || isResizing ? 'none' : 'all 0.2s ease',
    cursor: isDragging ? 'grabbing' : 'default',
  };

  const headerStyle: React.CSSProperties = {
    padding: '12px 16px',
    background: 'rgba(99, 102, 241, 0.1)',
    borderBottom: '1px solid rgba(99, 102, 241, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: draggable && !isMaximized ? 'grab' : 'default',
    userSelect: 'none',
  };

  const titleStyle: React.CSSProperties = {
    fontSize: '14px',
    fontWeight: 600,
    color: '#e2e8f0',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  };

  const contentStyle: React.CSSProperties = {
    flex: 1,
    overflow: 'auto',
    padding: isMinimized ? '0' : '16px',
    display: isMinimized ? 'none' : 'block',
  };

  const buttonStyle: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    color: '#94a3b8',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s',
  };

  const resizeHandleStyle: React.CSSProperties = {
    position: 'absolute',
    right: '0',
    bottom: '0',
    width: '16px',
    height: '16px',
    cursor: 'nwse-resize',
    background: 'linear-gradient(135deg, transparent 50%, rgba(99, 102, 241, 0.5) 50%)',
    borderRadius: '0 0 4px 0',
  };

  return (
    <div
      ref={panelRef}
      id={id}
      style={panelStyle}
    >
      {/* 标题栏 */}
      <div
        ref={headerRef}
        style={headerStyle}
        onMouseDown={handleDragStart}
      >
        <div style={titleStyle}>
          <span style={{ fontSize: '16px' }}>📦</span>
          <span>{title}</span>
        </div>

        {/* 控制按钮 */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {minimizable && (
            <button
              style={buttonStyle}
              onClick={handleToggleMinimize}
              title={isMinimized ? '展开' : '最小化'}
            >
              {isMinimized ? '📊' : '➖'}
            </button>
          )}
          <button
            style={buttonStyle}
            onClick={handleToggleMaximize}
            title={isMaximized ? '还原' : '最大化'}
          >
            {isMaximized ? '⤡' : '⛶'}
          </button>
          {closeable && (
            <button
              style={buttonStyle}
              onClick={handleClose}
              title="关闭"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 内容区域 */}
      <div style={contentStyle}>
        {!isMinimized && children}
      </div>

      {/* 调整大小手柄 */}
      {resizable && !isMaximized && !isMinimized && (
        <div
          style={resizeHandleStyle}
          onMouseDown={handleResizeStart}
        />
      )}
    </div>
  );
};

export default FloatingPanel;
