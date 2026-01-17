import { create } from 'zustand';
import { SimulationStatus, SceneSummary, BodyState } from '@/negotiate/types';

/**
 * 仿真状态管理 Store
 */

/**
 * 历史数据点
 */
export interface HistoryDataPoint {
  time: number;
  bodies: Record<string, BodyState>;
}

interface SimulationState {
  // 当前仿真状态
  status: SimulationStatus;
  simulationId: string | null;
  sceneId: string | null;

  // 当前场景信息
  currentScene: SceneSummary | null;
  sceneConfig: Record<string, any>;

  // 实时数据
  currentTime: number;
  bodies: Record<string, BodyState>;

  // 历史数据（用于图表）
  history: HistoryDataPoint[];
  maxHistorySize: number; // 最大历史记录数，避免内存溢出

  // 连接状态
  connected: boolean;
  connecting: boolean;
  error: string | null;

  // UI 状态
  selectedSceneId: string | null;
  isPlaying: boolean;
  isResetting: boolean;
  timeStep: number;
  playbackSpeed: number;

  // Actions
  setStatus: (status: SimulationStatus) => void;
  setSimulationId: (id: string | null) => void;
  setSceneId: (id: string | null) => void;
  setCurrentScene: (scene: SceneSummary | null) => void;
  setSceneConfig: (config: Record<string, any>) => void;
  setCurrentTime: (time: number) => void;
  setBodies: (bodies: Record<string, BodyState>) => void;
  updateBody: (bodyId: string, state: BodyState) => void;
  removeBody: (bodyId: string) => void;
  clearBodies: () => void;
  addHistoryPoint: (point: HistoryDataPoint) => void;
  clearHistory: () => void;
  setConnected: (connected: boolean) => void;
  setConnecting: (connecting: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedSceneId: (id: string | null) => void;
  setIsPlaying: (playing: boolean) => void;
  setIsResetting: (resetting: boolean) => void;
  setTimeStep: (step: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  reset: () => void;
}

const initialState = {
  status: SimulationStatus.CREATED,
  simulationId: null,
  sceneId: null,
  currentScene: null,
  sceneConfig: {},
  currentTime: 0,
  bodies: {},
  history: [] as HistoryDataPoint[],
  maxHistorySize: 1000, // 默认存储最近 1000 个数据点
  connected: false,
  connecting: false,
  error: null,
  selectedSceneId: null,
  isPlaying: false,
  isResetting: false,
  timeStep: 0.01,
  playbackSpeed: 1.0,
};

export const useSimulationStore = create<SimulationState>((set, get) => ({
  ...initialState,

  setStatus: (status) => set({ status }),

  setSimulationId: (id) => set({ simulationId: id }),

  setSceneId: (id) => set({ sceneId: id }),

  setCurrentScene: (scene) => set({ currentScene: scene }),

  setSceneConfig: (config) => set({ sceneConfig: config }),

  setCurrentTime: (time) => set({ currentTime: time }),

  setBodies: (bodies) => set({ bodies }),

  updateBody: (bodyId, state) =>
    set((prev) => ({
      bodies: {
        ...prev.bodies,
        [bodyId]: state,
      },
    })),

  /**
   * 删除单个物体
   */
  removeBody: (bodyId) =>
    set((prev) => {
      const newBodies = { ...prev.bodies };
      delete newBodies[bodyId];
      return { bodies: newBodies };
    }),

  /**
   * 清除所有物体
   */
  clearBodies: () => set({ bodies: {} }),

  /**
   * 添加历史数据点
   * 自动限制历史记录数量，避免内存溢出
   */
  addHistoryPoint: (point) =>
    set((prev) => {
      const newHistory = [...prev.history, point];
      // 如果超过最大长度，移除最旧的数据
      const trimmedHistory =
        newHistory.length > prev.maxHistorySize
          ? newHistory.slice(-prev.maxHistorySize)
          : newHistory;
      return { history: trimmedHistory };
    }),

  /**
   * 清空历史数据
   */
  clearHistory: () => set({ history: [] }),

  setConnected: (connected) => set({ connected }),

  setConnecting: (connecting) => set({ connecting }),

  setError: (error) => set({ error }),

  setSelectedSceneId: (id) => set({ selectedSceneId: id }),

  setIsPlaying: (playing) => set({ isPlaying: playing }),

  setTimeStep: (step) => set({ timeStep: step }),

  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),

  reset: () => set(initialState),
}));
