/**
 * SceneWindow - 场景窗口组件
 *
 * 单个场景窗口，支持拖拽、调整大小、最小化、最大化、关闭
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { WindowState } from '@/hooks/useMDIManager';
import './SceneWindow.css';

// ============================================================================
// 类型定义
// ============================================================================

export interface SceneWindowProps {
  /** 窗口 ID */
  id: string;
  /** 窗口标题 */
  title: string;
  /** 场景 ID */
  sceneId: string;
  /** 窗口位置 */
  position: { x: number; y: number };
  /** 窗口大小 */
  size: { width: number; height: number };
  /** 最小尺寸 */
  minSize: { width: number; height: number };
  /** 窗口状态 */
  windowState: WindowState;
  /** 是否激活（焦点） */
  isActive: boolean;
  /** 是否可见 */
  isVisible: boolean;
  /** z-index */
  zIndex: number;
  /** 是否可关闭 */
  closable?: boolean;
  /** 是否可最小化 */
  minimizable?: boolean;
  /** 是否可最大化 */
  maximizable?: boolean;

  /** 位置变化回调 */
  onPositionChange?: (position: { x: number; y: number }) => void;
  /** 大小变化回调 */
  onSizeChange?: (size: { width: number; height: number }) => void;
  /** 激活回调 */
  onActivate?: () => void;
  /** 关闭回调 */
  onClose?: () => void;
  /** 最小化回调 */
  onMinimize?: () => void;
  /** 最大化回调 */
  onMaximize?: () => void;
  /** 还原回调 */
  onRestore?: () => void;

  /** 子组件（场景内容） */
  children?: React.ReactNode;
}

// ============================================================================
// SceneWindow 组件
// ============================================================================

export const SceneWindow: React.FC<SceneWindowProps> = ({
  id,
  title,
  sceneId,
  position,
  size,
  minSize,
  windowState,
  isActive,
  isVisible,
  zIndex,
  closable = true,
  minimizable = true,
  maximizable = true,
  onPositionChange,
  onSizeChange,
  onActivate,
  onClose,
  onMinimize,
  onMaximize,
  onRestore,
  children,
}) => {
  const windowRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const resizeHandlesRef = useRef<HTMLDivElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<string>('');
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [initialPosition, setInitialPosition] = useState(position);
  const [initialSize, setInitialSize] = useState(size);

  // 处理鼠标按下（拖拽）
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!headerRef.current || !headerRef.current.contains(e.target as Node)) return;
    if ((e.target as HTMLElement).closest('.window-controls')) return;

    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    setInitialPosition(position);
    onActivate?.();
  }, [position, onActivate]);

  // 处理调整大小开始
  const handleResizeStart = useCallback((e: React.MouseEvent, direction: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    setResizeDirection(direction);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialSize(size);
    setInitialPosition(position);
    onActivate?.();
  }, [size, position, onActivate]);

  // 处理鼠标移动
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && onPositionChange) {
        const newX = e.clientX - dragStart.x;
        const newY = e.clientY - dragStart.y;
        onPositionChange({ x: newX, y: newY });
      }

      if (isResizing) {
        const deltaX = e.clientX - dragStart.x;
        const deltaY = e.clientY - dragStart.y;

        let newSize = { ...initialSize };
        let newPosition = { ...initialPosition };

        // 根据方向调整大小和位置
        if (resizeDirection.includes('e')) {
          newSize.width = Math.max(minSize.width, initialSize.width + deltaX);
        }
        if (resizeDirection.includes('s')) {
          newSize.height = Math.max(minSize.height, initialSize.height + deltaY);
        }
        if (resizeDirection.includes('w')) {
          const newWidth = Math.max(minSize.width, initialSize.width - deltaX);
          newPosition.x = initialPosition.x + (initialSize.width - newWidth);
          newSize.width = newWidth;
        }
        if (resizeDirection.includes('n')) {
          const newHeight = Math.max(minSize.height, initialSize.height - deltaY);
          newPosition.y = initialPosition.y + (initialSize.height - newHeight);
          newSize.height = newHeight;
        }

        if (onSizeChange) {
          onSizeChange(newSize);
        }
        if (onPositionChange) {
          onPositionChange(newPosition);
        }
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setResizeDirection('');
    };

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, dragStart, initialSize, initialPosition, resizeDirection, minSize, onPositionChange, onSizeChange]);

  // 计算窗口样式
  const getWindowStyle = (): React.CSSProperties => {
    if (windowState === WindowState.MINIMIZED) {
      return {
        display: 'none',
      };
    }

    if (windowState === WindowState.MAXIMIZED) {
      return {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex,
      };
    }

    return {
      position: 'absolute',
      left: `${position.x}px`,
      top: `${position.y}px`,
      width: `${size.width}px`,
      height: `${size.height}px`,
      zIndex,
    };
  };

  // 处理窗口控制按钮
  const handleMinimize = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onMinimize?.();
  }, [onMinimize]);

  const handleMaximize = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (windowState === WindowState.MAXIMIZED) {
      onRestore?.();
    } else {
      onMaximize?.();
    }
  }, [windowState, onMaximize, onRestore]);

  const handleClose = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onClose?.();
  }, [onClose]);

  // 如果不可见，不渲染
  if (!isVisible) {
    return null;
  }

  return (
    <div
      ref={windowRef}
      className={`scene-window ${isActive ? 'active' : ''} ${isDragging ? 'dragging' : ''} ${isResizing ? 'resizing' : ''}`}
      style={getWindowStyle()}
      onMouseDown={onActivate}
    >
      {/* 窗口标题栏 */}
      <div
        ref={headerRef}
        className="window-header"
        onMouseDown={handleMouseDown}
      >
        <div className="window-title">
          <span className="window-icon">📊</span>
          <span>{title}</span>
        </div>
        <div className="window-controls">
          {minimizable && (
            <button
              className="window-control minimize"
              onClick={handleMinimize}
              title="最小化"
            >
              <span>─</span>
            </button>
          )}
          {maximizable && (
            <button
              className="window-control maximize"
              onClick={handleMaximize}
              title={windowState === WindowState.MAXIMIZED ? '还原' : '最大化'}
            >
              {windowState === WindowState.MAXIMIZED ? '◱' : '□'}
            </button>
          )}
          {closable && (
            <button
              className="window-control close"
              onClick={handleClose}
              title="关闭"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* 窗口内容 */}
      <div className="window-content">
        {children}
      </div>

      {/* 调整大小手柄 */}
      {windowState === WindowState.NORMAL && (
        <div className="resize-handles">
          <div
            className="resize-handle n"
            onMouseDown={(e) => handleResizeStart(e, 'n')}
          />
          <div
            className="resize-handle s"
            onMouseDown={(e) => handleResizeStart(e, 's')}
          />
          <div
            className="resize-handle e"
            onMouseDown={(e) => handleResizeStart(e, 'e')}
          />
          <div
            className="resize-handle w"
            onMouseDown={(e) => handleResizeStart(e, 'w')}
          />
          <div
            className="resize-handle ne"
            onMouseDown={(e) => handleResizeStart(e, 'ne')}
          />
          <div
            className="resize-handle nw"
            onMouseDown={(e) => handleResizeStart(e, 'nw')}
          />
          <div
            className="resize-handle se"
            onMouseDown={(e) => handleResizeStart(e, 'se')}
          />
          <div
            className="resize-handle sw"
            onMouseDown={(e) => handleResizeStart(e, 'sw')}
          />
        </div>
      )}
    </div>
  );
};

export default SceneWindow;
