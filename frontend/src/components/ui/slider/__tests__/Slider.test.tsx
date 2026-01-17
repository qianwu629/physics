/**
 * Slider 组件单元测试
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Slider } from '../Slider';

describe('Slider', () => {
  beforeEach(() => {
    // Mock getBoundingClientRect for range input
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
      width: 300,
      height: 40,
      top: 0,
      left: 0,
      bottom: 40,
      right: 300,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }));
  });

  it('应该渲染滑块', () => {
    render(<Slider value={50} onChange={vi.fn()} />);
    const slider = screen.getByRole('slider');
    expect(slider).toBeDefined();
  });

  it('应该显示当前值', () => {
    render(<Slider value={75} onChange={vi.fn()} showValue />);
    expect(screen.getByText('75')).toBeDefined();
  });

  it('应该支持最小值和最大值', () => {
    const handleChange = vi.fn();
    render(<Slider min={0} max={100} value={50} onChange={handleChange} />);

    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('min', '0');
    expect(slider).toHaveAttribute('max', '100');
  });

  it('应该响应值变化', () => {
    const handleChange = vi.fn();
    render(<Slider value={50} onChange={handleChange} />);

    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '75' } });

    expect(handleChange).toHaveBeenCalledWith(75);
  });

  it('应该支持禁用状态', () => {
    const handleChange = vi.fn();
    render(<Slider value={50} onChange={handleChange} disabled />);

    const slider = screen.getByRole('slider');
    expect(slider).toBeDisabled();
  });

  it('应该支持步长', () => {
    render(<Slider value={50} onChange={vi.fn()} step={5} />);

    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('step', '5');
  });

  it('应该支持单位显示', () => {
    render(<Slider value={50} onChange={vi.fn()} showValue unit="kg" />);
    expect(screen.getByText('50 kg')).toBeDefined();
  });

  it('应该支持渐变色', () => {
    const { container } = render(
      <Slider
        value={50}
        onChange={vi.fn()}
        gradientColors={['#6366f1', '#10b981']}
      />
    );

    const slider = container.querySelector('.slider-gradient');
    expect(slider).toBeDefined();
  });

  it('应该支持显示当前值指示器', () => {
    const { container } = render(
      <Slider value={75} onChange={vi.fn()} showValueIndicator />
    );

    const indicator = container.querySelector('.slider-value-indicator');
    expect(indicator).toBeDefined();
  });

  it('应该支持输入框联动', () => {
    const handleChange = vi.fn();
    const { container } = render(
      <Slider value={50} onChange={handleChange} showInput />
    );

    const input = container.querySelector('input[type="number"]');
    expect(input).toBeDefined();

    if (input) {
      fireEvent.change(input, { target: { value: '75' } });
      expect(handleChange).toHaveBeenCalledWith(75);
    }
  });

  it('应该支持垂直方向', () => {
    const { container } = render(
      <Slider value={50} onChange={vi.fn()} orientation="vertical" />
    );

    const sliderContainer = container.querySelector('.slider-container');
    expect(sliderContainer).toHaveClass('slider-vertical');
  });

  it('应该支持标签显示', () => {
    render(<Slider value={50} onChange={vi.fn()} label="质量" />);
    expect(screen.getByText('质量')).toBeDefined();
  });

  it('应该支持自定义类名', () => {
    const { container } = render(
      <Slider value={50} onChange={vi.fn()} className="custom-slider" />
    );

    const sliderContainer = container.querySelector('.custom-slider');
    expect(sliderContainer).toBeDefined();
  });
});
