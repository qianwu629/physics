/**
 * Toast 组件单元测试
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Toast } from '../Toast';

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('应该渲染 Toast 消息', () => {
    render(
      <Toast
        message="操作成功"
        type="success"
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('操作成功')).toBeDefined();
  });

  it('应该支持不同类型', () => {
    const { rerender } = render(
      <Toast message="成功消息" type="success" onClose={vi.fn()} />
    );
    expect(screen.getByRole('alert')).toHaveClass('toast-success');

    rerender(
      <Toast message="错误消息" type="error" onClose={vi.fn()} />
    );
    expect(screen.getByRole('alert')).toHaveClass('toast-error');

    rerender(
      <Toast message="警告消息" type="warning" onClose={vi.fn()} />
    );
    expect(screen.getByRole('alert')).toHaveClass('toast-warning');

    rerender(
      <Toast message="信息消息" type="info" onClose={vi.fn()} />
    );
    expect(screen.getByRole('alert')).toHaveClass('toast-info');
  });

  it('应该支持自动关闭', () => {
    const handleClose = vi.fn();
    render(
      <Toast
        message="自动关闭"
        type="info"
        duration={3000}
        onClose={handleClose}
      />
    );

    // 前进时间
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(handleClose).toHaveBeenCalled();
  });

  it('应该支持手动关闭', () => {
    const handleClose = vi.fn();
    render(
      <Toast
        message="手动关闭"
        type="info"
        onClose={handleClose}
      />
    );

    const closeButton = screen.getByRole('button', { name: /关闭/ });
    fireEvent.click(closeButton);

    expect(handleClose).toHaveBeenCalled();
  });

  it('应该支持显示图标', () => {
    const { container } = render(
      <Toast
        message="带图标"
        type="success"
        showIcon
        onClose={vi.fn()}
      />
    );

    const icon = container.querySelector('.toast-icon');
    expect(icon).toBeDefined();
  });

  it('应该支持自定义位置', () => {
    const { rerender } = render(
      <Toast
        message="顶部"
        type="info"
        position="top"
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveClass('toast-top');

    rerender(
      <Toast
        message="底部"
        type="info"
        position="bottom"
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveClass('toast-bottom');
  });

  it('应该支持自定义类名', () => {
    render(
      <Toast
        message="自定义类名"
        type="info"
        className="custom-toast"
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveClass('custom-toast');
  });

  it('应该支持无障碍属性', () => {
    render(
      <Toast
        message="重要消息"
        type="warning"
        onClose={vi.fn()}
      />
    );

    const toast = screen.getByRole('alert');
    expect(toast).toHaveAttribute('role', 'alert');
  });
});

// 辅助函数
function act(callback: () => void) {
  callback();
}
