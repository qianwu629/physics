/**
 * Modal 组件单元测试
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal } from '../Modal';

describe('Modal', () => {
  it('应该根据 isOpen 状态显示/隐藏', () => {
    const { rerender } = render(
      <Modal isOpen={false} onClose={vi.fn()}>
        模态框内容
      </Modal>
    );

    expect(screen.queryByText('模态框内容')).toBeNull();

    rerender(
      <Modal isOpen={true} onClose={vi.fn()}>
        模态框内容
      </Modal>
    );

    expect(screen.getByText('模态框内容')).toBeDefined();
  });

  it('应该显示标题', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} title="测试标题">
        内容
      </Modal>
    );

    expect(screen.getByText('测试标题')).toBeDefined();
  });

  it('应该渲染内容', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()}>
        <p>这是模态框内容</p>
      </Modal>
    );

    expect(screen.getByText('这是模态框内容')).toBeDefined();
  });

  it('应该显示关闭按钮', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} title="测试">
        内容
      </Modal>
    );

    const closeButton = screen.getByRole('button', { name: /关闭/ });
    expect(closeButton).toBeDefined();
  });

  it('点击关闭按钮应该调用 onClose', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="测试">
        内容
      </Modal>
    );

    const closeButton = screen.getByRole('button', { name: /关闭/ });
    fireEvent.click(closeButton);

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('点击遮罩应该调用 onClose', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose}>
        内容
      </Modal>
    );

    const overlay = screen.getByTestId('modal-overlay');
    fireEvent.click(overlay);

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('应该支持禁用点击遮罩关闭', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} closeOnOverlayClick={false}>
        内容
      </Modal>
    );

    const overlay = screen.getByTestId('modal-overlay');
    fireEvent.click(overlay);

    expect(handleClose).not.toHaveBeenCalled();
  });

  it('应该支持不同尺寸', () => {
    const { rerender } = render(
      <Modal isOpen={true} onClose={vi.fn()} size="small">
        小模态框
      </Modal>
    );

    expect(screen.getByTestId('modal-container')).toHaveClass('modal-sm');

    rerender(
      <Modal isOpen={true} onClose={vi.fn()} size="medium">
        中模态框
      </Modal>
    );

    expect(screen.getByTestId('modal-container')).toHaveClass('modal-md');

    rerender(
      <Modal isOpen={true} onClose={vi.fn()} size="large">
        大模态框
      </Modal>
    );

    expect(screen.getByTestId('modal-container')).toHaveClass('modal-lg');
  });

  it('应该支持自定义类名', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} className="custom-modal">
        内容
      </Modal>
    );

    expect(screen.getByTestId('modal-container')).toHaveClass('custom-modal');
  });

  it('应该支持自定义遮罩类名', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} overlayClassName="custom-overlay">
        内容
      </Modal>
    );

    expect(screen.getByTestId('modal-overlay')).toHaveClass('custom-overlay');
  });

  it('应该支持 ESC 键关闭', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} closeOnEsc={true}>
        内容
      </Modal>
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('应该支持禁用 ESC 键关闭', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} closeOnEsc={false}>
        内容
      </Modal>
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handleClose).not.toHaveBeenCalled();
  });

  it('应该支持页脚操作按钮', () => {
    const handleConfirm = vi.fn();
    const handleCancel = vi.fn();

    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        footer={
          <>
            <button onClick={handleCancel}>取消</button>
            <button onClick={handleConfirm}>确认</button>
          </>
        }
      >
        内容
      </Modal>
    );

    expect(screen.getByText('取消')).toBeDefined();
    expect(screen.getByText('确认')).toBeDefined();

    fireEvent.click(screen.getByText('确认'));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it('应该支持居中显示', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} centered>
        内容
      </Modal>
    );

    expect(screen.getByTestId('modal-container')).toHaveClass('modal-centered');
  });

  it('应该支持全屏模态框', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} fullScreen>
        内容
      </Modal>
    );

    expect(screen.getByTestId('modal-container')).toHaveClass('modal-fullscreen');
  });

  it('应该禁用滚动', () => {
    const { rerender } = render(
      <Modal isOpen={false} onClose={vi.fn()}>
        内容
      </Modal>
    );

    expect(document.body).not.toHaveClass('modal-open');

    rerender(
      <Modal isOpen={true} onClose={vi.fn()}>
        内容
      </Modal>
    );

    expect(document.body).toHaveClass('modal-open');
  });

  it('应该支持无标题模式', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} showHeader={false}>
        无标题内容
      </Modal>
    );

    expect(screen.queryByRole('button', { name: /关闭/ })).toBeNull();
    expect(screen.getByText('无标题内容')).toBeDefined();
  });

  it('应该支持无页脚模式', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} showFooter={false}>
        内容
      </Modal>
    );

    expect(screen.queryByTestId('modal-footer')).toBeNull();
  });
});
