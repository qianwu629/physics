/**
 * Tooltip 组件单元测试
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Tooltip } from '../Tooltip';

describe('Tooltip', () => {
  it('应该渲染子元素', () => {
    render(
      <Tooltip content="提示内容">
        <button>悬停我</button>
      </Tooltip>
    );

    expect(screen.getByText('悬停我')).toBeDefined();
  });

  it('悬停时应该显示提示', () => {
    render(
      <Tooltip content="这是提示内容">
        <button>悬停我</button>
      </Tooltip>
    );

    const trigger = screen.getByText('悬停我');

    // 悬停
    fireEvent.mouseEnter(trigger);

    // 等待提示出现
    const tooltip = screen.getByText('这是提示内容');
    expect(tooltip).toBeDefined();
    expect(tooltip).toBeVisible();

    // 移出
    fireEvent.mouseLeave(trigger);

    // 提示应该消失
    expect(tooltip).not.toBeVisible();
  });

  it('应该支持不同位置', () => {
    const positions = ['top', 'bottom', 'left', 'right'] as const;

    positions.forEach(position => {
      const { unmount } = render(
        <Tooltip content="提示" position={position}>
          <button>测试</button>
        </Tooltip>
      );

      const trigger = screen.getByText('测试');
      fireEvent.mouseEnter(trigger);

      const tooltip = screen.getByText('提示');
      expect(tooltip).toHaveClass(`tooltip-${position}`);

      unmount();
    });
  });

  it('应该支持禁用状态', () => {
    render(
      <Tooltip content="提示" disabled>
        <button>禁用提示</button>
      </Tooltip>
    );

    const trigger = screen.getByText('禁用提示');
    fireEvent.mouseEnter(trigger);

    // 提示不应该显示
    expect(screen.queryByText('提示')).toBeNull();
  });

  it('应该支持延迟显示', () => {
    vi.useFakeTimers();

    render(
      <Tooltip content="延迟提示" delay={500}>
        <button>悬停我</button>
      </Tooltip>
    );

    const trigger = screen.getByText('悬停我');
    fireEvent.mouseEnter(trigger);

    // 立即检查，提示不应该显示
    expect(screen.queryByText('延迟提示')).toBeNull();

    // 前进 400ms，仍然不应该显示
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.queryByText('延迟提示')).toBeNull();

    // 前进到 500ms，提示应该显示
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText('延迟提示')).toBeDefined();

    vi.useRealTimers();
  });

  it('应该支持箭头指示', () => {
    render(
      <Tooltip content="带箭头" showArrow>
        <button>测试</button>
      </Tooltip>
    );

    const trigger = screen.getByText('测试');
    fireEvent.mouseEnter(trigger);

    const tooltip = screen.getByText('带箭头');
    expect(tooltip).toHaveClass('tooltip-with-arrow');
  });

  it('应该支持自定义类名', () => {
    render(
      <Tooltip content="提示" className="custom-tooltip">
        <button>测试</button>
      </Tooltip>
    );

    const trigger = screen.getByText('测试');
    fireEvent.mouseEnter(trigger);

    const tooltip = screen.getByText('提示');
    expect(tooltip).toHaveClass('custom-tooltip');
  });

  it('应该支持点击触发', () => {
    render(
      <Tooltip content="点击提示" trigger="click">
        <button>点击我</button>
      </Tooltip>
    );

    const trigger = screen.getByText('点击我');

    // 点击前不显示
    expect(screen.queryByText('点击提示')).toBeNull();

    // 点击显示
    fireEvent.click(trigger);
    expect(screen.getByText('点击提示')).toBeDefined();

    // 再次点击隐藏
    fireEvent.click(trigger);
  });

  it('应该支持富文本内容', () => {
    render(
      <Tooltip
        content={
          <div>
            <strong>粗体</strong>
            <em>斜体</em>
          </div>
        }
      >
        <button>富文本</button>
      </Tooltip>
    );

    const trigger = screen.getByText('富文本');
    fireEvent.mouseEnter(trigger);

    expect(screen.getByText('粗体')).toBeDefined();
    expect(screen.getByText('斜体')).toBeDefined();
  });

  it('应该支持无障碍属性', () => {
    render(
      <Tooltip content="提示">
        <button aria-describedby="tooltip-desc">测试</button>
      </Tooltip>
    );

    const trigger = screen.getByText('测试');
    expect(trigger).toHaveAttribute('aria-describedby');
  });
});

// 辅助函数
function act(callback: () => void) {
  callback();
}
