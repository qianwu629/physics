/**
 * useMDIManager - MDI (Multiple Document Interface) 管理器 Hook
 *
 * 提供多场景窗口管理功能:
 * - 场景窗口创建、切换、关闭
 * - 窗口布局管理（平铺、层叠、垂直/水平分栏）
 * - 窗口状态同步
 * - 多场景同步控制
 */

import { useCallback, useEffect, useRef, useState } from 'react';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 窗口状态
 */
export enum WindowState {
  NORMAL = 'normal',
  MINIMIZED = 'minimized',
  MAXIMIZED = 'maximized',
}

/**
 * 窗口布局模式
 */
export enum WindowLayout {
  CASCADE = 'cascade',        // 层叠
  TILE_HORIZONTAL = 'tile_horizontal',  // 水平平铺
  TILE_VERTICAL = 'tile_vertical',      // 垂直平铺
  GRID = 'grid',              // 网格
}

/**
 * 场景窗口配置
 */
export interface SceneWindowConfig {
  /** 窗口 ID */
  id: string;
  /** 窗口标题 */
  title: string;
  /** 场景 ID */
  sceneId: string;
  /** 初始位置 */
  position?: { x: number; y: number };
  /** 初始大小 */
  size?: { width: number; height: number };
  /** 最小尺寸 */
  minSize?: { width: number; height: number };
  /** 是否可关闭 */
  closable?: boolean;
  /** 是否可最小化 */
  minimizable?: boolean;
  /** 是否可最大化 */
  maximizable?: boolean;
  /** z-index */
  zIndex?: number;
}

/**
 * 场景窗口状态
 */
export interface SceneWindow extends SceneWindowConfig {
  /** 窗口状态 */
  windowState: WindowState;
  /** 当前位置 */
  position: { x: number; y: number };
  /** 当前大小 */
  size: { width: number; height: number };
  /** 最小尺寸 */
  minSize: { width: number; height: number };
  /** 是否激活（焦点） */
  isActive: boolean;
  /** 是否可见 */
  isVisible: boolean;
  /** 创建时间 */
  createdAt: number;
  /** 最后激活时间 */
  lastActivatedAt: number;
}

/**
 * 同步配置
 */
export interface SyncConfig {
  /** 是否同步播放状态 */
  syncPlayback?: boolean;
  /** 是否同步时间步长 */
  syncTimeStep?: boolean;
  /** 是否同步参数变化 */
  syncParameters?: boolean;
  /** 主窗口 ID（同步源） */
  masterWindowId?: string;
}

// ============================================================================
// useMDIManager Hook
// ============================================================================

/**
 * useMDIManager Hook 返回值
 */
export interface UseMDIManagerReturn {
  /** 所有场景窗口 */
  windows: SceneWindow[];
  /** 活动窗口 ID */
  activeWindowId: string | null;
  /** 布局模式 */
  layout: WindowLayout;
  /** 同步配置 */
  syncConfig: SyncConfig;

  /** 创建新窗口 */
  createWindow: (config: SceneWindowConfig) => void;
  /** 关闭窗口 */
  closeWindow: (windowId: string) => void;
  /** 激活窗口（置顶） */
  activateWindow: (windowId: string) => void;
  /** 最小化窗口 */
  minimizeWindow: (windowId: string) => void;
  /** 最大化窗口 */
  maximizeWindow: (windowId: string) => void;
  /** 还原窗口 */
  restoreWindow: (windowId: string) => void;
  /** 更新窗口位置 */
  updateWindowPosition: (windowId: string, position: { x: number; y: number }) => void;
  /** 更新窗口大小 */
  updateWindowSize: (windowId: string, size: { width: number; height: number }) => void;

  /** 设置布局模式 */
  setLayout: (layout: WindowLayout) => void;
  /** 应用布局 */
  applyLayout: () => void;

  /** 更新同步配置 */
  updateSyncConfig: (config: Partial<SyncConfig>) => void;
  /** 设置主窗口 */
  setMasterWindow: (windowId: string) => void;

  /** 平铺所有窗口 */
  tileWindows: (direction: 'horizontal' | 'vertical') => void;
  /** 层叠所有窗口 */
  cascadeWindows: () => void;
  /** 网格布局所有窗口 */
  gridWindows: () => void;

  /** 清空所有窗口 */
  closeAllWindows: () => void;
}

/**
 * useMDIManager - MDI 管理器 Hook
 *
 * @returns MDI 管理器 API
 *
 * @example
 * ```tsx
 * function MDIContainer() {
 *   const {
 *     windows,
 *     activeWindowId,
 *     createWindow,
 *     closeWindow,
 *     activateWindow,
 *     setLayout,
 *   } = useMDIManager();
 *
 *   const handleCreateScene = () => {
 *     createWindow({
 *       id: `window_${Date.now()}`,
 *       title: '匀速直线运动',
 *       sceneId: 'uniform_motion_basic',
 *       position: { x: 100, y: 100 },
 *       size: { width: 600, height: 400 },
 *     });
 *   };
 *
 *   return (
 *     <div>
 *       <button onClick={handleCreateScene}>新建场景窗口</button>
 *       {windows.map(window => (
 *         <SceneWindow
 *           key={window.id}
 *           window={window}
 *           isActive={window.id === activeWindowId}
 *           onClose={() => closeWindow(window.id)}
 *           onActivate={() => activateWindow(window.id)}
 *         />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useMDIManager(): UseMDIManagerReturn {
  const [windows, setWindows] = useState<SceneWindow[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [layout, setLayout] = useState<WindowLayout>(WindowLayout.CASCADE);
  const [syncConfig, setSyncConfig] = useState<SyncConfig>({});

  const nextZIndexRef = useRef(100);

  // 创建新窗口
  const createWindow = useCallback((config: SceneWindowConfig) => {
    const newWindow: SceneWindow = {
      ...config,
      windowState: WindowState.NORMAL,
      position: config.position || { x: 50, y: 50 },
      size: config.size || { width: 600, height: 400 },
      minSize: config.minSize || { width: 300, height: 200 },
      closable: config.closable ?? true,
      minimizable: config.minimizable ?? true,
      maximizable: config.maximizable ?? true,
      zIndex: nextZIndexRef.current++,
      isActive: true,
      isVisible: true,
      createdAt: Date.now(),
      lastActivatedAt: Date.now(),
    };

    setWindows((prev) => {
      // 将其他窗口设置为非活动
      const deactivated = prev.map((w) => ({ ...w, isActive: false }));
      return [...deactivated, newWindow];
    });

    setActiveWindowId(newWindow.id);
  }, []);

  // 关闭窗口
  const closeWindow = useCallback((windowId: string) => {
    setWindows((prev) => {
      const filtered = prev.filter((w) => w.id !== windowId);

      // 如果关闭的是活动窗口，激活另一个窗口
      if (activeWindowId === windowId && filtered.length > 0) {
        // 激活最近激活的窗口
        const latest = filtered.reduce((a, b) =>
          a.lastActivatedAt > b.lastActivatedAt ? a : b
        );
        setActiveWindowId(latest.id);
        return filtered.map((w) => ({ ...w, isActive: w.id === latest.id }));
      } else if (filtered.length === 0) {
        setActiveWindowId(null);
      }

      return filtered;
    });
  }, [activeWindowId]);

  // 激活窗口（置顶）
  const activateWindow = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) => ({
        ...w,
        isActive: w.id === windowId,
        zIndex: w.id === windowId ? nextZIndexRef.current++ : w.zIndex,
        lastActivatedAt: w.id === windowId ? Date.now() : w.lastActivatedAt,
      }))
    );
    setActiveWindowId(windowId);
  }, []);

  // 最小化窗口
  const minimizeWindow = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === windowId
          ? { ...w, windowState: WindowState.MINIMIZED, isActive: false }
          : w
      )
    );
  }, []);

  // 最大化窗口
  const maximizeWindow = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === windowId
          ? { ...w, windowState: WindowState.MAXIMIZED }
          : w.id === windowId
          ? { ...w, isActive: false }
          : w
      )
    );
    activateWindow(windowId);
  }, [activateWindow]);

  // 还原窗口
  const restoreWindow = useCallback((windowId: string) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === windowId
          ? { ...w, windowState: WindowState.NORMAL }
          : w
      )
    );
    activateWindow(windowId);
  }, [activateWindow]);

  // 更新窗口位置
  const updateWindowPosition = useCallback((windowId: string, position: { x: number; y: number }) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, position } : w))
    );
  }, []);

  // 更新窗口大小
  const updateWindowSize = useCallback((windowId: string, size: { width: number; height: number }) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === windowId
          ? { ...w, size: { width: Math.max(size.width, w.minSize.width), height: Math.max(size.height, w.minSize.height) } }
          : w
      )
    );
  }, []);

  // 设置布局模式
  const setLayoutMode = useCallback((newLayout: WindowLayout) => {
    setLayout(newLayout);
    applyLayoutByType(newLayout, windows, setWindows);
  }, [windows]);

  // 应用布局
  const applyLayoutByType = useCallback((
    layoutType: WindowLayout,
    currentWindows: SceneWindow[],
    setWindowsFn: React.Dispatch<React.SetStateAction<SceneWindow[]>>
  ) => {
    const visibleWindows = currentWindows.filter((w) => w.isVisible);

    switch (layoutType) {
      case WindowLayout.TILE_HORIZONTAL:
        tileWindowsFn(visibleWindows, 'horizontal', setWindowsFn);
        break;
      case WindowLayout.TILE_VERTICAL:
        tileWindowsFn(visibleWindows, 'vertical', setWindowsFn);
        break;
      case WindowLayout.GRID:
        gridWindowsFn(visibleWindows, setWindowsFn);
        break;
      case WindowLayout.CASCADE:
        cascadeWindowsFn(visibleWindows, setWindowsFn);
        break;
    }
  }, []);

  // 平铺窗口
  const tileWindowsFn = useCallback((
    visibleWindows: SceneWindow[],
    direction: 'horizontal' | 'vertical',
    setWindowsFn: React.Dispatch<React.SetStateAction<SceneWindow[]>>
  ) => {
    if (visibleWindows.length === 0) return;

    const containerSize = { width: 1200, height: 800 }; // 假设容器大小

    setWindowsFn((prev) => {
      const updated = [...prev];
      const windowIds = visibleWindows.map((w) => w.id);

      if (direction === 'horizontal') {
        const width = containerSize.width / visibleWindows.length;
        windowIds.forEach((id, index) => {
          const idx = updated.findIndex((w) => w.id === id);
          if (idx !== -1) {
            updated[idx] = {
              ...updated[idx],
              position: { x: width * index, y: 0 },
              size: { width, height: containerSize.height },
              windowState: WindowState.NORMAL,
            };
          }
        });
      } else {
        const height = containerSize.height / visibleWindows.length;
        windowIds.forEach((id, index) => {
          const idx = updated.findIndex((w) => w.id === id);
          if (idx !== -1) {
            updated[idx] = {
              ...updated[idx],
              position: { x: 0, y: height * index },
              size: { width: containerSize.width, height },
              windowState: WindowState.NORMAL,
            };
          }
        });
      }

      return updated;
    });
  }, []);

  // 层叠窗口
  const cascadeWindowsFn = useCallback((
    visibleWindows: SceneWindow[],
    setWindowsFn: React.Dispatch<React.SetStateAction<SceneWindow[]>>
  ) => {
    const offset = 30;

    setWindowsFn((prev) => {
      const updated = [...prev];
      const windowIds = visibleWindows.map((w) => w.id);

      windowIds.forEach((id, index) => {
        const idx = updated.findIndex((w) => w.id === id);
        if (idx !== -1) {
          updated[idx] = {
            ...updated[idx],
            position: { x: 50 + offset * index, y: 50 + offset * index },
            windowState: WindowState.NORMAL,
          };
        }
      });

      return updated;
    });
  }, []);

  // 网格布局
  const gridWindowsFn = useCallback((
    visibleWindows: SceneWindow[],
    setWindowsFn: React.Dispatch<React.SetStateAction<SceneWindow[]>>
  ) => {
    if (visibleWindows.length === 0) return;

    const containerSize = { width: 1200, height: 800 };
    const cols = Math.ceil(Math.sqrt(visibleWindows.length));
    const rows = Math.ceil(visibleWindows.length / cols);

    const cellWidth = containerSize.width / cols;
    const cellHeight = containerSize.height / rows;

    setWindowsFn((prev) => {
      const updated = [...prev];
      const windowIds = visibleWindows.map((w) => w.id);

      windowIds.forEach((id, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const idx = updated.findIndex((w) => w.id === id);
        if (idx !== -1) {
          updated[idx] = {
            ...updated[idx],
            position: { x: cellWidth * col, y: cellHeight * row },
            size: { width: cellWidth, height: cellHeight },
            windowState: WindowState.NORMAL,
          };
        }
      });

      return updated;
    });
  }, []);

  // 平铺所有窗口
  const tileWindows = useCallback((direction: 'horizontal' | 'vertical') => {
    const visibleWindows = windows.filter((w) => w.isVisible);
    setWindows((prev) => {
      const updated = [...prev];
      const windowIds = visibleWindows.map((w) => w.id);

      if (direction === 'horizontal') {
        const width = 1200 / visibleWindows.length;
        windowIds.forEach((id, index) => {
          const idx = updated.findIndex((w) => w.id === id);
          if (idx !== -1) {
            updated[idx] = {
              ...updated[idx],
              position: { x: width * index, y: 0 },
              size: { width, height: 800 },
              windowState: WindowState.NORMAL,
            };
          }
        });
      } else {
        const height = 800 / visibleWindows.length;
        windowIds.forEach((id, index) => {
          const idx = updated.findIndex((w) => w.id === id);
          if (idx !== -1) {
            updated[idx] = {
              ...updated[idx],
              position: { x: 0, y: height * index },
              size: { width: 1200, height },
              windowState: WindowState.NORMAL,
            };
          }
        });
      }

      return updated;
    });
  }, [windows]);

  // 层叠所有窗口
  const cascadeWindows = useCallback(() => {
    const visibleWindows = windows.filter((w) => w.isVisible);
    const offset = 30;

    setWindows((prev) => {
      const updated = [...prev];
      const windowIds = visibleWindows.map((w) => w.id);

      windowIds.forEach((id, index) => {
        const idx = updated.findIndex((w) => w.id === id);
        if (idx !== -1) {
          updated[idx] = {
            ...updated[idx],
            position: { x: 50 + offset * index, y: 50 + offset * index },
            windowState: WindowState.NORMAL,
          };
        }
      });

      return updated;
    });
  }, [windows]);

  // 网格布局所有窗口
  const gridWindows = useCallback(() => {
    const visibleWindows = windows.filter((w) => w.isVisible);
    if (visibleWindows.length === 0) return;

    const cols = Math.ceil(Math.sqrt(visibleWindows.length));
    const rows = Math.ceil(visibleWindows.length / cols);
    const cellWidth = 1200 / cols;
    const cellHeight = 800 / rows;

    setWindows((prev) => {
      const updated = [...prev];
      const windowIds = visibleWindows.map((w) => w.id);

      windowIds.forEach((id, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const idx = updated.findIndex((w) => w.id === id);
        if (idx !== -1) {
          updated[idx] = {
            ...updated[idx],
            position: { x: cellWidth * col, y: cellHeight * row },
            size: { width: cellWidth, height: cellHeight },
            windowState: WindowState.NORMAL,
          };
        }
      });

      return updated;
    });
  }, [windows]);

  // 应用布局
  const applyLayout = useCallback(() => {
    applyLayoutByType(layout, windows, setWindows);
  }, [layout, windows, applyLayoutByType]);

  // 更新同步配置
  const updateSyncConfig = useCallback((config: Partial<SyncConfig>) => {
    setSyncConfig((prev) => ({ ...prev, ...config }));
  }, []);

  // 设置主窗口
  const setMasterWindow = useCallback((windowId: string) => {
    setSyncConfig((prev) => ({ ...prev, masterWindowId: windowId }));
  }, []);

  // 清空所有窗口
  const closeAllWindows = useCallback(() => {
    setWindows([]);
    setActiveWindowId(null);
  }, []);

  // 监听布局变化，自动应用
  useEffect(() => {
    applyLayoutByType(layout, windows, setWindows);
  }, [layout, windows.length]);

  return {
    windows,
    activeWindowId,
    layout,
    syncConfig,
    createWindow,
    closeWindow,
    activateWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    updateWindowPosition,
    updateWindowSize,
    setLayout: setLayoutMode,
    applyLayout,
    updateSyncConfig,
    setMasterWindow,
    tileWindows,
    cascadeWindows,
    gridWindows,
    closeAllWindows,
  };
}
