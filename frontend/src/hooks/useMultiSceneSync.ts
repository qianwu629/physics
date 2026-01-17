/**
 * useMultiSceneSync - 多场景同步控制 Hook
 *
 * 提供多场景之间的同步控制功能:
 * - 播放状态同步
 * - 时间步长同步
 * - 参数变化同步
 * - 主从窗口管理
 */

import { useCallback, useEffect, useRef } from 'react';
import { SyncConfig, SceneWindow } from './useMDIManager';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 同步事件类型
 */
export enum SyncEventType {
  PLAYBACK_STATE_CHANGED = 'playback_state_changed',
  TIME_STEP_CHANGED = 'time_step_changed',
  PARAMETER_CHANGED = 'parameter_changed',
  WINDOW_ACTIVATED = 'window_activated',
  MASTER_CHANGED = 'master_changed',
}

/**
 * 同步事件
 */
export interface SyncEvent {
  type: SyncEventType;
  sourceWindowId: string;
  timestamp: number;
  data: any;
}

/**
 * 同步事件监听器
 */
export type SyncEventListener = (event: SyncEvent) => void;

/**
 * 播放状态
 */
export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  timeStep: number;
  playbackSpeed: number;
}

/**
 * 参数变化数据
 */
export interface ParameterChangeData {
  bodyId: string;
  parameterName: string;
  value: any;
}

// ============================================================================
// useMultiSceneSync Hook
// ============================================================================

/**
 * useMultiSceneSync Hook 返回值
 */
export interface UseMultiSceneSyncReturn {
  /** 同步配置 */
  syncConfig: SyncConfig;
  /** 播放状态映射 */
  playbackStates: Map<string, PlaybackState>;
  /** 主窗口 ID */
  masterWindowId: string | null;

  /** 更新同步配置 */
  updateSyncConfig: (config: Partial<SyncConfig>) => void;
  /** 设置主窗口 */
  setMasterWindow: (windowId: string) => void;

  /** 同步播放状态 */
  syncPlaybackState: (windowId: string, state: PlaybackState) => void;
  /** 同步时间步长 */
  syncTimeStep: (windowId: string, timeStep: number) => void;
  /** 同步参数变化 */
  syncParameterChange: (windowId: string, data: ParameterChangeData) => void;

  /** 添加事件监听器 */
  addEventListener: (listener: SyncEventListener) => () => void;
  /** 移除事件监听器 */
  removeEventListener: (listener: SyncEventListener) => void;

  /** 获取窗口播放状态 */
  getPlaybackState: (windowId: string) => PlaybackState | undefined;
  /** 更新窗口播放状态 */
  updatePlaybackState: (windowId: string, state: Partial<PlaybackState>) => void;
}

/**
 * useMultiSceneSync - 多场景同步控制 Hook
 *
 * @param windows 场景窗口列表
 * @param initialSyncConfig 初始同步配置
 *
 * @returns 多场景同步控制 API
 *
 * @example
 * ```tsx
 * function MultiSceneContainer() {
 *   const { windows } = useMDIManager();
 *   const {
 *     syncConfig,
 *     updateSyncConfig,
 *     syncPlaybackState,
 *     syncParameterChange,
 *   } = useMultiSceneSync(windows, {
 *     syncPlayback: true,
 *     syncTimeStep: true,
 *     syncParameters: true,
 *   });
 *
 *   const handlePlayPause = (windowId: string) => {
 *     syncPlaybackState(windowId, {
 *       isPlaying: true,
 *       currentTime: 0,
 *       timeStep: 0.01,
 *       playbackSpeed: 1,
 *     });
 *   };
 *
 *   return (
 *     <div>
 *       <label>
 *         <input
 *           type="checkbox"
 *           checked={syncConfig.syncPlayback}
 *           onChange={(e) => updateSyncConfig({ syncPlayback: e.target.checked })}
 *         />
 *         同步播放状态
 *       </label>
 *       {windows.map(window => (
 *         <SceneWindow
 *           key={window.id}
 *           {...window}
 *           onPlayPause={() => handlePlayPause(window.id)}
 *         />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useMultiSceneSync(
  windows: SceneWindow[],
  initialSyncConfig: SyncConfig = {}
): UseMultiSceneSyncReturn {
  const [syncConfig, setSyncConfig] = React.useState<SyncConfig>({
    syncPlayback: false,
    syncTimeStep: false,
    syncParameters: false,
    ...initialSyncConfig,
  });

  const playbackStatesRef = useRef<Map<string, PlaybackState>>(new Map());
  const masterWindowIdRef = useRef<string | null>(initialSyncConfig.masterWindowId || null);
  const eventListenersRef = useRef<Set<SyncEventListener>>(new Set());

  // 初始化窗口播放状态
  useEffect(() => {
    const currentIds = new Set(windows.map((w) => w.id));
    const existingIds = new Set(playbackStatesRef.current.keys());

    // 移除已关闭窗口的状态
    existingIds.forEach((id) => {
      if (!currentIds.has(id)) {
        playbackStatesRef.current.delete(id);
      }
    });

    // 为新窗口添加默认状态
    windows.forEach((window) => {
      if (!playbackStatesRef.current.has(window.id)) {
        playbackStatesRef.current.set(window.id, {
          isPlaying: false,
          currentTime: 0,
          timeStep: 0.01,
          playbackSpeed: 1,
        });
      }
    });
  }, [windows]);

  // 触发同步事件
  const triggerEvent = useCallback((event: SyncEvent) => {
    eventListenersRef.current.forEach((listener) => {
      listener(event);
    });
  }, []);

  // 更新同步配置
  const updateSyncConfig = useCallback((config: Partial<SyncConfig>) => {
    setSyncConfig((prev) => {
      const updated = { ...prev, ...config };

      // 触发配置变化事件
      triggerEvent({
        type: SyncEventType.MASTER_CHANGED,
        sourceWindowId: masterWindowIdRef.current || '',
        timestamp: Date.now(),
        data: { syncConfig: updated },
      });

      return updated;
    });
  }, [triggerEvent]);

  // 设置主窗口
  const setMasterWindow = useCallback((windowId: string) => {
    masterWindowIdRef.current = windowId;
    updateSyncConfig({ masterWindowId: windowId });

    // 触发主窗口变化事件
    triggerEvent({
      type: SyncEventType.MASTER_CHANGED,
      sourceWindowId: windowId,
      timestamp: Date.now(),
      data: { masterWindowId: windowId },
    });
  }, [updateSyncConfig, triggerEvent]);

  // 同步播放状态
  const syncPlaybackState = useCallback((windowId: string, state: PlaybackState) => {
    // 如果不是主窗口且启用了同步，则忽略
    if (syncConfig.masterWindowId && syncConfig.masterWindowId !== windowId) {
      return;
    }

    if (!syncConfig.syncPlayback) {
      // 如果未启用同步，只更新当前窗口
      playbackStatesRef.current.set(windowId, state);
      return;
    }

    // 同步所有窗口
    windows.forEach((window) => {
      if (window.id !== windowId && window.isVisible) {
        playbackStatesRef.current.set(window.id, {
          ...state,
          currentTime: state.currentTime, // 所有窗口使用相同时间
        });

        // 触发播放状态变化事件
        triggerEvent({
          type: SyncEventType.PLAYBACK_STATE_CHANGED,
          sourceWindowId: windowId,
          timestamp: Date.now(),
          data: { targetWindowId: window.id, state },
        });
      }
    });

    // 更新源窗口
    playbackStatesRef.current.set(windowId, state);
  }, [syncConfig.syncPlayback, syncConfig.masterWindowId, windows, triggerEvent]);

  // 同步时间步长
  const syncTimeStep = useCallback((windowId: string, timeStep: number) => {
    // 如果不是主窗口且启用了同步，则忽略
    if (syncConfig.masterWindowId && syncConfig.masterWindowId !== windowId) {
      return;
    }

    if (!syncConfig.syncTimeStep) {
      // 如果未启用同步，只更新当前窗口
      const currentState = playbackStatesRef.current.get(windowId);
      if (currentState) {
        playbackStatesRef.current.set(windowId, { ...currentState, timeStep });
      }
      return;
    }

    // 同步所有窗口
    windows.forEach((window) => {
      if (window.id !== windowId && window.isVisible) {
        const currentState = playbackStatesRef.current.get(window.id);
        if (currentState) {
          playbackStatesRef.current.set(window.id, { ...currentState, timeStep });

          // 触发时间步长变化事件
          triggerEvent({
            type: SyncEventType.TIME_STEP_CHANGED,
            sourceWindowId: windowId,
            timestamp: Date.now(),
            data: { targetWindowId: window.id, timeStep },
          });
        }
      }
    });

    // 更新源窗口
    const currentState = playbackStatesRef.current.get(windowId);
    if (currentState) {
      playbackStatesRef.current.set(windowId, { ...currentState, timeStep });
    }
  }, [syncConfig.syncTimeStep, syncConfig.masterWindowId, windows, triggerEvent]);

  // 同步参数变化
  const syncParameterChange = useCallback((windowId: string, data: ParameterChangeData) => {
    // 如果不是主窗口且启用了同步，则忽略
    if (syncConfig.masterWindowId && syncConfig.masterWindowId !== windowId) {
      return;
    }

    if (!syncConfig.syncParameters) {
      return;
    }

    // 同步所有窗口
    windows.forEach((window) => {
      if (window.id !== windowId && window.isVisible) {
        // 触发参数变化事件
        triggerEvent({
          type: SyncEventType.PARAMETER_CHANGED,
          sourceWindowId: windowId,
          timestamp: Date.now(),
          data: {
            targetWindowId: window.id,
            parameterData: data,
          },
        });
      }
    });
  }, [syncConfig.syncParameters, syncConfig.masterWindowId, windows, triggerEvent]);

  // 添加事件监听器
  const addEventListener = useCallback((listener: SyncEventListener) => {
    eventListenersRef.current.add(listener);
    return () => {
      eventListenersRef.current.delete(listener);
    };
  }, []);

  // 移除事件监听器
  const removeEventListener = useCallback((listener: SyncEventListener) => {
    eventListenersRef.current.delete(listener);
  }, []);

  // 获取窗口播放状态
  const getPlaybackState = useCallback((windowId: string): PlaybackState | undefined => {
    return playbackStatesRef.current.get(windowId);
  }, []);

  // 更新窗口播放状态
  const updatePlaybackState = useCallback((windowId: string, state: Partial<PlaybackState>) => {
    const currentState = playbackStatesRef.current.get(windowId);
    if (currentState) {
      const updated = { ...currentState, ...state };
      playbackStatesRef.current.set(windowId, updated);
    }
  }, []);

  return {
    syncConfig,
    playbackStates: playbackStatesRef.current,
    masterWindowId: masterWindowIdRef.current,
    updateSyncConfig,
    setMasterWindow,
    syncPlaybackState,
    syncTimeStep,
    syncParameterChange,
    addEventListener,
    removeEventListener,
    getPlaybackState,
    updatePlaybackState,
  };
}

// 导出 React（因为 Hook 中使用了 useState）
import React from 'react';
