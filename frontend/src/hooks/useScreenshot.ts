/**
 * useScreenshot - 截图功能 Hook
 *
 * 用于捕获 Canvas 或 DOM 元素截图，支持：
 * - Canvas 截图
 * - DOM 元素截图
 * - 自动下载
 * - 自定义文件名
 */

import { useRef, useCallback } from 'react';
import * as THREE from 'three';

export interface ScreenshotOptions {
  /** 文件名前缀 */
  filename?: string;
  /** 图片格式 */
  format?: 'png' | 'jpeg' | 'webp';
  /** 图片质量 (0-1, 仅用于 jpeg/webp) */
  quality?: number;
  /** 是否自动下载 */
  download?: boolean;
}

export interface UseScreenshotReturn {
  /** 截图 Canvas */
  captureCanvas: (
    canvas: HTMLCanvasElement,
    options?: ScreenshotOptions
  ) => string | null;
  /** 截图 Three.js 渲染器 */
  captureRenderer: (
    renderer: THREE.WebGLRenderer,
    options?: ScreenshotOptions
  ) => string | null;
  /** 截图并下载 */
  captureAndDownload: (
    canvas: HTMLCanvasElement | THREE.WebGLRenderer,
    options?: ScreenshotOptions
  ) => void;
}

/**
 * useScreenshot Hook
 */
export function useScreenshot(): UseScreenshotReturn {
  const linkRef = useRef<HTMLAnchorElement | null>(null);

  /**
   * 生成文件名
   */
  const generateFilename = (prefix: string, format: string): string => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    return `${prefix}-${timestamp}.${format}`;
  };

  /**
   * 下载图片
   */
  const downloadImage = useCallback((dataUrl: string, filename: string) => {
    // 创建或复用下载链接
    if (!linkRef.current) {
      linkRef.current = document.createElement('a');
      linkRef.current.style.display = 'none';
      document.body.appendChild(linkRef.current);
    }

    const link = linkRef.current;
    link.href = dataUrl;
    link.download = filename;
    link.click();

    console.log(`[useScreenshot] 截图已下载: ${filename}`);
  }, []);

  /**
   * 截图 Canvas
   */
  const captureCanvas = useCallback(
    (canvas: HTMLCanvasElement, options: ScreenshotOptions = {}): string | null => {
      const {
        filename = 'screenshot',
        format = 'png',
        quality = 0.92,
        download: shouldDownload = false,
      } = options;

      try {
        // 获取图片数据
        const mimeType = `image/${format}`;
        const dataUrl = canvas.toDataURL(mimeType, quality);

        // 如果需要下载
        if (shouldDownload) {
          const finalFilename = generateFilename(filename, format);
          downloadImage(dataUrl, finalFilename);
        }

        console.log(`[useScreenshot] Canvas 截图成功 (${format})`);
        return dataUrl;
      } catch (error) {
        console.error('[useScreenshot] Canvas 截图失败:', error);
        return null;
      }
    },
    [downloadImage]
  );

  /**
   * 截图 Three.js 渲染器
   */
  const captureRenderer = useCallback(
    (renderer: THREE.WebGLRenderer, options: ScreenshotOptions = {}): string | null => {
      const {
        filename = 'screenshot',
        format = 'png',
        quality = 0.92,
        download: shouldDownload = false,
      } = options;

      try {
        // 渲染一帧（确保缓冲区有数据）
        renderer.render(renderer.domElement as any, new THREE.Camera());

        // 获取 Canvas 并截图
        const canvas = renderer.domElement;
        const dataUrl = captureCanvas(canvas, { ...options, download: false });

        if (dataUrl && shouldDownload) {
          const finalFilename = generateFilename(filename, format);
          downloadImage(dataUrl, finalFilename);
        }

        return dataUrl;
      } catch (error) {
        console.error('[useScreenshot] 渲染器截图失败:', error);
        return null;
      }
    },
    [captureCanvas, downloadImage]
  );

  /**
   * 截图并下载
   */
  const captureAndDownload = useCallback(
    (
      target: HTMLCanvasElement | THREE.WebGLRenderer,
      options: ScreenshotOptions = {}
    ) => {
      const { download: shouldDownload = true } = options;

      if (target instanceof HTMLCanvasElement) {
        captureCanvas(target, { ...options, download: shouldDownload });
      } else {
        captureRenderer(target, { ...options, download: shouldDownload });
      }
    },
    [captureCanvas, captureRenderer]
  );

  return {
    captureCanvas,
    captureRenderer,
    captureAndDownload,
  };
}

/**
 * useScreenshotWithButton - 带按钮的截图 Hook
 * 返回截图函数和按钮处理函数
 */
export interface UseScreenshotWithButtonReturn extends UseScreenshotReturn {
  /** 按钮点击处理 */
  handleScreenshotClick: (
    canvas: HTMLCanvasElement | THREE.WebGLRenderer | null,
    options?: ScreenshotOptions
  ) => void;
}

/**
 * useScreenshotWithButton Hook
 */
export function useScreenshotWithButton(): UseScreenshotWithButtonReturn {
  const screenshot = useScreenshot();

  /**
   * 处理截图按钮点击
   */
  const handleScreenshotClick = useCallback(
    (
      target: HTMLCanvasElement | THREE.WebGLRenderer | null,
      options: ScreenshotOptions = {}
    ) => {
      if (!target) {
        console.warn('[useScreenshotWithButton] 没有可截图的目标');
        return;
      }

      screenshot.captureAndDownload(target, {
        ...options,
        download: true,
      });
    },
    [screenshot]
  );

  return {
    ...screenshot,
    handleScreenshotClick,
  };
}
