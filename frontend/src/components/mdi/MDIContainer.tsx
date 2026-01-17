/**
 * MDIContainer - 多文档界面容器组件
 *
 * MDI 容器，管理多个场景窗口的显示和交互
 */

import React, { useRef, useEffect } from 'react';
import { useMDIManager, WindowLayout } from '@/hooks/useMDIManager';
import { SceneWindow } from './SceneWindow';
import './MDIContainer.css';

// ============================================================================
// 类型定义
// ============================================================================

export interface MDIContainerProps {
  /** 容器类名 */
  className?: string;
  /** 容器样式 */
  style?: React.CSSProperties;
  /** 默认窗口列表 */
  defaultWindows?: Array<{
    id: string;
    title: string;
    sceneId: string;
    position?: { x: number; y: number };
    size?: { width: number; height: number };
  }>;
  /** 窗口变化回调 */
  onWindowsChange?: (windows: any[]) => void;
}

// ============================================================================
// WindowToolbar 组件
// ============================================================================

interface WindowToolbarProps {
  layout: WindowLayout;
  windowCount: number;
  onLayoutChange: (layout: WindowLayout) => void;
  onTileHorizontal: () => void;
  onTileVertical: () => void;
  onCascade: () => void;
  onGrid: () => void;
  onCreateWindow: () => void;
  onCloseAll: () => void;
}

const WindowToolbar: React.FC<WindowToolbarProps> = ({
  layout,
  windowCount,
  onLayoutChange,
  onTileHorizontal,
  onTileVertical,
  onCascade,
  onGrid,
  onCreateWindow,
  onCloseAll,
}) => {
  return (
    <div className="window-toolbar">
      <div className="toolbar-section">
        <button
          className="toolbar-button"
          onClick={onCreateWindow}
          title="新建窗口"
        >
          <span>➕</span>
          <span>新建</span>
        </button>
        <div className="toolbar-divider" />
        <button
          className="toolbar-button"
          onClick={onCascade}
          title="层叠窗口"
          disabled={windowCount === 0}
        >
          <span>▦</span>
          <span>层叠</span>
        </button>
        <button
          className="toolbar-button"
          onClick={onTileHorizontal}
          title="水平平铺"
          disabled={windowCount === 0}
        >
          <span>▤</span>
          <span>水平平铺</span>
        </button>
        <button
          className="toolbar-button"
          onClick={onTileVertical}
          title="垂直平铺"
          disabled={windowCount === 0}
        >
          <span>▥</span>
          <span>垂直平铺</span>
        </button>
        <button
          className="toolbar-button"
          onClick={onGrid}
          title="网格布局"
          disabled={windowCount === 0}
        >
          <span>⊞</span>
          <span>网格</span>
        </button>
      </div>

      <div className="toolbar-section">
        <button
          className="toolbar-button danger"
          onClick={onCloseAll}
          title="关闭所有窗口"
          disabled={windowCount === 0}
        >
          <span>✕</span>
          <span>关闭全部</span>
        </button>
      </div>

      <div className="toolbar-info">
        <span>窗口数: {windowCount}</span>
      </div>
    </div>
  );
};

// ============================================================================
// MinimizedWindowsBar 组件
// ============================================================================

interface MinimizedWindowsBarProps {
  windows: Array<{
    id: string;
    title: string;
    isActive: boolean;
  }>;
  onActivate: (windowId: string) => void;
  onClose: (windowId: string) => void;
}

const MinimizedWindowsBar: React.FC<MinimizedWindowsBarProps> = ({
  windows,
  onActivate,
  onClose,
}) => {
  if (windows.length === 0) return null;

  return (
    <div className="minimized-windows-bar">
      <div className="minimized-windows-list">
        {windows.map((window) => (
          <div
            key={window.id}
            className={`minimized-window-item ${window.isActive ? 'active' : ''}`}
            onClick={() => onActivate(window.id)}
          >
            <span className="minimized-window-icon">📊</span>
            <span className="minimized-window-title">{window.title}</span>
            <button
              className="minimized-window-close"
              onClick={(e) => {
                e.stopPropagation();
                onClose(window.id);
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// MDIContainer 组件
// ============================================================================

export const MDIContainer: React.FC<MDIContainerProps> = ({
  className = '',
  style,
  defaultWindows = [],
  onWindowsChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    windows,
    activeWindowId,
    layout,
    createWindow,
    closeWindow,
    activateWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    updateWindowPosition,
    updateWindowSize,
    setLayout,
    tileWindows,
    cascadeWindows,
    gridWindows,
    closeAllWindows,
  } = useMDIManager();

  // 初始化默认窗口
  useEffect(() => {
    defaultWindows.forEach((config) => {
      createWindow(config);
    });
  }, [defaultWindows, createWindow]);

  // 窗口变化通知
  useEffect(() => {
    onWindowsChange?.(windows);
  }, [windows, onWindowsChange]);

  // 处理创建新窗口
  const handleCreateWindow = () => {
    const windowId = `window_${Date.now()}`;
    const scenePresets = [
      { id: 'uniform_motion_basic', title: '匀速直线运动' },
      { id: 'accelerated_motion_basic', title: '匀变速直线运动' },
      { id: 'projectile_motion_basic', title: '抛体运动' },
      { id: 'circular_motion_basic', title: '圆周运动' },
      { id: 'harmonic_motion_basic', title: '简谐运动' },
    ];

    const randomScene = scenePresets[Math.floor(Math.random() * scenePresets.length)];

    createWindow({
      id: windowId,
      title: randomScene.title,
      sceneId: randomScene.id,
      position: { x: 50 + windows.length * 30, y: 50 + windows.length * 30 },
      size: { width: 600, height: 400 },
    });
  };

  // 获取最小化的窗口
  const minimizedWindows = windows.filter(
    (w) => w.windowState === 'minimized'
  );

  // 获取可见的窗口
  const visibleWindows = windows.filter(
    (w) => w.windowState !== 'minimized'
  );

  return (
    <div
      ref={containerRef}
      className={`mdi-container ${className}`}
      style={style}
    >
      {/* 窗口工具栏 */}
      <WindowToolbar
        layout={layout}
        windowCount={windows.length}
        onLayoutChange={setLayout}
        onTileHorizontal={() => tileWindows('horizontal')}
        onTileVertical={() => tileWindows('vertical')}
        onCascade={cascadeWindows}
        onGrid={gridWindows}
        onCreateWindow={handleCreateWindow}
        onCloseAll={closeAllWindows}
      />

      {/* 窗口区域 */}
      <div className="mdi-viewport">
        {visibleWindows.map((window) => (
          <SceneWindow
            key={window.id}
            {...window}
            onPositionChange={(position) => updateWindowPosition(window.id, position)}
            onSizeChange={(size) => updateWindowSize(window.id, size)}
            onActivate={() => activateWindow(window.id)}
            onClose={() => closeWindow(window.id)}
            onMinimize={() => minimizeWindow(window.id)}
            onMaximize={() => maximizeWindow(window.id)}
            onRestore={() => restoreWindow(window.id)}
          >
            {/* 窗口内容 - 这里放置实际的场景组件 */}
            <div className="scene-placeholder">
              <div className="scene-placeholder-content">
                <span className="scene-placeholder-icon">🎬</span>
                <p>{window.title}</p>
                <p className="scene-placeholder-scene-id">Scene ID: {window.sceneId}</p>
                <p className="scene-placeholder-hint">在此处加载 3D 场景</p>
              </div>
            </div>
          </SceneWindow>
        ))}

        {/* 空状态提示 */}
        {visibleWindows.length === 0 && (
          <div className="mdi-empty-state">
            <span className="mdi-empty-icon">📊</span>
            <p>没有打开的窗口</p>
            <p className="mdi-empty-hint">点击"新建"按钮创建新的场景窗口</p>
          </div>
        )}
      </div>

      {/* 最小化窗口栏 */}
      <MinimizedWindowsBar
        windows={minimizedWindows}
        onActivate={activateWindow}
        onClose={closeWindow}
      />
    </div>
  );
};

export default MDIContainer;
