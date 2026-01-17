/**
 * FloatPanel 组件单元测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FloatPanel } from '../FloatPanel';

describe('FloatPanel', () => {
  beforeEach(() => {
    // 清除 localStorage
    localStorage.clear();
    // Mock getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
      width: 300,
      height: 200,
      top: 0,
      left: 0,
      bottom: 200,
      right: 300,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }));
    // Mock window.innerWidth/innerHeight
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 768,
    });
  });

  it('应该渲染面板标题和内容', () => {
    render(
      <FloatPanel title="测试面板">
        <p>面板内容</p>
      </FloatPanel>
    );

    expect(screen.getByText('测试面板')).toBeDefined();
    expect(screen.getByText('面板内容')).toBeDefined();
  });

  it('应该使用默认展开状态', () => {
    render(
      <FloatPanel title="测试面板" defaultExpanded={true}>
        <p>内容</p>
      </FloatPanel>
    );

    expect(screen.getByText('内容')).toBeDefined();
  });

  it('应该支持默认折叠', () => {
    render(
      <FloatPanel title="测试面板" defaultExpanded={false}>
        <p>内容</p>
      </FloatPanel>
    );

    expect(screen.queryByText('内容')).toBeNull();
  });

  it('应该支持折叠/展开切换', () => {
    render(
      <FloatPanel title="测试面板" collapsible={true}>
        <p>内容</p>
      </FloatPanel>
    );

    const collapseButton = screen.getByLabelText('折叠');
    expect(collapseButton).toBeDefined();

    // 点击折叠
    fireEvent.click(collapseButton);
    expect(screen.queryByText('内容')).toBeNull();

    // 点击展开（按钮文本变为"展开"）
    const expandButton = screen.getByLabelText('展开');
    fireEvent.click(expandButton);
    expect(screen.getByText('内容')).toBeDefined();
  });

  it('应该支持默认位置', () => {
    const { container } = render(
      <FloatPanel title="测试面板" defaultPosition={[100, 200]}>
        <p>内容</p>
      </FloatPanel>
    );

    const panel = container.querySelector('.float-panel');
    expect(panel).toHaveStyle({ left: '100', top: '200' });
  });

  it('应该支持自定义宽度', () => {
    const { container } = render(
      <FloatPanel title="测试面板" width={500}>
        <p>内容</p>
      </FloatPanel>
    );

    const panel = container.querySelector('.float-panel');
    expect(panel).toHaveStyle({ width: '500' });
  });

  it('应该支持自定义高度', () => {
    const { container } = render(
      <FloatPanel title="测试面板" height={400}>
        <p>内容</p>
      </FloatPanel>
    );

    const panel = container.querySelector('.float-panel');
    expect(panel).toHaveStyle({ height: '400' });
  });

  it('应该支持禁用折叠', () => {
    render(
      <FloatPanel title="测试面板" collapsible={false}>
        <p>内容</p>
      </FloatPanel>
    );

    expect(screen.queryByLabelText('折叠')).toBeNull();
    expect(screen.queryByLabelText('展开')).toBeNull();
  });

  it('应该支持禁用拖动', () => {
    const { container } = render(
      <FloatPanel title="测试面板" draggable={false}>
        <p>内容</p>
      </FloatPanel>
    );

    const panel = container.querySelector('.float-panel');
    expect(panel).toHaveStyle({ cursor: 'auto' });
  });

  it('应该支持自定义类名', () => {
    const { container } = render(
      <FloatPanel title="测试面板" className="custom-class">
        <p>内容</p>
      </FloatPanel>
    );

    const panel = container.querySelector('.float-panel');
    expect(panel).toHaveClass('custom-class');
  });

  it('应该支持玻璃拟态效果', () => {
    const { container } = render(
      <FloatPanel title="测试面板">
        <p>内容</p>
      </FloatPanel>
    );

    const panel = container.querySelector('.float-panel');
    expect(panel).toHaveClass('glass-dark');
    expect(panel).toHaveClass('rounded-lg');
    expect(panel).toHaveClass('shadow-xl');
  });

  it('应该支持 localStorage 记忆位置', () => {
    const storageKey = 'test-panel';

    // 首次渲染，使用默认位置
    const { rerender } = render(
      <FloatPanel title="测试面板" storageKey={storageKey} defaultPosition={[20, 20]}>
        <p>内容</p>
      </FloatPanel>
    );

    expect(localStorage.getItem(`float-panel-${storageKey}`)).toBe('[20,20]');

    // 重新渲染，应该从 localStorage 读取位置
    rerender(
      <FloatPanel title="测试面板" storageKey={storageKey} defaultPosition={[100, 100]}>
        <p>内容</p>
      </FloatPanel>
    );

    // 位置应该是之前保存的 [20, 20]，而不是新的默认值 [100, 100]
    expect(localStorage.getItem(`float-panel-${storageKey}`)).toBe('[20,20]');
  });

  it('应该正确处理拖动状态', () => {
    const { container } = render(
      <FloatPanel title="测试面板" draggable={true}>
        <p>内容</p>
      </FloatPanel>
    );

    const panel = container.querySelector('.float-panel');
    const header = container.querySelector('.px-4.py-3');

    expect(panel).toBeDefined();
    expect(header).toBeDefined();

    if (header && panel) {
      // 模拟鼠标按下
      fireEvent.mouseDown(header, { clientX: 0, clientY: 0 });

      // 拖动时应该改变 cursor 和 z-index
      expect(panel).toHaveStyle({ cursor: 'grabbing', zIndex: '1000' });

      // 模拟鼠标移动
      fireEvent.mouseMove(document, { clientX: 100, clientY: 100 });

      // 模拟鼠标释放
      fireEvent.mouseUp(document);

      // 释放后应该恢复
      expect(panel).toHaveStyle({ cursor: 'auto', zIndex: '100' });
    }
  });

  it('应该支持双击 header 切换折叠', () => {
    render(
      <FloatPanel title="测试面板" collapsible={true}>
        <p>内容</p>
      </FloatPanel>
    );

    const header = screen.getByText('测试面板').closest('div');

    expect(screen.getByText('内容')).toBeDefined();

    // 双击折叠
    if (header) {
      fireEvent.doubleClick(header);
      expect(screen.queryByText('内容')).toBeNull();

      // 双击展开
      fireEvent.doubleClick(header);
      expect(screen.getByText('内容')).toBeDefined();
    }
  });

  it('应该正确处理无效的 localStorage 数据', () => {
    const storageKey = 'test-panel-invalid';
    localStorage.setItem(`float-panel-${storageKey}`, 'invalid-json');

    const { container } = render(
      <FloatPanel title="测试面板" storageKey={storageKey} defaultPosition={[50, 50]}>
        <p>内容</p>
      </FloatPanel>
    );

    // 应该回退到默认位置
    const panel = container.querySelector('.float-panel');
    expect(panel).toHaveStyle({ left: '50', top: '50' });
  });

  it('应该支持不存储位置（无 storageKey）', () => {
    render(
      <FloatPanel title="测试面板" defaultPosition={[30, 30]}>
        <p>内容</p>
      </FloatPanel>
    );

    // 不应该有任何 localStorage 记录
    expect(localStorage.getItem('float-panel-undefined')).toBeNull();
  });
});
