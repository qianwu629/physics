/**
 * useSceneRecorder - 场景录制与回放 Hook
 *
 * 提供场景录制与回放功能:
 * - 关键帧录制
 * - 回放控制
 * - 录制数据导出
 * - 时间轴编辑
 */

import { useCallback, useEffect, useRef, useState } from 'react';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 录制状态
 */
export enum RecordingStatus {
  IDLE = 'idle',         // 空闲（未录制）
  RECORDING = 'recording', // 录制中
  PAUSED = 'paused',     // 录制暂停
  PLAYING = 'playing',   // 回放中
  STOPPED = 'stopped',   // 回放停止
}

/**
 * 关键帧数据
 */
export interface Keyframe {
  /** 关键帧 ID */
  id: string;
  /** 时间戳（秒） */
  timestamp: number;
  /** 物体状态映射 */
  objectStates: Record<string, ObjectState>;
  /** 录制时间 */
  recordedAt: number;
}

/**
 * 物体状态
 */
export interface ObjectState {
  /** 物体 ID */
  id: string;
  /** 位置 [x, y, z] */
  position: [number, number, number];
  /** 旋转 [x, y, z]（四元数或欧拉角） */
  rotation: [number, number, number];
  /** 缩放 [x, y, z] */
  scale: [number, number, number];
  /** 线性速度 */
  velocity?: [number, number, number];
  /** 角速度 */
  angularVelocity?: [number, number, number];
  /** 其他自定义数据 */
  metadata?: Record<string, any>;
}

/**
 * 录制配置
 */
export interface RecordingConfig {
  /** 采样间隔（毫秒） */
  sampleInterval: number;
  /** 自动清理关键帧（超过此时间的关键帧将被删除） */
  maxKeyframeAge: number;
  /** 是否循环回放 */
  loopPlayback: boolean;
  /** 回放速度 */
  playbackSpeed: number;
  /** 是否录制速度 */
  recordVelocity: boolean;
}

/**
 * 录制数据
 */
export interface RecordingData {
  /** 录制 ID */
  id: string;
  /** 录制名称 */
  name: string;
  /** 录制描述 */
  description?: string;
  /** 关键帧列表 */
  keyframes: Keyframe[];
  /** 总时长（秒） */
  duration: number;
  /** 创建时间 */
  createdAt: number;
  /** 录制配置 */
  config: RecordingConfig;
}

/**
 * 回放状态
 */
export interface PlaybackState {
  /** 当前回放时间 */
  currentTime: number;
  /** 总时长 */
  duration: number;
  /** 进度（0-1） */
  progress: number;
  /** 是否正在播放 */
  isPlaying: boolean;
  /** 播放速度 */
  speed: number;
  /** 是否循环 */
  loop: boolean;
}

// ============================================================================
// 默认配置
// ============================================================================

const DEFAULT_CONFIG: RecordingConfig = {
  sampleInterval: 100,        // 100ms 采样间隔
  maxKeyframeAge: Infinity,   // 不自动清理
  loopPlayback: false,
  playbackSpeed: 1.0,
  recordVelocity: true,
};

// ============================================================================
// useSceneRecorder Hook
// ============================================================================

/**
 * useSceneRecorder Hook 返回值
 */
export interface UseSceneRecorderReturn {
  /** 录制状态 */
  recordingStatus: RecordingStatus;
  /** 当前录制数据 */
  recordingData: RecordingData | null;
  /** 回放状态 */
  playbackState: PlaybackState;

  /** 录制控制 */
  startRecording: (name?: string, config?: Partial<RecordingConfig>) => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => void;
  addKeyframe: (timestamp: number, objectStates: Record<string, ObjectState>) => void;

  /** 回放控制 */
  startPlayback: (recording: RecordingData) => void;
  pausePlayback: () => void;
  resumePlayback: () => void;
  stopPlayback: () => void;
  seekTo: (time: number) => void;
  seekToProgress: (progress: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  toggleLoop: () => void;

  /** 数据管理 */
  exportRecording: () => string;
  importRecording: (jsonData: string) => RecordingData;
  saveRecording: (key: string) => void;
  loadRecording: (key: string) => RecordingData | null;
  deleteRecording: (key: string) => void;
  clearRecording: () => void;

  /** 统计信息 */
  getKeyframeCount: () => number;
  getDuration: () => number;
  getCurrentObjectState: (objectId: string) => ObjectState | null;
  getAllObjectStates: () => Record<string, ObjectState>;
}

/**
 * 生成录制 ID
 */
const generateRecordingId = (): string => {
  return `recording_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * 生成关键帧 ID
 */
const generateKeyframeId = (): string => {
  return `keyframe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * useSceneRecorder - 场景录制与回放 Hook
 *
 * @returns 场景录制器 API
 *
 * @example
 * ```tsx
 * function SceneRecorder() {
 *   const {
 *     recordingStatus,
 *     recordingData,
 *     playbackState,
 *     startRecording,
 *     pauseRecording,
 *     stopRecording,
 *     startPlayback,
 *     pausePlayback,
 *     seekTo,
 *     addKeyframe,
 *   } = useSceneRecorder();
 *
 *   // 在仿真循环中添加关键帧
 *   useEffect(() => {
 *     if (recordingStatus === RecordingStatus.RECORDING) {
 *       const objectStates = captureObjectStates();
 *       addKeyframe(simulationTime, objectStates);
 *     }
 *   }, [simulationTime]);
 *
 *   return (
 *     <div>
 *       <RecordingControlPanel
 *         status={recordingStatus}
 *         onStart={startRecording}
 *         onPause={pauseRecording}
 *         onStop={stopRecording}
 *       />
 *       <PlaybackControlPanel
 *         state={playbackState}
 *         onPlay={startPlayback}
 *         onPause={pausePlayback}
 *         onSeek={seekTo}
 *       />
 *     </div>
 *   );
 * }
 * ```
 */
export function useSceneRecorder(): UseSceneRecorderReturn {
  // 录制状态
  const [recordingStatus, setRecordingStatus] = useState<RecordingStatus>(RecordingStatus.IDLE);
  const [recordingData, setRecordingData] = useState<RecordingData | null>(null);
  const [config, setConfig] = useState<RecordingConfig>(DEFAULT_CONFIG);

  // 回放状态
  const [playbackState, setPlaybackState] = useState<PlaybackState>({
    currentTime: 0,
    duration: 0,
    progress: 0,
    isPlaying: false,
    speed: 1.0,
    loop: false,
  });

  // Refs
  const recordingStartTimeRef = useRef<number>(0);
  const playbackTimerRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  // ============================================================================
  // 录制控制
  // ============================================================================

  /**
   * 开始录制
   */
  const startRecording = useCallback((name?: string, configOverrides?: Partial<RecordingConfig>) => {
    const newConfig = { ...DEFAULT_CONFIG, ...configOverrides };
    setConfig(newConfig);

    const newRecording: RecordingData = {
      id: generateRecordingId(),
      name: name || `录制_${new Date().toLocaleString('zh-CN')}`,
      keyframes: [],
      duration: 0,
      createdAt: Date.now(),
      config: newConfig,
    };

    setRecordingData(newRecording);
    setRecordingStatus(RecordingStatus.RECORDING);
    recordingStartTimeRef.current = Date.now();
    lastFrameTimeRef.current = 0;
  }, []);

  /**
   * 暂停录制
   */
  const pauseRecording = useCallback(() => {
    if (recordingStatus === RecordingStatus.RECORDING) {
      setRecordingStatus(RecordingStatus.PAUSED);
    }
  }, [recordingStatus]);

  /**
   * 恢复录制
   */
  const resumeRecording = useCallback(() => {
    if (recordingStatus === RecordingStatus.PAUSED) {
      setRecordingStatus(RecordingStatus.RECORDING);
    }
  }, [recordingStatus]);

  /**
   * 停止录制
   */
  const stopRecording = useCallback(() => {
    if (recordingData) {
      // 更新总时长
      const duration = recordingData.keyframes.length > 0
        ? recordingData.keyframes[recordingData.keyframes.length - 1].timestamp
        : 0;

      setRecordingData((prev) => prev ? { ...prev, duration } : null);
    }

    setRecordingStatus(RecordingStatus.IDLE);
  }, [recordingData]);

  /**
   * 添加关键帧
   */
  const addKeyframe = useCallback((timestamp: number, objectStates: Record<string, ObjectState>) => {
    if (recordingStatus !== RecordingStatus.RECORDING || !recordingData) {
      return;
    }

    // 检查采样间隔
    const timeSinceLastFrame = timestamp - lastFrameTimeRef.current;
    if (timeSinceLastFrame < config.sampleInterval / 1000) {
      return; // 跳过此帧
    }

    const keyframe: Keyframe = {
      id: generateKeyframeId(),
      timestamp,
      objectStates: { ...objectStates },
      recordedAt: Date.now(),
    };

    setRecordingData((prev) => {
      if (!prev) return null;

      // 清理过期关键帧
      let filteredKeyframes = prev.keyframes;
      if (config.maxKeyframeAge < Infinity) {
        const cutoffTime = timestamp - config.maxKeyframeAge / 1000;
        filteredKeyframes = prev.keyframes.filter(kf => kf.timestamp >= cutoffTime);
      }

      return {
        ...prev,
        keyframes: [...filteredKeyframes, keyframe],
        duration: timestamp,
      };
    });

    lastFrameTimeRef.current = timestamp;
  }, [recordingStatus, recordingData, config]);

  // ============================================================================
  // 回放控制
  // ============================================================================

  /**
   * 启动回放计时器
   */
  const startPlaybackTimer = useCallback(() => {
    if (playbackTimerRef.current !== null) {
      return;
    }

    const startTime = Date.now();
    const startOffset = playbackState.currentTime;

    playbackTimerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000 * playbackState.speed;
      const newTime = startOffset + elapsed;

      if (newTime >= playbackState.duration) {
        // 回放结束
        if (playbackState.loop) {
          seekTo(0);
        } else {
          pausePlayback();
          seekTo(playbackState.duration);
        }
      } else {
        setPlaybackState((prev) => ({
          ...prev,
          currentTime: newTime,
          progress: newTime / prev.duration,
        }));
      }
    }, 16); // ~60 FPS
  }, [playbackState]);

  /**
   * 停止回放计时器
   */
  const stopPlaybackTimer = useCallback(() => {
    if (playbackTimerRef.current !== null) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
  }, []);

  /**
   * 开始回放
   */
  const startPlayback = useCallback((recording: RecordingData) => {
    stopPlaybackTimer();

    setRecordingData(recording);
    setPlaybackState({
      currentTime: 0,
      duration: recording.duration,
      progress: 0,
      isPlaying: true,
      speed: recording.config.playbackSpeed,
      loop: recording.config.loopPlayback,
    });
    setRecordingStatus(RecordingStatus.PLAYING);

    startPlaybackTimer();
  }, [startPlaybackTimer, stopPlaybackTimer]);

  /**
   * 暂停回放
   */
  const pausePlayback = useCallback(() => {
    stopPlaybackTimer();
    setPlaybackState((prev) => ({
      ...prev,
      isPlaying: false,
    }));
    setRecordingStatus(RecordingStatus.STOPPED);
  }, [stopPlaybackTimer]);

  /**
   * 恢复回放
   */
  const resumePlayback = useCallback(() => {
    if (recordingStatus === RecordingStatus.STOPPED) {
      setPlaybackState((prev) => ({
        ...prev,
        isPlaying: true,
      }));
      setRecordingStatus(RecordingStatus.PLAYING);
      startPlaybackTimer();
    }
  }, [recordingStatus, startPlaybackTimer]);

  /**
   * 停止回放
   */
  const stopPlaybackInternal = useCallback(() => {
    stopPlaybackTimer();
    setPlaybackState({
      currentTime: 0,
      duration: 0,
      progress: 0,
      isPlaying: false,
      speed: 1.0,
      loop: false,
    });
    setRecordingStatus(RecordingStatus.IDLE);
  }, [stopPlaybackTimer]);

  /**
   * 跳转到指定时间
   */
  const seekTo = useCallback((time: number) => {
    const clampedTime = Math.max(0, Math.min(time, playbackState.duration));
    setPlaybackState((prev) => ({
      ...prev,
      currentTime: clampedTime,
      progress: clampedTime / prev.duration,
    }));
  }, [playbackState.duration]);

  /**
   * 跳转到指定进度
   */
  const seekToProgress = useCallback((progress: number) => {
    const clampedProgress = Math.max(0, Math.min(progress, 1));
    seekTo(clampedProgress * playbackState.duration);
  }, [playbackState.duration, seekTo]);

  /**
   * 设置播放速度
   */
  const setPlaybackSpeed = useCallback((speed: number) => {
    // 重启计时器以应用新速度
    stopPlaybackTimer();

    setPlaybackState((prev) => ({
      ...prev,
      speed,
    }));

    if (playbackState.isPlaying) {
      startPlaybackTimer();
    }
  }, [playbackState.isPlaying, startPlaybackTimer, stopPlaybackTimer]);

  /**
   * 切换循环模式
   */
  const toggleLoop = useCallback(() => {
    setPlaybackState((prev) => ({
      ...prev,
      loop: !prev.loop,
    }));
  }, []);

  // ============================================================================
  // 数据管理
  // ============================================================================

  /**
   * 导出录制数据
   */
  const exportRecording = useCallback((): string => {
    if (!recordingData) {
      throw new Error('没有可导出的录制数据');
    }
    return JSON.stringify(recordingData, null, 2);
  }, [recordingData]);

  /**
   * 导入录制数据
   */
  const importRecording = useCallback((jsonData: string): RecordingData => {
    try {
      const parsed = JSON.parse(jsonData) as RecordingData;

      // 验证数据格式
      if (!parsed.id || !parsed.keyframes || !Array.isArray(parsed.keyframes)) {
        throw new Error('无效的录制数据格式');
      }

      return parsed;
    } catch (error) {
      console.error('导入录制数据失败:', error);
      throw new Error('导入失败: 无效的 JSON 数据');
    }
  }, []);

  /**
   * 保存录制到 localStorage
   */
  const saveRecording = useCallback((key: string) => {
    if (!recordingData) {
      console.error('没有可保存的录制数据');
      return;
    }

    try {
      localStorage.setItem(`recording_${key}`, JSON.stringify(recordingData));
    } catch (error) {
      console.error('保存录制失败:', error);
    }
  }, [recordingData]);

  /**
   * 从 localStorage 加载录制
   */
  const loadRecording = useCallback((key: string): RecordingData | null => {
    try {
      const data = localStorage.getItem(`recording_${key}`);
      if (data) {
        return JSON.parse(data) as RecordingData;
      }
      return null;
    } catch (error) {
      console.error('加载录制失败:', error);
      return null;
    }
  }, []);

  /**
   * 删除录制
   */
  const deleteRecording = useCallback((key: string) => {
    try {
      localStorage.removeItem(`recording_${key}`);
    } catch (error) {
      console.error('删除录制失败:', error);
    }
  }, []);

  /**
   * 清空当前录制
   */
  const clearRecording = useCallback(() => {
    stopPlaybackInternal();
    setRecordingData(null);
    setRecordingStatus(RecordingStatus.IDLE);
  }, [stopPlaybackInternal]);

  // ============================================================================
  // 统计信息
  // ============================================================================

  /**
   * 获取关键帧数量
   */
  const getKeyframeCount = useCallback((): number => {
    return recordingData?.keyframes.length ?? 0;
  }, [recordingData]);

  /**
   * 获取录制时长
   */
  const getDuration = useCallback((): number => {
    return recordingData?.duration ?? 0;
  }, [recordingData]);

  /**
   * 插值计算物体状态
   */
  const interpolateObjectState = useCallback((
    objectId: string,
    time: number
  ): ObjectState | null => {
    if (!recordingData || recordingData.keyframes.length === 0) {
      return null;
    }

    const keyframes = recordingData.keyframes;

    // 找到前后关键帧
    let prevFrame: Keyframe | null = null;
    let nextFrame: Keyframe | null = null;

    for (let i = 0; i < keyframes.length; i++) {
      if (keyframes[i].timestamp <= time) {
        prevFrame = keyframes[i];
      }
      if (keyframes[i].timestamp >= time && !nextFrame) {
        nextFrame = keyframes[i];
        break;
      }
    }

    if (!prevFrame && !nextFrame) {
      return null;
    }

    if (!prevFrame) {
      return nextFrame.objectStates[objectId] || null;
    }

    if (!nextFrame) {
      return prevFrame.objectStates[objectId] || null;
    }

    if (prevFrame.id === nextFrame.id) {
      return prevFrame.objectStates[objectId] || null;
    }

    // 线性插值
    const prevState = prevFrame.objectStates[objectId];
    const nextState = nextFrame.objectStates[objectId];

    if (!prevState || !nextState) {
      return prevState || nextState || null;
    }

    const t = (time - prevFrame.timestamp) / (nextFrame.timestamp - prevFrame.timestamp);

    return {
      id: objectId,
      position: [
        prevState.position[0] + (nextState.position[0] - prevState.position[0]) * t,
        prevState.position[1] + (nextState.position[1] - prevState.position[1]) * t,
        prevState.position[2] + (nextState.position[2] - prevState.position[2]) * t,
      ],
      rotation: [
        prevState.rotation[0] + (nextState.rotation[0] - prevState.rotation[0]) * t,
        prevState.rotation[1] + (nextState.rotation[1] - prevState.rotation[1]) * t,
        prevState.rotation[2] + (nextState.rotation[2] - prevState.rotation[2]) * t,
      ],
      scale: [
        prevState.scale[0] + (nextState.scale[0] - prevState.scale[0]) * t,
        prevState.scale[1] + (nextState.scale[1] - prevState.scale[1]) * t,
        prevState.scale[2] + (nextState.scale[2] - prevState.scale[2]) * t,
      ],
      velocity: nextState.velocity,
      angularVelocity: nextState.angularVelocity,
      metadata: nextState.metadata,
    };
  }, [recordingData]);

  /**
   * 获取当前时间的物体状态
   */
  const getCurrentObjectState = useCallback((objectId: string): ObjectState | null => {
    if (recordingStatus === RecordingStatus.PLAYING || recordingStatus === RecordingStatus.STOPPED) {
      return interpolateObjectState(objectId, playbackState.currentTime);
    }
    return recordingData?.keyframes[recordingData.keyframes.length - 1]?.objectStates[objectId] || null;
  }, [recordingStatus, playbackState.currentTime, recordingData, interpolateObjectState]);

  /**
   * 获取所有物体的当前状态
   */
  const getAllObjectStates = useCallback((): Record<string, ObjectState> => {
    if (!recordingData) {
      return {};
    }

    const states: Record<string, ObjectState> = {};

    if (recordingStatus === RecordingStatus.PLAYING || recordingStatus === RecordingStatus.STOPPED) {
      // 回放模式：插值计算所有物体状态
      const lastFrame = recordingData.keyframes[recordingData.keyframes.length - 1];
      if (lastFrame) {
        Object.keys(lastFrame.objectStates).forEach(objectId => {
          const state = getCurrentObjectState(objectId);
          if (state) {
            states[objectId] = state;
          }
        });
      }
    } else {
      // 录制模式：返回最后一帧
      const lastFrame = recordingData.keyframes[recordingData.keyframes.length - 1];
      if (lastFrame) {
        Object.assign(states, lastFrame.objectStates);
      }
    }

    return states;
  }, [recordingData, recordingStatus, getCurrentObjectState]);

  // 清理定时器
  useEffect(() => {
    return () => {
      stopPlaybackTimer();
    };
  }, [stopPlaybackTimer]);

  return {
    recordingStatus,
    recordingData,
    playbackState,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    addKeyframe,
    startPlayback,
    pausePlayback,
    resumePlayback,
    stopPlayback: stopPlaybackInternal,
    seekTo,
    seekToProgress,
    setPlaybackSpeed,
    toggleLoop,
    exportRecording,
    importRecording,
    saveRecording,
    loadRecording,
    deleteRecording,
    clearRecording,
    getKeyframeCount,
    getDuration,
    getCurrentObjectState,
    getAllObjectStates,
  };
}
