import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ============== 类型定义 ==============

/**
 * 仿真设置
 */
export interface SimulationSettings {
  timeStep: number;          // 时间步长 (秒)
  playbackSpeed: number;      // 播放速度倍率
  autoStart: boolean;         // 自动启动仿真
  showVectors: boolean;       // 显示力/速度向量
  showTrails: boolean;        // 显示运动轨迹
  trailLength: number;        // 轨迹长度（点数）
}

/**
 * 视口设置
 */
export interface ViewportSettings {
  showAxes: boolean;          // 显示坐标轴
  showGrid: boolean;          // 显示网格
  gridSize: number;           // 网格大小
  gridDivisions: number;      // 网格分段数
  cameraPosition: [number, number, number]; // 相机位置
  cameraTarget: [number, number, number];   // 相机目标点
}

/**
 * 数据设置
 */
export interface DataSettings {
  sampleRate: number;         // 采样率 (Hz)
  maxDataPoints: number;      // 最大数据点数
  autoExport: boolean;        // 自动导出数据
  exportFormat: 'csv' | 'json' | 'pdf'; // 导出格式
  exportInterval: number;     // 自动导出间隔（秒）
}

/**
 * UI 设置
 */
export interface UISettings {
  sidebarCollapsed: boolean;  // 侧边栏折叠状态
  panelOpacity: number;       // 面板透明度 (0-1)
  fontSize: 'small' | 'medium' | 'large'; // 字体大小
  compactMode: boolean;       // 紧凑模式
}

/**
 * 用户设置状态
 */
interface SettingsState {
  // 分类设置
  simulation: SimulationSettings;
  viewport: ViewportSettings;
  data: DataSettings;
  ui: UISettings;

  // 操作方法
  updateSimulationSettings: (settings: Partial<SimulationSettings>) => void;
  updateViewportSettings: (settings: Partial<ViewportSettings>) => void;
  updateDataSettings: (settings: Partial<DataSettings>) => void;
  updateUISettings: (settings: Partial<UISettings>) => void;

  // 重置方法
  resetSimulationSettings: () => void;
  resetViewportSettings: () => void;
  resetDataSettings: () => void;
  resetUISettings: () => void;
  resetAllSettings: () => void;

  // 导入/导出
  exportSettings: () => string;
  importSettings: (json: string) => boolean;
}

// ============== 默认值 ==============

const DEFAULT_SIMULATION_SETTINGS: SimulationSettings = {
  timeStep: 0.01,
  playbackSpeed: 1.0,
  autoStart: false,
  showVectors: true,
  showTrails: true,
  trailLength: 1000,
};

const DEFAULT_VIEWPORT_SETTINGS: ViewportSettings = {
  showAxes: true,
  showGrid: true,
  gridSize: 20,
  gridDivisions: 20,
  cameraPosition: [10, 10, 10],
  cameraTarget: [0, 0, 0],
};

const DEFAULT_DATA_SETTINGS: DataSettings = {
  sampleRate: 60,
  maxDataPoints: 10000,
  autoExport: false,
  exportFormat: 'csv',
  exportInterval: 10,
};

const DEFAULT_UI_SETTINGS: UISettings = {
  sidebarCollapsed: false,
  panelOpacity: 0.9,
  fontSize: 'medium',
  compactMode: false,
};

// ============== Store 创建 ==============

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      // 初始状态
      simulation: DEFAULT_SIMULATION_SETTINGS,
      viewport: DEFAULT_VIEWPORT_SETTINGS,
      data: DEFAULT_DATA_SETTINGS,
      ui: DEFAULT_UI_SETTINGS,

      // 更新仿真设置
      updateSimulationSettings: (settings) =>
        set((state) => ({
          simulation: { ...state.simulation, ...settings },
        })),

      // 更新视口设置
      updateViewportSettings: (settings) =>
        set((state) => ({
          viewport: { ...state.viewport, ...settings },
        })),

      // 更新数据设置
      updateDataSettings: (settings) =>
        set((state) => ({
          data: { ...state.data, ...settings },
        })),

      // 更新 UI 设置
      updateUISettings: (settings) =>
        set((state) => ({
          ui: { ...state.ui, ...settings },
        })),

      // 重置仿真设置
      resetSimulationSettings: () =>
        set({ simulation: DEFAULT_SIMULATION_SETTINGS }),

      // 重置视口设置
      resetViewportSettings: () =>
        set({ viewport: DEFAULT_VIEWPORT_SETTINGS }),

      // 重置数据设置
      resetDataSettings: () =>
        set({ data: DEFAULT_DATA_SETTINGS }),

      // 重置 UI 设置
      resetUISettings: () =>
        set({ ui: DEFAULT_UI_SETTINGS }),

      // 重置所有设置
      resetAllSettings: () =>
        set({
          simulation: DEFAULT_SIMULATION_SETTINGS,
          viewport: DEFAULT_VIEWPORT_SETTINGS,
          data: DEFAULT_DATA_SETTINGS,
          ui: DEFAULT_UI_SETTINGS,
        }),

      // 导出设置为 JSON
      exportSettings: () => {
        const state = get();
        return JSON.stringify({
          simulation: state.simulation,
          viewport: state.viewport,
          data: state.data,
          ui: state.ui,
          version: '1.0.0',
          exportedAt: new Date().toISOString(),
        }, null, 2);
      },

      // 从 JSON 导入设置
      importSettings: (json) => {
        try {
          const imported = JSON.parse(json);
          set({
            simulation: { ...DEFAULT_SIMULATION_SETTINGS, ...(imported.simulation || {}) },
            viewport: { ...DEFAULT_VIEWPORT_SETTINGS, ...(imported.viewport || {}) },
            data: { ...DEFAULT_DATA_SETTINGS, ...(imported.data || {}) },
            ui: { ...DEFAULT_UI_SETTINGS, ...(imported.ui || {}) },
          });
          return true;
        } catch (error) {
          console.error('导入设置失败:', error);
          return false;
        }
      },
    }),
    {
      name: 'physis-settings-storage',
      version: 1,
      // 迁移函数（用于版本升级）
      migrate: (persistedState: any, version: number) => {
        if (version === 0) {
          // 从版本 0 迁移到版本 1
          return {
            ...persistedState,
            simulation: {
              ...DEFAULT_SIMULATION_SETTINGS,
              ...(persistedState.simulation || {}),
            },
            viewport: {
              ...DEFAULT_VIEWPORT_SETTINGS,
              ...(persistedState.viewport || {}),
            },
            data: {
              ...DEFAULT_DATA_SETTINGS,
              ...(persistedState.data || {}),
            },
            ui: {
              ...DEFAULT_UI_SETTINGS,
              ...(persistedState.ui || {}),
            },
          };
        }
        return persistedState;
      },
    }
  )
);

// ============== 快捷 Hooks ==============

/**
 * 仿真设置快捷 Hook
 */
export const useSimulationSettings = () => {
  const settings = useSettingsStore((state) => state.simulation);
  const updateSettings = useSettingsStore((state) => state.updateSimulationSettings);
  const resetSettings = useSettingsStore((state) => state.resetSimulationSettings);

  return { settings, updateSettings, resetSettings };
};

/**
 * 视口设置快捷 Hook
 */
export const useViewportSettings = () => {
  const settings = useSettingsStore((state) => state.viewport);
  const updateSettings = useSettingsStore((state) => state.updateViewportSettings);
  const resetSettings = useSettingsStore((state) => state.resetViewportSettings);

  return { settings, updateSettings, resetSettings };
};

/**
 * 数据设置快捷 Hook
 */
export const useDataSettings = () => {
  const settings = useSettingsStore((state) => state.data);
  const updateSettings = useSettingsStore((state) => state.updateDataSettings);
  const resetSettings = useSettingsStore((state) => state.resetDataSettings);

  return { settings, updateSettings, resetSettings };
};

/**
 * UI 设置快捷 Hook
 */
export const useUISettings = () => {
  const settings = useSettingsStore((state) => state.ui);
  const updateSettings = useSettingsStore((state) => state.updateUISettings);
  const resetSettings = useSettingsStore((state) => state.resetUISettings);

  return { settings, updateSettings, resetSettings };
};
