/**
 * Button 组件单元测试
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../Button';

describe('Button', () => {
  it('应该渲染按钮文本', () => {
    render(<Button>点击我</Button>);
    expect(screen.getByText('点击我')).toBeDefined();
  });

  it('应该支持不同变体', () => {
    const { rerender } = render(<Button variant="primary">主要按钮</Button>);
    expect(screen.getByText('主要按钮')).toHaveClass('btn-primary');

    rerender(<Button variant="secondary">次要按钮</Button>);
    expect(screen.getByText('次要按钮')).toHaveClass('btn-secondary');

    rerender(<Button variant="success">成功按钮</Button>);
    expect(screen.getByText('成功按钮')).toHaveClass('btn-success');

    rerender(<Button variant="warning">警告按钮</Button>);
    expect(screen.getByText('警告按钮')).toHaveClass('btn-warning');

    rerender(<Button variant="error">错误按钮</Button>);
    expect(screen.getByText('错误按钮')).toHaveClass('btn-error');

    rerender(<Button variant="ghost">幽灵按钮</Button>);
    expect(screen.getByText('幽灵按钮')).toHaveClass('btn-ghost');
  });

  it('应该支持不同尺寸', () => {
    const { rerender } = render(<Button size="small">小按钮</Button>);
    expect(screen.getByText('小按钮')).toHaveClass('btn-sm');

    rerender(<Button size="medium">中按钮</Button>);
    expect(screen.getByText('中按钮')).toHaveClass('btn-md');

    rerender(<Button size="large">大按钮</Button>);
    expect(screen.getByText('大按钮')).toHaveClass('btn-lg');
  });

  it('应该响应点击事件', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>点击我</Button>);

    fireEvent.click(screen.getByText('点击我'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('禁用状态不应响应点击', () => {
    const handleClick = vi.fn();
    render(
      <Button onClick={handleClick} disabled>
        禁用按钮
      </Button>
    );

    fireEvent.click(screen.getByText('禁用按钮'));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('应该支持加载状态', () => {
    render(
      <Button loading>
        加载中
      </Button>
    );

    const button = screen.getByText('加载中');
    expect(button).toHaveClass('btn-loading');
    expect(button).toBeDisabled();
  });

  it('应该支持图标', () => {
    const { container } = render(
      <Button icon={<span data-testid="icon">🚀</span>}>
        带图标
      </Button>
    );

    expect(container.querySelector('[data-testid="icon"]')).toBeDefined();
  });

  it('应该支持图标位置', () => {
    const { container: leftContainer } = render(
      <Button icon={<span data-testid="icon">🚀</span>} iconPosition="left">
        左图标
      </Button>
    );

    const { container: rightContainer } = render(
      <Button icon={<span data-testid="icon">🚀</span>} iconPosition="right">
        右图标
      </Button>
    );

    expect(leftContainer.querySelector('[data-testid="icon"]')).toBeDefined();
    expect(rightContainer.querySelector('[data-testid="icon"]')).toBeDefined();
  });

  it('应该支持自定义类名', () => {
    render(
      <Button className="custom-class">
        自定义类名
      </Button>
    );

    expect(screen.getByText('自定义类名')).toHaveClass('custom-class');
  });

  it('应该支持全宽样式', () => {
    render(<Button fullWidth>全宽按钮</Button>);
    expect(screen.getByText('全宽按钮')).toHaveClass('btn-full-width');
  });

  it('应该支持按钮组', () => {
    const { container } = render(
      <Button.Group>
        <Button>按钮1</Button>
        <Button>按钮2</Button>
        <Button>按钮3</Button>
      </Button.Group>
    );

    const group = container.querySelector('.btn-group');
    expect(group).toBeDefined();
    expect(group?.children).toHaveLength(3);
  });
});
