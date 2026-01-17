/**
 * useScreenshot Hook 单元测试
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useScreenshot } from '../useScreenshot';

// Mock Three.js
vi.mock('three', () => ({
  WebGLRenderer: vi.fn(() => ({
    domElement: {
      toDataURL: vi.fn(() => 'data:image/png;base64,mockdata'),
    },
    render: vi.fn(),
  })),
}));

describe('useScreenshot', () => {
  beforeEach(() => {
    // Mock document methods
    document.body.appendChild = vi.fn();
    // 清理所有 mock
    vi.clearAllMocks();
  });

  it('应该能够截取 Canvas', () => {
    const mockCanvas = {
      toDataURL: vi.fn(() => 'data:image/png;base64,mockdata'),
      width: 1920,
      height: 1080,
    } as unknown as HTMLCanvasElement;

    const { result } = renderHook(() => useScreenshot());

    let dataUrl = '';
    act(() => {
      dataUrl = result.current.captureCanvas(mockCanvas, 'image/png')!;
    });

    expect(dataUrl).toBe('data:image/png;base64,mockdata');
    expect(mockCanvas.toDataURL).toHaveBeenCalledWith('image/png', undefined);
  });

  it('应该支持不同的图片格式', () => {
    const mockCanvas = {
      toDataURL: vi.fn((format: string) => `data:${format};base64,mockdata`),
    } as unknown as HTMLCanvasElement;

    const { result } = renderHook(() => useScreenshot());

    const pngUrl = result.current.captureCanvas(mockCanvas, { format: 'png' })!;
    expect(pngUrl).toContain('image/png');

    const jpegUrl = result.current.captureCanvas(mockCanvas, { format: 'jpeg', quality: 0.8 })!;
    expect(jpegUrl).toContain('image/jpeg');
  });

  it('应该支持自动下载', () => {
    const mockCanvas = {
      toDataURL: vi.fn(() => 'data:image/png;base64,mockdata'),
    } as unknown as HTMLCanvasElement;

    const { result } = renderHook(() => useScreenshot());

    act(() => {
      result.current.captureCanvas(mockCanvas, { download: true });
    });

    // 验证创建了下载链接并触发了点击
    expect(document.body.appendChild).toHaveBeenCalled();
  });

  it('应该能够截取 Three.js 渲染器', () => {
    const mockRenderer = {
      domElement: {
        toDataURL: vi.fn(() => 'data:image/png;base64,rendererdata'),
      } as unknown as HTMLCanvasElement,
      render: vi.fn(),
    };

    const { result } = renderHook(() => useScreenshot());

    let dataUrl = '';
    act(() => {
      dataUrl = result.current.captureRenderer(mockRenderer as any)!;
    });

    expect(dataUrl).toBe('data:image/png;base64,rendererdata');
    expect(mockRenderer.render).toHaveBeenCalled();
  });

  it('captureAndDownload 应该同时截图和下载', () => {
    const mockCanvas = {
      toDataURL: vi.fn(() => 'data:image/png;base64,downloaddata'),
    } as unknown as HTMLCanvasElement;

    const { result } = renderHook(() => useScreenshot());

    act(() => {
      result.current.captureAndDownload(mockCanvas, { filename: 'test' });
    });

    expect(mockCanvas.toDataURL).toHaveBeenCalled();
  });
});
