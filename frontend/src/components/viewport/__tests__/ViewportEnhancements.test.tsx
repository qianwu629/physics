/**
 * ViewportEnhancements 组件单元测试
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ViewportEnhancements } from '../ViewportEnhancements';

// Mock Three.js
vi.mock('three', () => ({
  Vector3: vi.fn(() => ({ x: 0, y: 0, z: 0 })),
  AxesHelper: vi.fn(() => ({ geometry: {}, material: {} })),
  GridHelper: vi.fn(() => ({ geometry: {}, material: {} })),
  AmbientLight: vi.fn(() => ({ type: 'AmbientLight' })),
  DirectionalLight: vi.fn(() => ({ type: 'DirectionalLight' })),
}));

describe('ViewportEnhancements', () => {
  it('应该渲染坐标轴', () => {
    render(
      <ViewportEnhancements
        showAxes={true}
        axisLength={5}
      />
    );

    expect(screen.getByTestId('axes')).toBeDefined();
  });

  it('应该显示彩色坐标轴', () => {
    const { container } = render(
      <ViewportEnhancements
        showAxes={true}
        coloredAxes={true}
      />
    );

    const xAxis = container.querySelector('[data-axis="x"]');
    const yAxis = container.querySelector('[data-axis="y"]');
    const zAxis = container.querySelector('[data-axis="z"]');

    expect(xAxis).toHaveStyle({ stroke: 'red' });
    expect(yAxis).toHaveStyle({ stroke: 'green' });
    expect(zAxis).toHaveStyle({ stroke: 'blue' });
  });

  it('应该渲染网格', () => {
    render(
      <ViewportEnhancements
        showGrid={true}
        gridSize={10}
        gridDivisions={10}
      />
    );

    expect(screen.getByTestId('grid')).toBeDefined();
  });

  it('应该支持不同网格类型', () => {
    const { rerender } = render(
      <ViewportEnhancements
        showGrid={true}
        gridType="lines"
      />
    );

    expect(screen.getByTestId('grid')).toHaveClass('grid-lines');

    rerender(
      <ViewportEnhancements
        showGrid={true}
        gridType="plane"
      />
    );

    expect(screen.getByTestId('grid')).toHaveClass('grid-plane');
  });

  it('应该支持自定义网格大小', () => {
    const { container } = render(
      <ViewportEnhancements
        showGrid={true}
        gridSize={20}
        gridDivisions={20}
      />
    );

    const grid = container.querySelector('[data-size="20"]');
    expect(grid).toBeDefined();
  });

  it('应该渲染环境光照', () => {
    render(
      <ViewportEnhancements
        showLights={true}
      />
    );

    expect(screen.getByTestId('ambient-light')).toBeDefined();
    expect(screen.getByTestId('directional-light')).toBeDefined();
  });

  it('应该支持自定义光照强度', () => {
    render(
      <ViewportEnhancements
        showLights={true}
        ambientIntensity={0.8}
        directionalIntensity={1.5}
      />
    );

    const ambientLight = screen.getByTestId('ambient-light');
    expect(ambientLight).toHaveAttribute('intensity', '0.8');

    const directionalLight = screen.getByTestId('directional-light');
    expect(directionalLight).toHaveAttribute('intensity', '1.5');
  });

  it('应该支持光照位置调整', () => {
    const { container } = render(
      <ViewportEnhancements
        showLights={true}
        lightPosition={[10, 10, 10]}
      />
    );

    const light = container.querySelector('[data-position="10,10,10"]');
    expect(light).toBeDefined();
  });

  it('应该显示设置面板', () => {
    render(
      <ViewportEnhancements
        showSettingsPanel={true}
      />
    );

    expect(screen.getByText('视口设置')).toBeDefined();
  });

  it('设置面板应该包含各种选项', () => {
    render(
      <ViewportEnhancements
        showSettingsPanel={true}
      />
    );

    expect(screen.getByText('显示坐标轴')).toBeDefined();
    expect(screen.getByText('显示网格')).toBeDefined();
    expect(screen.getByText('显示光照')).toBeDefined();
    expect(screen.getByText('网格大小')).toBeDefined();
    expect(screen.getByText('光照强度')).toBeDefined();
  });

  it('应该能够切换坐标轴显示', () => {
    const onToggle = vi.fn();

    render(
      <ViewportEnhancements
        showAxes={true}
        onToggleAxes={onToggle}
        showSettingsPanel={true}
      />
    );

    const toggle = screen.getByLabelText('显示坐标轴');
    fireEvent.click(toggle);

    expect(onToggle).toHaveBeenCalled();
  });

  it('应该能够切换网格显示', () => {
    const onToggle = vi.fn();

    render(
      <ViewportEnhancements
        showGrid={true}
        onToggleGrid={onToggle}
        showSettingsPanel={true}
      />
    );

    const toggle = screen.getByLabelText('显示网格');
    fireEvent.click(toggle);

    expect(onToggle).toHaveBeenCalled();
  });

  it('应该能够调整网格大小', () => {
    const onChange = vi.fn();

    render(
      <ViewportEnhancements
        gridSize={10}
        onGridSizeChange={onChange}
        showSettingsPanel={true}
      />
    );

    const input = screen.getByLabelText('网格大小');
    fireEvent.change(input, { target: { value: '20' } });

    expect(onChange).toHaveBeenCalledWith(20);
  });

  it('应该能够调整光照强度', () => {
    const onChange = vi.fn();

    render(
      <ViewportEnhancements
        ambientIntensity={0.5}
        onAmbientIntensityChange={onChange}
        showSettingsPanel={true}
      />
    );

    const slider = screen.getByLabelText('环境光强度');
    fireEvent.change(slider, { target: { value: '0.8' } });

    expect(onChange).toHaveBeenCalledWith(0.8);
  });

  it('应该支持自定义类名', () => {
    const { container } = render(
      <ViewportEnhancements
        className="custom-viewport"
      />
    );

    const viewport = container.querySelector('.custom-viewport');
    expect(viewport).toBeDefined();
  });

  it('应该支持可折叠设置面板', () => {
    render(
      <ViewportEnhancements
        showSettingsPanel={true}
        settingsPanelCollapsible
      />
    );

    const collapseButton = screen.getByLabelText('折叠设置面板');
    expect(collapseButton).toBeDefined();

    fireEvent.click(collapseButton);

    // 验证面板已折叠
    const panel = screen.getByTestId('settings-panel');
    expect(panel).toHaveClass('collapsed');
  });

  it('应该支持重置设置', () => {
    const onReset = vi.fn();

    render(
      <ViewportEnhancements
        showSettingsPanel={true}
        onResetSettings={onReset}
      />
    );

    const resetButton = screen.getByText('重置');
    fireEvent.click(resetButton);

    expect(onReset).toHaveBeenCalled();
  });

  it('应该支持保存设置', () => {
    const onSave = vi.fn();

    render(
      <ViewportEnhancements
        showSettingsPanel={true}
        onSaveSettings={onSave}
      />
    );

    const saveButton = screen.getByText('保存');
    fireEvent.click(saveButton);

    expect(onSave).toHaveBeenCalled();
  });

  it('应该支持预设配置', () => {
    render(
      <ViewportEnhancements
        showSettingsPanel={true}
        presets={['default', 'minimal', 'detailed']}
      />
    );

    expect(screen.getByText('预设配置')).toBeDefined();
    expect(screen.getByText('默认')).toBeDefined();
    expect(screen.getByText('最小')).toBeDefined();
    expect(screen.getByText('详细')).toBeDefined();
  });

  it('应该能够应用预设配置', () => {
    const onApplyPreset = vi.fn();

    render(
      <ViewportEnhancements
        showSettingsPanel={true}
        presets={['default', 'minimal']}
        onApplyPreset={onApplyPreset}
      />
    );

    const presetSelect = screen.getByLabelText('选择预设');
    fireEvent.change(presetSelect, { target: { value: 'minimal' } });

    expect(onApplyPreset).toHaveBeenCalledWith('minimal');
  });

  it('应该支持键盘快捷键', () => {
    const handleShortcut = vi.fn();

    render(
      <ViewportEnhancements
        showAxes={false}
        onToggleAxes={handleShortcut}
        shortcuts={{
          toggleAxes: 'Shift+A',
        }}
      />
    );

    // 模拟键盘快捷键
    fireEvent.keyDown(document, { key: 'A', shiftKey: true });

    expect(handleShortcut).toHaveBeenCalled();
  });

  it('应该显示快捷键帮助', () => {
    render(
      <ViewportEnhancements
        showSettingsPanel={true}
        showShortcutsHelp
      />
    );

    expect(screen.getByText('快捷键')).toBeDefined();
    expect(screen.getByText('Shift+A')).toBeDefined();
  });
});
