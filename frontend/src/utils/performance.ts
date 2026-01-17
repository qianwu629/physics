/**
 * 性能监控和优化工具
 */

// ==========================================
// 性能测量
// ==========================================

export class PerformanceMonitor {
  private measurements = new Map<string, number>();

  /**
   * 开始测量
   */
  start(label: string): void {
    this.measurements.set(label, performance.now());
  }

  /**
   * 结束测量并返回耗时
   */
  end(label: string): number {
    const startTime = this.measurements.get(label);
    if (startTime === undefined) {
      console.warn(`Performance measurement "${label}" was not started`);
      return 0;
    }

    const endTime = performance.now();
    const duration = endTime - startTime;

    this.measurements.delete(label);

    return duration;
  }

  /**
   * 测量函数执行时间
   */
  measure<T>(label: string, fn: () => T): T {
    this.start(label);
    try {
      return fn();
    } finally {
      const duration = this.end(label);
      console.debug(`[Performance] ${label}: ${duration.toFixed(2)}ms`);
    }
  }

  /**
   * 异步测量函数执行时间
   */
  async measureAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
    this.start(label);
    try {
      return await fn();
    } finally {
      const duration = this.end(label);
      console.debug(`[Performance] ${label}: ${duration.toFixed(2)}ms`);
    }
  }

  /**
   * 获取当前内存使用情况（如果支持）
   */
  getMemoryUsage(): {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  } | null {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return {
        usedJSHeapSize: memory.usedJSHeapSize,
        totalJSHeapSize: memory.totalJSHeapSize,
        jsHeapSizeLimit: memory.jsHeapSizeLimit,
      };
    }
    return null;
  }

  /**
   * 格式化字节大小
   */
  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  }
}

// ==========================================
// 帧率监控
// ==========================================

export interface FrameRateStats {
  fps: number;
  frameTime: number;
  isDropped: boolean;
}

export class FrameRateMonitor {
  private lastTime = performance.now();
  private frames = 0;
  private lastFpsUpdate = performance.now();
  private fps = 0;
  private frameTime = 0;
  private targetFps = 60;

  constructor(targetFps = 60) {
    this.targetFps = targetFps;
  }

  /**
   * 更新帧率统计
   */
  update(): FrameRateStats {
    const currentTime = performance.now();
    this.frames++;

    // 每秒更新一次 FPS
    if (currentTime >= this.lastFpsUpdate + 1000) {
      this.fps = (this.frames * 1000) / (currentTime - this.lastFpsUpdate);
      this.frames = 0;
      this.lastFpsUpdate = currentTime;
    }

    // 计算帧时间
    this.frameTime = currentTime - this.lastTime;
    this.lastTime = currentTime;

    // 检测掉帧
    const targetFrameTime = 1000 / this.targetFps;
    const isDropped = this.frameTime > targetFrameTime * 1.2;

    return {
      fps: Math.round(this.fps),
      frameTime: Math.round(this.frameTime),
      isDropped,
    };
  }

  /**
   * 重置监控
   */
  reset(): void {
    this.lastTime = performance.now();
    this.frames = 0;
    this.lastFpsUpdate = performance.now();
    this.fps = 0;
    this.frameTime = 0;
  }
}

// ==========================================
// 节流和防抖
// ==========================================

/**
 * 节流函数（固定时间间隔执行）
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let lastCall = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function (this: unknown, ...args: Parameters<T>) {
    const now = performance.now();
    const remaining = delay - (now - lastCall);

    if (remaining <= 0) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      lastCall = now;
      fn.apply(this, args);
    } else if (!timeoutId) {
      timeoutId = setTimeout(() => {
        lastCall = performance.now();
        timeoutId = null;
        fn.apply(this, args);
      }, remaining);
    }
  };
}

/**
 * 防抖函数（延迟后执行，重复调用会重置延迟）
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function (this: unknown, ...args: Parameters<T>) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      fn.apply(this, args);
      timeoutId = null;
    }, delay);
  };
}

/**
 * requestAnimationFrame 节流
 */
export function throttleRAF<T extends (...args: unknown[]) => unknown>(
  fn: T,
): (...args: Parameters<T>) => void {
  let rafId: number | null = null;

  return function (this: unknown, ...args: Parameters<T>) {
    if (rafId !== null) {
      return;
    }

    rafId = requestAnimationFrame(() => {
      fn.apply(this, args);
      rafId = null;
    });
  };
}

// ==========================================
// 批处理
// ==========================================

/**
 * 批处理队列
 */
export class BatchProcessor<T> {
  private queue: T[] = [];
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private maxSize: number;
  private delay: number;
  private processor: (items: T[]) => void;

  constructor(
    processor: (items: T[]) => void,
    options: { maxSize?: number; delay?: number } = {},
  ) {
    this.processor = processor;
    this.maxSize = options.maxSize ?? 100;
    this.delay = options.delay ?? 100;
  }

  /**
   * 添加项目到批处理队列
   */
  add(item: T): void {
    this.queue.push(item);

    if (this.queue.length >= this.maxSize) {
      this.flush();
    } else if (!this.timeoutId) {
      this.timeoutId = setTimeout(() => {
        this.flush();
      }, this.delay);
    }
  }

  /**
   * 立即处理队列
   */
  flush(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    if (this.queue.length > 0) {
      const items = this.queue.splice(0);
      this.processor(items);
    }
  }

  /**
   * 清空队列
   */
  clear(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.queue = [];
  }
}

// ==========================================
// 空闲时间处理
// ==========================================

/**
 * 在浏览器空闲时执行任务
 */
export function runWhenIdle(
  callback: IdleRequestCallback,
  options?: IdleRequestOptions,
): number {
  if ('requestIdleCallback' in window) {
    return window.requestIdleCallback(callback, options);
  } else {
    // 降级方案：使用 setTimeout
    return window.setTimeout(() => {
      callback({
        didTimeout: false,
        timeRemaining: () => 0,
      });
    }, 1);
  }
}

/**
 * 取消空闲回调
 */
export function cancelIdleCallback(handle: number): void {
  if ('cancelIdleCallback' in window) {
    window.cancelIdleCallback(handle);
  } else {
    window.clearTimeout(handle);
  }
}

// ==========================================
// Web Worker 支持
// ==========================================

/**
 * 在 Web Worker 中执行函数
 */
export async function runInWorker<T, R>(
  fn: (data: T) => R,
  data: T,
): Promise<R> {
  const workerCode = `
    self.onmessage = function(e) {
      const result = (${fn.toString()})(e.data);
      self.postMessage(result);
    };
  `;

  const blob = new Blob([workerCode], { type: 'application/javascript' });
  const workerUrl = URL.createObjectURL(blob);
  const worker = new Worker(workerUrl);

  return new Promise((resolve, reject) => {
    worker.onmessage = (e) => {
      resolve(e.data);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
    };

    worker.onerror = (error) => {
      reject(error);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
    };

    worker.postMessage(data);
  });
}

// ==========================================
// 单例实例
// ==========================================

export const performanceMonitor = new PerformanceMonitor();
