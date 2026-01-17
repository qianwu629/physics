/**
 * useSettings - 用户设置管理 Hook
 *
 * 提供完整的用户偏好设置管理功能:
 * - 设置分类（主题、仿真、视口、数据等）
 * - localStorage 持久化
 * - 自动保存
 * - 默认值支持
 * - 设置导入/导出
 * - 设置重置
 */

import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 主题设置
 */
export interface ThemeSettings {
  /** 主题模式 */
  mode: 'light' | 'dark' | 'auto';
  /** 主题颜色 */
  primaryColor: string;
  /** 字体大小 */
  fontSize: 'small' | 'medium' | 'large';
  /** 动画效果 */
  animations: boolean;
}

/**
 * 仿真设置
 */
export interface SimulationSettings {
  /** 默认时间步长 */
  defaultTimeStep: number;
  /** 默认播放速度 */
  defaultPlaybackSpeed: number;
  /** 自动开始仿真 */
  autoStart: boolean;
  /** 显示性能监控 */
  showPerformanceMonitor: boolean;
  /** 显示向量 */
  showVectors: boolean;
  /** 向量类型 */
  vectorTypes: ('force' | 'velocity' | 'acceleration')[];
  /** 显示轨迹 */
  showTrails: boolean;
  /** 轨迹长度 */
  trailLength: number;
}

/**
 * 视口设置
 */
export interface ViewportSettings {
  /** 显示坐标轴 */
  showAxes: boolean;
  /** 显示网格 */
  showGrid: boolean;
  /** 环境光照 */
  showEnvironment: boolean;
  /** 网格大小 */
  gridSize: number;
  /** 网格分段 */
  gridDivisions: number;
  /** 坐标轴长度 */
  axesSize: number;
  /** 相机位置 */
  cameraPosition: [number, number, number];
  /** 相机目标 */
  cameraTarget: [number, number, number];
}

/**
 * 数据设置
 */
export interface DataSettings {
  /** 数据采样率 */
  sampleRate: number;
  /** 最大数据点数 */
  maxDataPoints: number;
  /** 自动导出数据 */
  autoExport: boolean;
  /** 导出格式 */
  exportFormat: 'csv' | 'json' | 'pdf';
  /** 压缩导出文件 */
  compressExport: boolean;
}

/**
 * 用户设置
 */
export interface UserSettings {
  /** 主题设置 */
  theme: ThemeSettings;
  /** 仿真设置 */
  simulation: SimulationSettings;
  /** 视口设置 */
  viewport: ViewportSettings;
  /** 数据设置 */
  data: DataSettings;
}

// ============================================================================
// 默认值
// ============================================================================

/**
 * 默认主题设置
 */
const DEFAULT_THEME: ThemeSettings = {
  mode: 'auto',
  primaryColor: '#6366f1',
  fontSize: 'medium',
  animations: true,
};

/**
 * 默认仿真设置
 */
const DEFAULT_SIMULATION: SimulationSettings = {
  defaultTimeStep: 0.01,
  defaultPlaybackSpeed: 1.0,
  autoStart: false,
  showPerformanceMonitor: false,
  showVectors: false,
  vectorTypes: ['force', 'velocity', 'acceleration'],
  showTrails: true,
  trailLength: 100,
};

/**
 * 默认视口设置
 */
const DEFAULT_VIEWPORT: ViewportSettings = {
  showAxes: true,
  showGrid: true,
  showEnvironment: true,
  gridSize: 20,
  gridDivisions: 20,
  axesSize: 5,
  cameraPosition: [5, 5, 5],
  cameraTarget: [0, 0, 0],
};

/**
 * 默认数据设置
 */
const DEFAULT_DATA: DataSettings = {
  sampleRate: 60,
  maxDataPoints: 1000,
  autoExport: false,
  exportFormat: 'csv',
  compressExport: false,
};

/**
 * 默认用户设置
 */
const DEFAULT_SETTINGS: UserSettings = {
  theme: DEFAULT_THEME,
  simulation: DEFAULT_SIMULATION,
  viewport: DEFAULT_VIEWPORT,
  data: DEFAULT_DATA,
};

// ============================================================================
// Settings Hook
// ============================================================================

const SETTINGS_KEY = 'physis3_user_settings';

/**
 * useSettings Hook 返回值
 */
export interface UseSettingsReturn {
  /** 当前设置 */
  settings: UserSettings;
  /** 更新设置 */
  updateSettings: (updates: Partial<UserSettings>) => void;
  /** 重置设置 */
  resetSettings: () => void;
  /** 导出设置 */
  exportSettings: () => string;
  /** 导入设置 */
  importSettings: (json: string) => boolean;
  /** 重置分类设置 */
  resetCategory: <K extends keyof UserSettings>(category: K) => void;
}

/**
 * useSettings - 用户设置管理 Hook
 *
 * @example
 * ```tsx
 * function SettingsPanel() {
 *   const { settings, updateSettings, resetSettings } = useSettings();
 *
 *   return (
 *     <div>
 *       <Switch
 *         checked={settings.theme.animations}
 *         onChange={(checked) => updateSettings({ theme: { ...settings.theme, animations: checked } })}
 *       >
 *         动画效果
 *       </Switch>
 *       <button onClick={resetSettings}>重置设置</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useSettings(): UseSettingsReturn {
  // 使用 localStorage 存储设置
  const [settings, setSettings, removeSettings] = useLocalStorage<UserSettings>(
    SETTINGS_KEY,
    DEFAULT_SETTINGS
  );

  /**
   * 更新设置（深度合并）
   */
  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((prev) => {
      const merged = { ...prev };

      // 深度合并每个分类
      for (const key in updates) {
        const category = key as keyof UserSettings;
        const update = updates[category];

        if (update && typeof update === 'object') {
          merged[category] = { ...prev[category], ...update } as UserSettings[typeof category];
        }
      }

      return merged;
    });
  }, [setSettings]);

  /**
   * 重置所有设置
   */
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, [setSettings]);

  /**
   * 重置单个分类的设置
   */
  const resetCategory = useCallback(<K extends keyof UserSettings>(category: K) => {
    setSettings((prev) => ({
      ...prev,
      [category]: DEFAULT_SETTINGS[category],
    }));
  }, [setSettings]);

  /**
   * 导出设置为 JSON 字符串
   */
  const exportSettings = useCallback((): string => {
    try {
      return JSON.stringify(settings, null, 2);
    } catch (error) {
      console.error('导出设置失败:', error);
      return '{}';
    }
  }, [settings]);

  /**
   * 从 JSON 字符串导入设置
   */
  const importSettings = useCallback((json: string): boolean => {
    try {
      const imported = JSON.parse(json) as Partial<UserSettings>;

      // 验证导入的设置
      if (typeof imported !== 'object' || imported === null) {
        throw new Error('无效的设置格式');
      }

      // 合并导入的设置与当前设置
      updateSettings(imported);
      return true;
    } catch (error) {
      console.error('导入设置失败:', error);
      return false;
    }
  }, [updateSettings]);

  return {
    settings,
    updateSettings,
    resetSettings,
    exportSettings,
    importSettings,
    resetCategory,
  };
}

// ============================================================================
// 便捷 Hooks
// ============================================================================

/**
 * useThemeSettings - 主题设置快捷 Hook
 */
export function useThemeSettings() {
  const { settings, updateSettings, resetCategory } = useSettings();

  const theme = useMemo(() => settings.theme, [settings.theme]);

  const updateTheme = useCallback((updates: Partial<ThemeSettings>) => {
    updateSettings({ theme: { ...settings.theme, ...updates } });
  }, [settings.theme, updateSettings]);

  const resetTheme = useCallback(() => {
    resetCategory('theme');
  }, [resetCategory]);

  return { theme, updateTheme, resetTheme };
}

/**
 * useSimulationSettings - 仿真设置快捷 Hook
 */
export function useSimulationSettings() {
  const { settings, updateSettings, resetCategory } = useSettings();

  const simulation = useMemo(() => settings.simulation, [settings.simulation]);

  const updateSimulation = useCallback((updates: Partial<SimulationSettings>) => {
    updateSettings({ simulation: { ...settings.simulation, ...updates } });
  }, [settings.simulation, updateSettings]);

  const resetSimulation = useCallback(() => {
    resetCategory('simulation');
  }, [resetCategory]);

  return { simulation, updateSimulation, resetSimulation };
}

/**
 * useViewportSettings - 视口设置快捷 Hook
 */
export function useViewportSettings() {
  const { settings, updateSettings, resetCategory } = useSettings();

  const viewport = useMemo(() => settings.viewport, [settings.viewport]);

  const updateViewport = useCallback((updates: Partial<ViewportSettings>) => {
    updateSettings({ viewport: { ...settings.viewport, ...updates } });
  }, [settings.viewport, updateSettings]);

  const resetViewport = useCallback(() => {
    resetCategory('viewport');
  }, [resetCategory]);

  return { viewport, updateViewport, resetViewport };
}

/**
 * useDataSettings - 数据设置快捷 Hook
 */
export function useDataSettings() {
  const { settings, updateSettings, resetCategory } = useSettings();

  const data = useMemo(() => settings.data, [settings.data]);

  const updateData = useCallback((updates: Partial<DataSettings>) => {
    updateSettings({ data: { ...settings.data, ...updates } });
  }, [settings.data, updateSettings]);

  const resetData = useCallback(() => {
    resetCategory('data');
  }, [resetCategory]);

  return { data, updateData, resetData };
}

// ============================================================================
// 工具函数
// ============================================================================

/**
 * 清除所有用户设置
 */
export function clearUserSettings(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(SETTINGS_KEY);
  }
}

/**
 * 获取默认设置
 */
export function getDefaultSettings(): UserSettings {
  return { ...DEFAULT_SETTINGS };
}

/**
 * 验证设置对象
 */
export function validateSettings(settings: unknown): settings is UserSettings {
  if (typeof settings !== 'object' || settings === null) {
    return false;
  }

  const s = settings as Partial<UserSettings>;

  return (
    typeof s.theme === 'object' && s.theme !== null &&
    typeof s.simulation === 'object' && s.simulation !== null &&
    typeof s.viewport === 'object' && s.viewport !== null &&
    typeof s.data === 'object' && s.data !== null
  );
}
