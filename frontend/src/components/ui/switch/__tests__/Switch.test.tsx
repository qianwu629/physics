/**
 * Switch 组件单元测试
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Switch } from '../Switch';

describe('Switch', () => {
  it('应该渲染开关', () => {
    render(<Switch checked={false} onChange={vi.fn()} />);
    const switchElement = screen.getByRole('switch');
    expect(switchElement).toBeDefined();
  });

  it('应该支持不同主题颜色', () => {
    const { rerender } = render(<Switch checked={false} onChange={vi.fn()} theme="primary" />);
    expect(screen.getByRole('switch')).toHaveClass('switch-primary');

    rerender(<Switch checked={false} onChange={vi.fn()} theme="success" />);
    expect(screen.getByRole('switch')).toHaveClass('switch-success');

    rerender(<Switch checked={false} onChange={vi.fn()} theme="warning" />);
    expect(screen.getByRole('switch')).toHaveClass('switch-warning');

    rerender(<Switch checked={false} onChange={vi.fn()} theme="error" />);
    expect(screen.getByRole('switch')).toHaveClass('switch-error');
  });

  it('应该支持不同尺寸', () => {
    const { rerender } = render(<Switch checked={false} onChange={vi.fn()} size="small" />);
    expect(screen.getByRole('switch')).toHaveClass('switch-sm');

    rerender(<Switch checked={false} onChange={vi.fn()} size="medium" />);
    expect(screen.getByRole('switch')).toHaveClass('switch-md');

    rerender(<Switch checked={false} onChange={vi.fn()} size="large" />);
    expect(screen.getByRole('switch')).toHaveClass('switch-lg');
  });

  it('应该响应点击事件', () => {
    const handleChange = vi.fn();
    render(<Switch checked={false} onChange={handleChange} />);

    const switchElement = screen.getByRole('switch');
    fireEvent.click(switchElement);

    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it('应该显示选中状态', () => {
    const { rerender } = render(<Switch checked={false} onChange={vi.fn()} />);
    expect(screen.getByRole('switch')).not.toHaveClass('switch-checked');

    rerender(<Switch checked={true} onChange={vi.fn()} />);
    expect(screen.getByRole('switch')).toHaveClass('switch-checked');
  });

  it('应该支持禁用状态', () => {
    const handleChange = vi.fn();
    render(<Switch checked={false} onChange={handleChange} disabled />);

    const switchElement = screen.getByRole('switch');
    expect(switchElement).toBeDisabled();
    expect(switchElement).toHaveClass('switch-disabled');
  });

  it('禁用状态不应响应点击', () => {
    const handleChange = vi.fn();
    render(<Switch checked={false} onChange={handleChange} disabled />);

    const switchElement = screen.getByRole('switch');
    fireEvent.click(switchElement);

    expect(handleChange).not.toHaveBeenCalled();
  });

  it('应该支持标签显示', () => {
    render(<Switch checked={false} onChange={vi.fn()} label="启用仿真" />);
    expect(screen.getByText('启用仿真')).toBeDefined();
  });

  it('应该支持描述文本', () => {
    render(
      <Switch
        checked={false}
        onChange={vi.fn()}
        label="启用仿真"
        description="启用后将开始物理仿真计算"
      />
    );

    expect(screen.getByText('启用仿真')).toBeDefined();
    expect(screen.getByText('启用后将开始物理仿真计算')).toBeDefined();
  });

  it('应该支持自定义类名', () => {
    render(<Switch checked={false} onChange={vi.fn()} className="custom-switch" />);
    expect(screen.getByRole('switch')).toHaveClass('custom-switch');
  });

  it('应该支持键盘导航', () => {
    const handleChange = vi.fn();
    render(<Switch checked={false} onChange={handleChange} />);

    const switchElement = screen.getByRole('switch');

    // 按 Enter 键
    fireEvent.keyDown(switchElement, { key: 'Enter' });
    expect(handleChange).toHaveBeenCalledWith(true);

    // 按 Space 键
    fireEvent.keyDown(switchElement, { key: ' ' });
    expect(handleChange).toHaveBeenCalledWith(false);
  });

  it('应该支持加载状态', () => {
    render(<Switch checked={false} onChange={vi.fn()} loading />);
    expect(screen.getByRole('switch')).toHaveClass('switch-loading');
  });

  it('加载状态不应响应点击', () => {
    const handleChange = vi.fn();
    render(<Switch checked={false} onChange={handleChange} loading />);

    const switchElement = screen.getByRole('switch');
    fireEvent.click(switchElement);

    expect(handleChange).not.toHaveBeenCalled();
  });

  it('应该支持图标显示', () => {
    const { container } = render(
      <Switch
        checked={true}
        onChange={vi.fn()}
        checkedIcon={<span data-testid="checked-icon">✓</span>}
        uncheckedIcon={<span data-testid="unchecked-icon">✗</span>}
      />
    );

    expect(container.querySelector('[data-testid="checked-icon"]')).toBeDefined();
  });

  it('应该支持只读模式', () => {
    const handleChange = vi.fn();
    render(<Switch checked={true} onChange={handleChange} readOnly />);

    const switchElement = screen.getByRole('switch');
    expect(switchElement).toHaveAttribute('aria-readonly', 'true');

    fireEvent.click(switchElement);
    expect(handleChange).not.toHaveBeenCalled();
  });
});
