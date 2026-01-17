/**
 * useSettings Hook 单元测试
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSettings, useThemeSettings, useSimulationSettings, useViewportSettings, useDataSettings } from '../useSettings';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; },
  };
})();
global.localStorage = localStorageMock as any;

// Mock useLocalStorage
vi.mock('../useLocalStorage', () => ({
  useLocalStorage: (key: string, initial: any) => {
    const stored = localStorageMock.getItem(key);
    const [value, setValue] = (() => {
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          return initial;
        }
      }
      return initial;
    });

    const setStoredValue = (newValue: any) => {
      setValue(newValue);
      if (newValue === undefined) {
        localStorageMock.removeItem(key);
      } else {
        localStorageMock.setItem(key, JSON.stringify(newValue));
      }
    };

    const removeStoredValue = () => {
      localStorageMock.removeItem(key);
      setValue(initial);
    };

    return [value, setStoredValue, removeStoredValue] as const;
  },
})());

describe('useSettings', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorageMock.clear();
  });

  it('应该初始化默认设置', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.settings).toBeDefined();
    expect(result.current.settings.theme.mode).toBe('auto');
    expect(result.current.settings.theme.primaryColor).toBe('#6366f1');
  });

  it('应该能够更新设置', () => {
    const { result } = renderHook(() => useSettings());

    act(() => {
      result.current.updateSettings({
        theme: {
          mode: 'dark',
          primaryColor: '#10b981',
          fontSize: 'medium',
          animations: true,
        },
      });
    });

    expect(result.current.settings.theme.mode).toBe('dark');
    expect(result.current.settings.theme.primaryColor).toBe('#10b981');
  });

  it('应该能够导出设置', () => {
    const { result } = renderHook(() => useSettings());

    act(() => {
      result.current.updateSettings({
        theme: { ...result.current.settings.theme, mode: 'dark' },
      });
    });

    const exported = result.current.exportSettings();
    expect(exported).toBeDefined();
    const parsed = JSON.parse(exported);
    expect(parsed.theme.mode).toBe('dark');
  });

  it('应该能够导入设置', () => {
    const { result } = renderHook(() => useSettings());

    const importedSettings = {
      theme: {
        mode: 'dark' as const,
        primaryColor: '#ef4444',
        fontSize: 'large' as const,
        animations: true,
      },
    };

    act(() => {
      result.current.importSettings(JSON.stringify(importedSettings));
    });

    expect(result.current.settings.theme).toEqual(importedSettings.theme);
  });

  it('应该拒绝无效的 JSON', () => {
    const { result } = renderHook(() => useSettings());

    act(() => {
      const success = result.current.importSettings('invalid json');
      expect(success).toBe(false);
    });
  });

  it('应该能够重置所有设置', () => {
    const { result } = renderHook(() => useSettings());

    act(() => {
      result.current.updateSettings({
        theme: { ...result.current.settings.theme, mode: 'dark' },
      });
      result.current.resetSettings();
    });

    expect(result.current.settings.theme.mode).toBe('auto');
  });

  it('应该能够重置分类设置', () => {
    const { result } = renderHook(() => useSettings());

    act(() => {
      result.current.updateSettings({
        theme: { ...result.current.settings.theme, mode: 'dark' },
      });
      result.current.resetCategory('theme');
    });

    expect(result.current.settings.theme.mode).toBe('auto');
  });

  it('应该能够持久化设置到 localStorage', () => {
    const { result: hook1 } = renderHook(() => useSettings());

    act(() => {
      hook1.current.updateSettings({
        theme: { ...hook1.current.settings.theme, mode: 'dark' },
      });
    });

    const stored = localStorageMock.getItem('physis3_user_settings');
    expect(stored).toBeDefined();

    const parsed = JSON.parse(stored!);
    expect(parsed.theme.mode).toBe('dark');
  });
});

describe('useThemeSettings', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  it('应该提供主题设置的快捷访问', () => {
    const { result } = renderHook(() => useThemeSettings());

    expect(result.current.theme.mode).toBe('auto');
    expect(result.current.theme.primaryColor).toBe('#6366f1');
    expect(result.current.theme.fontSize).toBe('medium');
    expect(result.current.theme.animations).toBe(true);
  });

  it('应该能够更新主题设置', () => {
    const { result } = renderHook(() => useThemeSettings());

    act(() => {
      result.current.updateTheme({
        mode: 'dark',
        primaryColor: '#10b981',
      });
    });

    expect(result.current.theme.mode).toBe('dark');
    expect(result.current.theme.primaryColor).toBe('#10b981');
  });

  it('应该能够重置主题设置', () => {
    const { result } = renderHook(() => useThemeSettings());

    act(() => {
      result.current.updateTheme({ mode: 'dark' });
      result.current.resetTheme();
    });

    expect(result.current.theme.mode).toBe('auto');
  });
});

describe('useSimulationSettings', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  it('应该提供仿真设置的快捷访问', () => {
    const { result } = renderHook(() => useSimulationSettings());

    expect(result.current.simulation.defaultTimeStep).toBe(0.01);
    expect(result.current.simulation.defaultPlaybackSpeed).toBe(1.0);
    expect(result.current.simulation.autoStart).toBe(false);
  });

  it('应该能够更新仿真设置', () => {
    const { result } = renderHook(() => useSimulationSettings());

    act(() => {
      result.current.updateSimulation({
        defaultTimeStep: 0.02,
        defaultPlaybackSpeed: 2.0,
      });
    });

    expect(result.current.simulation.defaultTimeStep).toBe(0.02);
    expect(result.current.simulation.defaultPlaybackSpeed).toBe(2.0);
  });

  it('应该能够重置仿真设置', () => {
    const { result } = renderHook(() => useSimulationSettings());

    act(() => {
      result.current.updateSimulation({ defaultTimeStep: 0.02 });
      result.current.resetSimulation();
    });

    expect(result.current.simulation.defaultTimeStep).toBe(0.01);
  });
});

describe('useViewportSettings', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  it('应该提供视口设置的快捷访问', () => {
    const { result } = renderHook(() => useViewportSettings());

    expect(result.current.viewport.showAxes).toBe(true);
    expect(result.current.viewport.showGrid).toBe(true);
    expect(result.current.viewport.gridSize).toBe(20);
  });

  it('应该能够更新视口设置', () => {
    const { result } = renderHook(() => useViewportSettings());

    act(() => {
      result.current.updateViewport({
        showAxes: false,
        gridSize: 30,
      });
    });

    expect(result.current.viewport.showAxes).toBe(false);
    expect(result.current.viewport.gridSize).toBe(30);
  });

  it('应该能够重置视口设置', () => {
    const { result } = renderHook(() => useViewportSettings());

    act(() => {
      result.current.updateViewport({ showAxes: false });
      result.current.resetViewport();
    });

    expect(result.current.viewport.showAxes).toBe(true);
  });
});

describe('useDataSettings', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  it('应该提供数据设置的快捷访问', () => {
    const { result } = renderHook(() => useDataSettings());

    expect(result.current.data.sampleRate).toBe(60);
    expect(result.current.data.maxDataPoints).toBe(1000);
    expect(result.current.data.autoExport).toBe(false);
  });

  it('应该能够更新数据设置', () => {
    const { result } = renderHook(() => useDataSettings());

    act(() => {
      result.current.updateData({
        sampleRate: 120,
        maxDataPoints: 500,
      });
    });

    expect(result.current.data.sampleRate).toBe(120);
    expect(result.current.data.maxDataPoints).toBe(500);
  });

  it('应该能够重置数据设置', () => {
    const { result } = renderHook(() => useDataSettings());

    act(() => {
      result.current.updateData({ sampleRate: 120 });
      result.current.resetData();
    });

    expect(result.current.data.sampleRate).toBe(60);
  });
});
