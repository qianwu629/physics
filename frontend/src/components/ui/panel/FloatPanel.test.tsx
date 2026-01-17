/**
 * FloatPanel 组件测试
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FloatPanel, FloatPanelGroup } from './FloatPanel';

describe('FloatPanel', () => {
  beforeEach(() => {
    // 清除 localStorage
    localStorage.clear();
    // 模拟 window.innerWidth 和 innerHeight
    vi.stubGlobal('innerWidth', 1024);
    vi.stubGlobal('innerHeight', 768);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('基础渲染', () => {
    it('应该渲染面板标题', () => {
      render(
        <FloatPanel title="测试面板">
          <div>面板内容</div>
        </FloatPanel>
      );

      expect(screen.getByText('测试面板')).toBeInTheDocument();
    });

    it('应该渲染面板内容', () => {
      render(
        <FloatPanel title="测试面板">
          <div>面板内容</div>
        </FloatPanel>
      );

      expect(screen.getByText('面板内容')).toBeInTheDocument();
    });

    it('应该使用默认位置', () => {
      const { container } = render(
        <FloatPanel title="测试面板" defaultPosition={[100, 200]}>
          <div>内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel');
      expect(panel).toHaveStyle({ left: '100px', top: '200px' });
    });
  });

  describe('折叠功能', () => {
    it('点击折叠按钮应该切换展开/折叠状态', () => {
      render(
        <FloatPanel title="测试面板" collapsible>
          <div>面板内容</div>
        </FloatPanel>
      );

      const content = screen.getByText('面板内容');
      const collapseButton = screen.getByLabelText('折叠');

      // 初始状态应该是展开的
      expect(content).toBeVisible();

      // 点击折叠按钮
      fireEvent.click(collapseButton);

      // 内容应该隐藏
      expect(content).not.toBeVisible();
    });

    it('双击 header 应该切换展开/折叠状态', () => {
      render(
        <FloatPanel title="测试面板" collapsible>
          <div>面板内容</div>
        </FloatPanel>
      );

      const content = screen.getByText('面板内容');
      const header = screen.getByText('测试面板').closest('div');

      // 初始状态应该是展开的
      expect(content).toBeVisible();

      // 双击 header
      fireEvent.doubleClick(header!);

      // 内容应该隐藏
      expect(content).not.toBeVisible();
    });

    it('collapsible=false 时应该隐藏折叠按钮', () => {
      render(
        <FloatPanel title="测试面板" collapsible={false}>
          <div>面板内容</div>
        </FloatPanel>
      );

      const collapseButton = screen.queryByLabelText('折叠');
      expect(collapseButton).not.toBeInTheDocument();
    });
  });

  describe('拖动功能', () => {
    it('应该能够拖动面板', async () => {
      const { container } = render(
        <FloatPanel title="测试面板" draggable>
          <div>面板内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel') as HTMLElement;
      const header = screen.getByText('测试面板').closest('div');

      // 模拟拖动
      fireEvent.mouseDown(header!, { clientX: 100, clientY: 200 });
      fireEvent.mouseMove(document, { clientX: 150, clientY: 250 });
      fireEvent.mouseUp(document);

      await waitFor(() => {
        expect(panel).toHaveStyle({ left: '50px', top: '50px' });
      });
    });

    it('应该限制面板在视口内', async () => {
      const { container } = render(
        <FloatPanel title="测试面板" draggable defaultPosition={[50, 50]}>
          <div>面板内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel') as HTMLElement;
      const header = screen.getByText('测试面板').closest('div');

      // 尝试拖动到视口外
      fireEvent.mouseDown(header!, { clientX: 100, clientY: 100 });
      fireEvent.mouseMove(document, { clientX: -100, clientY: -100 });
      fireEvent.mouseUp(document);

      await waitFor(() => {
        // 应该被限制在 0, 0
        const left = parseInt(panel.style.left || '0');
        const top = parseInt(panel.style.top || '0');
        expect(left).toBeGreaterThanOrEqual(0);
        expect(top).toBeGreaterThanOrEqual(0);
      });
    });

    it('draggable=false 时应该禁用拖动', () => {
      const { container } = render(
        <FloatPanel title="测试面板" draggable={false}>
          <div>面板内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel') as HTMLElement;
      const header = screen.getByText('测试面板').closest('div');

      const originalLeft = panel.style.left;
      const originalTop = panel.style.top;

      // 尝试拖动
      fireEvent.mouseDown(header!, { clientX: 100, clientY: 200 });
      fireEvent.mouseMove(document, { clientX: 150, clientY: 250 });
      fireEvent.mouseUp(document);

      // 位置不应该改变
      expect(panel.style.left).toBe(originalLeft);
      expect(panel.style.top).toBe(originalTop);
    });
  });

  describe('位置记忆', () => {
    it('应该保存位置到 localStorage', () => {
      const storageKey = 'test-panel';

      const { container } = render(
        <FloatPanel title="测试面板" draggable storageKey={storageKey}>
          <div>面板内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel') as HTMLElement;
      const header = screen.getByText('测试面板').closest('div');

      // 拖动面板
      fireEvent.mouseDown(header!, { clientX: 100, clientY: 200 });
      fireEvent.mouseMove(document, { clientX: 200, clientY: 300 });
      fireEvent.mouseUp(document);

      // 检查 localStorage
      const saved = localStorage.getItem(`float-panel-${storageKey}`);
      expect(saved).toBeDefined();

      if (saved) {
        const position = JSON.parse(saved);
        expect(position).toEqual([100, 100]); // 新位置
      }
    });

    it('应该从 localStorage 恢复位置', () => {
      const storageKey = 'test-panel';
      const savedPosition = [150, 250];

      // 预先保存位置
      localStorage.setItem(`float-panel-${storageKey}`, JSON.stringify(savedPosition));

      const { container } = render(
        <FloatPanel
          title="测试面板"
          storageKey={storageKey}
          defaultPosition={[20, 20]}
        >
          <div>面板内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel') as HTMLElement;

      // 应该使用保存的位置，而不是默认位置
      expect(panel).toHaveStyle({
        left: `${savedPosition[0]}px`,
        top: `${savedPosition[1]}px`,
      });
    });
  });

  describe('自定义样式', () => {
    it('应该应用自定义宽度', () => {
      const { container } = render(
        <FloatPanel title="测试面板" width={400}>
          <div>面板内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel') as HTMLElement;
      expect(panel).toHaveStyle({ width: '400px' });
    });

    it('应该应用自定义高度', () => {
      const { container } = render(
        <FloatPanel title="测试面板" height={200}>
          <div>面板内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel') as HTMLElement;
      expect(panel).toHaveStyle({ height: '200px' });
    });

    it('应该应用自定义类名', () => {
      const { container } = render(
        <FloatPanel title="测试面板" className="custom-class">
          <div>面板内容</div>
        </FloatPanel>
      );

      const panel = container.querySelector('.float-panel');
      expect(panel).toHaveClass('custom-class');
    });
  });
});

describe('FloatPanelGroup', () => {
  it('应该为多个面板分配位置', () => {
    const { container } = render(
      <FloatPanelGroup spacing={20} startPosition={[100, 100]}>
        <FloatPanel title="面板 1">
          <div>内容 1</div>
        </FloatPanel>
        <FloatPanel title="面板 2">
          <div>内容 2</div>
        </FloatPanel>
      </FloatPanelGroup>
    );

    const panels = container.querySelectorAll('.float-panel');
    expect(panels).toHaveLength(2);

    // 第一个面板应该在起始位置
    expect(panels[0]).toHaveStyle({ left: '100px', top: '100px' });

    // 第二个面板应该在第一个面板下方
    const top1 = parseInt(panels[0].style.top || '0');
    const top2 = parseInt(panels[1].style.top || '0');
    expect(top2).toBeGreaterThan(top1);
  });
});
