/**
 * useSettings Hook 使用示例
 *
 * 展示如何使用用户设置管理功能
 */

import React from 'react';
import {
  useSettings,
  useThemeSettings,
  useSimulationSettings,
  useViewportSettings,
  useDataSettings,
  clearUserSettings,
  getDefaultSettings,
} from '@/hooks/useSettings';
import { Switch, SliderGroup } from '@/components/ui';
import { FloatPanel } from '@/components/ui/panel';

// ============================================================================
// 示例 1: 基础设置面板
// ============================================================================

export function Example1_BasicSettings() {
  const { settings, updateSettings, resetSettings, exportSettings, importSettings } = useSettings();

  const handleExport = () => {
    const json = exportSettings();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `physis3-settings-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const json = event.target?.result as string;
          if (importSettings(json)) {
            alert('设置导入成功！');
          } else {
            alert('设置导入失败，请检查文件格式。');
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-2xl font-bold">设置</h2>

      {/* 主题设置 */}
      <section>
        <h3 className="text-lg font-semibold mb-4">主题</h3>
        <div className="space-y-4">
          <Switch
            label="动画效果"
            checked={settings.theme.animations}
            onChange={(checked) => updateSettings({
              theme: { ...settings.theme, animations: checked }
            })}
          />
          <Switch
            label="深色模式"
            checked={settings.theme.mode === 'dark'}
            onChange={(checked) => updateSettings({
              theme: { ...settings.theme, mode: checked ? 'dark' : 'light' }
            })}
          />
        </div>
      </section>

      {/* 仿真设置 */}
      <section>
        <h3 className="text-lg font-semibold mb-4">仿真</h3>
        <div className="space-y-4">
          <Switch
            label="显示性能监控"
            checked={settings.simulation.showPerformanceMonitor}
            onChange={(checked) => updateSettings({
              simulation: { ...settings.simulation, showPerformanceMonitor: checked }
            })}
          />
          <Switch
            label="显示轨迹"
            checked={settings.simulation.showTrails}
            onChange={(checked) => updateSettings({
              simulation: { ...settings.simulation, showTrails: checked }
            })}
          />
          <SliderGroup
            sliders={[
              {
                key: 'timeStep',
                label: '时间步长',
                value: settings.simulation.defaultTimeStep,
                min: 0.001,
                max: 0.1,
                step: 0.001,
                unit: 's',
              },
              {
                key: 'playbackSpeed',
                label: '播放速度',
                value: settings.simulation.defaultPlaybackSpeed,
                min: 0.1,
                max: 3.0,
                step: 0.1,
                unit: 'x',
              },
            ]}
            onChange={(key, value) => {
              if (key === 'timeStep') {
                updateSettings({
                  simulation: { ...settings.simulation, defaultTimeStep: value }
                });
              } else if (key === 'playbackSpeed') {
                updateSettings({
                  simulation: { ...settings.simulation, defaultPlaybackSpeed: value }
                });
              }
            }}
          />
        </div>
      </section>

      {/* 操作按钮 */}
      <section className="flex gap-4">
        <button
          onClick={resetSettings}
          className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          重置所有设置
        </button>
        <button
          onClick={handleExport}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          导出设置
        </button>
        <button
          onClick={handleImport}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          导入设置
        </button>
      </section>
    </div>
  );
}

// ============================================================================
// 示例 2: 分类设置快捷方式
// ============================================================================

export function Example2_CategorySettings() {
  // 使用主题设置快捷 Hook
  const { theme, updateTheme, resetTheme } = useThemeSettings();

  // 使用仿真设置快捷 Hook
  const { simulation, updateSimulation, resetSimulation } = useSimulationSettings();

  // 使用视口设置快捷 Hook
  const { viewport, updateViewport, resetViewport } = useViewportSettings();

  // 使用数据设置快捷 Hook
  const { data, updateData, resetData } = useDataSettings();

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-2xl font-bold">设置（分类快捷方式）</h2>

      {/* 主题设置 */}
      <section>
        <h3 className="text-lg font-semibold mb-4">主题</h3>
        <Switch
          label="动画效果"
          checked={theme.animations}
          onChange={(checked) => updateTheme({ animations: checked })}
        />
        <button onClick={resetTheme} className="ml-4 text-sm text-blue-500">
          重置主题设置
        </button>
      </section>

      {/* 仿真设置 */}
      <section>
        <h3 className="text-lg font-semibold mb-4">仿真</h3>
        <Switch
          label="显示性能监控"
          checked={simulation.showPerformanceMonitor}
          onChange={(checked) => updateSimulation({ showPerformanceMonitor: checked })}
        />
        <Switch
          label="显示轨迹"
          checked={simulation.showTrails}
          onChange={(checked) => updateSimulation({ showTrails: checked })}
        />
        <button onClick={resetSimulation} className="ml-4 text-sm text-blue-500">
          重置仿真设置
        </button>
      </section>

      {/* 视口设置 */}
      <section>
        <h3 className="text-lg font-semibold mb-4">视口</h3>
        <Switch
          label="显示坐标轴"
          checked={viewport.showAxes}
          onChange={(checked) => updateViewport({ showAxes: checked })}
        />
        <Switch
          label="显示网格"
          checked={viewport.showGrid}
          onChange={(checked) => updateViewport({ showGrid: checked })}
        />
        <button onClick={resetViewport} className="ml-4 text-sm text-blue-500">
          重置视口设置
        </button>
      </section>

      {/* 数据设置 */}
      <section>
        <h3 className="text-lg font-semibold mb-4">数据</h3>
        <Switch
          label="自动导出"
          checked={data.autoExport}
          onChange={(checked) => updateData({ autoExport: checked })}
        />
        <Switch
          label="压缩导出文件"
          checked={data.compressExport}
          onChange={(checked) => updateData({ compressExport: checked })}
        />
        <button onClick={resetData} className="ml-4 text-sm text-blue-500">
          重置数据设置
        </button>
      </section>
    </div>
  );
}

// ============================================================================
// 示例 3: 浮动设置面板
// ============================================================================

export function Example3_FloatSettingsPanel() {
  const { settings, updateSettings } = useSettings();

  return (
    <>
      {/* 主内容 */}
      <div className="w-full h-screen bg-gray-900">
        <h1 className="text-white text-2xl p-6">Physis 3 物理仿真器</h1>
      </div>

      {/* 浮动设置面板 */}
      <FloatPanel title="设置" width={320} defaultPosition={[20, 20]}>
        <div className="space-y-4">
          {/* 主题设置 */}
          <div>
            <h3 className="text-sm font-medium text-white mb-2">主题</h3>
            <Switch
              label="动画效果"
              checked={settings.theme.animations}
              onChange={(checked) => updateSettings({
                theme: { ...settings.theme, animations: checked }
              })}
            />
          </div>

          {/* 仿真设置 */}
          <div>
            <h3 className="text-sm font-medium text-white mb-2">仿真</h3>
            <Switch
              label="性能监控"
              checked={settings.simulation.showPerformanceMonitor}
              onChange={(checked) => updateSettings({
                simulation: { ...settings.simulation, showPerformanceMonitor: checked }
              })}
            />
            <Switch
              label="显示轨迹"
              checked={settings.simulation.showTrails}
              onChange={(checked) => updateSettings({
                simulation: { ...settings.simulation, showTrails: checked }
              })}
            />
          </div>

          {/* 视口设置 */}
          <div>
            <h3 className="text-sm font-medium text-white mb-2">视口</h3>
            <Switch
              label="坐标轴"
              checked={viewport.showAxes}
              onChange={(checked) => updateSettings({
                viewport: { ...settings.viewport, showAxes: checked }
              })}
            />
            <Switch
              label="网格"
              checked={viewport.showGrid}
              onChange={(checked) => updateSettings({
                viewport: { ...settings.viewport, showGrid: checked }
              })}
            />
          </div>
        </div>
      </FloatPanel>
    </>
  );
}

// ============================================================================
// 示例 4: 设置同步到组件
// ============================================================================

export function Example4_SettingsSync() {
  const { settings } = useSettings();

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">设置同步示例</h2>

      {/* 仿真设置同步 */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-2">仿真控制</h3>
        <p className="text-sm text-gray-600">
          时间步长: {settings.simulation.defaultTimeStep}s
        </p>
        <p className="text-sm text-gray-600">
          播放速度: {settings.simulation.defaultPlaybackSpeed}x
        </p>
        <p className="text-sm text-gray-600">
          显示轨迹: {settings.simulation.showTrails ? '是' : '否'}
        </p>
        <p className="text-sm text-gray-600">
          轨迹长度: {settings.simulation.trailLength} 点
        </p>
      </div>

      {/* 视口设置同步 */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-2">视口配置</h3>
        <p className="text-sm text-gray-600">
          网格大小: {settings.viewport.gridSize}m
        </p>
        <p className="text-sm text-gray-600">
          网格分段: {settings.viewport.gridDivisions}
        </p>
        <p className="text-sm text-gray-600">
          相机位置: [{settings.viewport.cameraPosition.join(', ')}]
        </p>
      </div>

      {/* 数据设置同步 */}
      <div>
        <h3 className="text-lg font-semibold mb-2">数据配置</h3>
        <p className="text-sm text-gray-600">
          采样率: {settings.data.sampleRate} Hz
        </p>
        <p className="text-sm text-gray-600">
          最大数据点: {settings.data.maxDataPoints}
        </p>
        <p className="text-sm text-gray-600">
          导出格式: {settings.data.exportFormat.toUpperCase()}
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// 示例 5: 工具函数使用
// ============================================================================

export function Example5_UtilityFunctions() {
  const handleClearSettings = () => {
    if (confirm('确定要清除所有设置吗？此操作不可撤销。')) {
      clearUserSettings();
      alert('设置已清除！');
    }
  };

  const handleShowDefaults = () => {
    const defaults = getDefaultSettings();
    console.log('默认设置:', defaults);
    alert('默认设置已输出到控制台');
  };

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-2xl font-bold">工具函数示例</h2>

      <button
        onClick={handleClearSettings}
        className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
      >
        清除所有设置
      </button>

      <button
        onClick={handleShowDefaults}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        显示默认设置（控制台）
      </button>
    </div>
  );
}

// ============================================================================
// 示例 6: 完整的设置页面
// ============================================================================

export function Example6_CompleteSettingsPage() {
  const { settings, updateSettings, resetCategory } = useSettings();

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">设置</h1>

        {/* 主题设置 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">主题</h2>
            <button
              onClick={() => resetCategory('theme')}
              className="text-sm text-blue-500 hover:underline"
            >
              重置
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">主题模式</label>
              <select
                value={settings.theme.mode}
                onChange={(e) => updateSettings({
                  theme: { ...settings.theme, mode: e.target.value as 'light' | 'dark' | 'auto' }
                })}
                className="w-full border rounded px-3 py-2"
              >
                <option value="light">浅色</option>
                <option value="dark">深色</option>
                <option value="auto">自动</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">字体大小</label>
              <select
                value={settings.theme.fontSize}
                onChange={(e) => updateSettings({
                  theme: { ...settings.theme, fontSize: e.target.value as 'small' | 'medium' | 'large' }
                })}
                className="w-full border rounded px-3 py-2"
              >
                <option value="small">小</option>
                <option value="medium">中</option>
                <option value="large">大</option>
              </select>
            </div>

            <Switch
              label="启用动画效果"
              checked={settings.theme.animations}
              onChange={(checked) => updateSettings({
                theme: { ...settings.theme, animations: checked }
              })}
            />
          </div>
        </div>

        {/* 仿真设置 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">仿真</h2>
            <button
              onClick={() => resetCategory('simulation')}
              className="text-sm text-blue-500 hover:underline"
            >
              重置
            </button>
          </div>

          <div className="space-y-4">
            <Switch
              label="自动开始仿真"
              checked={settings.simulation.autoStart}
              onChange={(checked) => updateSettings({
                simulation: { ...settings.simulation, autoStart: checked }
              })}
            />

            <Switch
              label="显示性能监控"
              checked={settings.simulation.showPerformanceMonitor}
              onChange={(checked) => updateSettings({
                simulation: { ...settings.simulation, showPerformanceMonitor: checked }
              })}
            />

            <Switch
              label="显示向量"
              checked={settings.simulation.showVectors}
              onChange={(checked) => updateSettings({
                simulation: { ...settings.simulation, showVectors: checked }
              })}
            />

            <Switch
              label="显示轨迹"
              checked={settings.simulation.showTrails}
              onChange={(checked) => updateSettings({
                simulation: { ...settings.simulation, showTrails: checked }
              })}
            />

            <SliderGroup
              sliders={[
                {
                  key: 'trailLength',
                  label: '轨迹长度',
                  value: settings.simulation.trailLength,
                  min: 10,
                  max: 500,
                  step: 10,
                },
              ]}
              onChange={(key, value) => {
                if (key === 'trailLength') {
                  updateSettings({
                    simulation: { ...settings.simulation, trailLength: value }
                  });
                }
              }}
            />
          </div>
        </div>

        {/* 视口设置 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">视口</h2>
            <button
              onClick={() => resetCategory('viewport')}
              className="text-sm text-blue-500 hover:underline"
            >
              重置
            </button>
          </div>

          <div className="space-y-4">
            <Switch
              label="显示坐标轴"
              checked={settings.viewport.showAxes}
              onChange={(checked) => updateSettings({
                viewport: { ...settings.viewport, showAxes: checked }
              })}
            />

            <Switch
              label="显示网格"
              checked={settings.viewport.showGrid}
              onChange={(checked) => updateSettings({
                viewport: { ...settings.viewport, showGrid: checked }
              })}
            />

            <Switch
              label="环境光照"
              checked={settings.viewport.showEnvironment}
              onChange={(checked) => updateSettings({
                viewport: { ...settings.viewport, showEnvironment: checked }
              })}
            />
          </div>
        </div>

        {/* 数据设置 */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">数据</h2>
            <button
              onClick={() => resetCategory('data')}
              className="text-sm text-blue-500 hover:underline"
            >
              重置
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">导出格式</label>
              <select
                value={settings.data.exportFormat}
                onChange={(e) => updateSettings({
                  data: { ...settings.data, exportFormat: e.target.value as 'csv' | 'json' | 'pdf' }
                })}
                className="w-full border rounded px-3 py-2"
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
                <option value="pdf">PDF</option>
              </select>
            </div>

            <Switch
              label="自动导出数据"
              checked={settings.data.autoExport}
              onChange={(checked) => updateSettings({
                data: { ...settings.data, autoExport: checked }
              })}
            />

            <Switch
              label="压缩导出文件"
              checked={settings.data.compressExport}
              onChange={(checked) => updateSettings({
                data: { ...settings.data, compressExport: checked }
              })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
