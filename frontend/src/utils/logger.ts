/**
 * Logger - 前端日志工具
 *
 * 功能:
 * - 分级日志（debug, info, warn, error）
 * - 命名空间
 * - 性能计时
 * - 开发/生产环境自适应
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

const LOG_LEVEL_NAMES: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.ERROR]: 'ERROR',
};

const LOG_LEVEL_STYLES: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'color: #6366f1; font-weight: bold',
  [LogLevel.INFO]: 'color: #10b981; font-weight: bold',
  [LogLevel.WARN]: 'color: #f59e0b; font-weight: bold',
  [LogLevel.ERROR]: 'color: #ef4444; font-weight: bold',
};

/**
 * Logger 类
 */
export class Logger {
  private namespace: string;
  private minLevel: LogLevel;

  constructor(namespace: string, minLevel: LogLevel = LogLevel.INFO) {
    this.namespace = namespace;
    this.minLevel = minLevel;
  }

  /**
   * 输出 DEBUG 日志
   */
  debug(...args: unknown[]): void {
    this.log(LogLevel.DEBUG, ...args);
  }

  /**
   * 输出 INFO 日志
   */
  info(...args: unknown[]): void {
    this.log(LogLevel.INFO, ...args);
  }

  /**
   * 输出 WARN 日志
   */
  warn(...args: unknown[]): void {
    this.log(LogLevel.WARN, ...args);
  }

  /**
   * 输出 ERROR 日志
   */
  error(...args: unknown[]): void {
    this.log(LogLevel.ERROR, ...args);
  }

  /**
   * 记录函数执行时间
   */
  time<T>(label: string, fn: () => T): T {
    const start = performance.now();
    this.debug(`[${label}] 开始计时`);

    try {
      const result = fn();
      const end = performance.now();
      this.debug(`[${label}] 完成，耗时: ${(end - start).toFixed(2)}ms`);
      return result;
    } catch (error) {
      const end = performance.now();
      this.error(`[${label}] 失败，耗时: ${(end - start).toFixed(2)}ms`, error);
      throw error;
    }
  }

  /**
   * 记录异步函数执行时间
   */
  async timeAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
    const start = performance.now();
    this.debug(`[${label}] 开始计时`);

    try {
      const result = await fn();
      const end = performance.now();
      this.debug(`[${label}] 完成，耗时: ${(end - start).toFixed(2)}ms`);
      return result;
    } catch (error) {
      const end = performance.now();
      this.error(`[${label}] 失败，耗时: ${(end - start).toFixed(2)}ms`, error);
      throw error;
    }
  }

  /**
   * 创建子 Logger
   */
  child(childNamespace: string): Logger {
    return new Logger(`${this.namespace}:${childNamespace}`, this.minLevel);
  }

  /**
   * 设置最小日志级别
   */
  setMinLevel(level: LogLevel): void {
    this.minLevel = level;
  }

  /**
   * 内部日志方法
   */
  private log(level: LogLevel, ...args: unknown[]): void {
    // 开发环境输出所有日志，生产环境根据 minLevel 过滤
    const isDev = import.meta.env.DEV;
    const shouldLog = isDev || level >= this.minLevel;

    if (!shouldLog) {
      return;
    }

    const levelName = LOG_LEVEL_NAMES[level];
    const levelStyle = LOG_LEVEL_STYLES[level];
    const namespaceStyle = 'color: #ffffff70';

    // 格式化输出
    const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
    console.log(
      `%c[${timestamp}]%c %c[${levelName}]%c %c(${this.namespace})`,
      'color: #ffffff50',
      '',
      levelStyle,
      '',
      namespaceStyle,
      ...args
    );
  }
}

/**
 * 创建 Logger 实例
 */
export function createLogger(namespace: string, minLevel?: LogLevel): Logger {
  return new Logger(namespace, minLevel);
}

/**
 * 全局默认 Logger
 */
export const logger = new Logger('Physis3', LogLevel.DEBUG);

/**
 * 性能测量工具
 */
export class PerformanceMonitor {
  private marks: Map<string, number> = new Map();

  /**
   * 开始计时
   */
  start(label: string): void {
    this.marks.set(label, performance.now());
    logger.debug(`[Performance] ${label} - 开始计时`);
  }

  /**
   * 结束计时并输出
   */
  end(label: string): number {
    const start = this.marks.get(label);
    if (!start) {
      logger.warn(`[Performance] ${label} - 未找到开始标记`);
      return 0;
    }

    const end = performance.now();
    const duration = end - start;
    this.marks.delete(label);

    logger.info(`[Performance] ${label} - 耗时: ${duration.toFixed(2)}ms`);
    return duration;
  }

  /**
   * 测量函数执行时间
   */
  measure<T>(label: string, fn: () => T): T {
    return logger.time(label, fn);
  }

  /**
   * 测量异步函数执行时间
   */
  async measureAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
    return logger.timeAsync(label, fn);
  }
}

/**
 * 全局性能监控器
 */
export const perfMonitor = new PerformanceMonitor();
