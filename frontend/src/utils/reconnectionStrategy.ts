/**
 * ReconnectionStrategy - WebSocket 断线重连策略
 *
 * 提供多种重连策略:
 * - 固定延迟
 * - 指数退避
 * - 线性退避
 * - 抖动- 随机延迟避免惊群效应
 */

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 重连策略类型
 */
export type ReconnectionStrategyType =
  | 'fixed'        // 固定延迟
  | 'exponential'  // 指数退避
  | 'linear'       // 线性退避
  | 'jitter';      // 抖动

/**
 * 重连配置
 */
export interface ReconnectionConfig {
  /** 策略类型 */
  strategy: ReconnectionStrategyType;
  /** 最大重连次数（0 表示无限重连） */
  maxAttempts?: number;
  /** 初始延迟（毫秒） */
  initialDelay?: number;
  /** 最大延迟（毫秒） */
  maxDelay?: number;
  /** 退避倍数（指数退避时使用） */
  multiplier?: number;
  /** 延迟增量（线性退避时使用） */
  increment?: number;
  /** 抖动范围（0-1，表示抖动比例） */
  jitterRange?: number;
  /** 重连超时（毫秒，单次重连的最大等待时间） */
  timeout?: number;
}

/**
 * 重连状态
 */
export interface ReconnectionState {
  /** 当前重连次数 */
  attempts: number;
  /** 是否正在重连 */
  isReconnecting: boolean;
  /** 下次重连延迟（毫秒） */
  nextDelay: number;
  /** 重连开始时间 */
  startTime?: number;
}

/**
 * 重连事件处理器
 */
export type ReconnectionEventHandler = (
  state: ReconnectionState
) => void;

// ============================================================================
// ReconnectionStrategy - 重连策略类
// ============================================================================

/**
 * ReconnectionStrategy - WebSocket 断线重连策略类
 *
 * @example
 * ```ts
 * const strategy = new ReconnectionStrategy({
 *   strategy: 'exponential',
 *   maxAttempts: 5,
 *   initialDelay: 1000,
 *   maxDelay: 30000,
 *   multiplier: 2,
 * });
 *
 * strategy.onAttempt((state) => {
 *   console.log(`重连尝试 ${state.attempts}，延迟 ${state.nextDelay}ms`);
 * });
 *
 * strategy.start((attempt) => {
 *   // 执行重连逻辑
 *   return connectWebSocket();
 * });
 * ```
 */
export class ReconnectionStrategy {
  private config: Required<ReconnectionConfig>;
  private state: ReconnectionState;
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private onAttemptHandlers: Set<ReconnectionEventHandler> = new Set();
  private onSuccessHandlers: Set<ReconnectionEventHandler> = new Set();
  private onFailedHandlers: Set<ReconnectionEventHandler> = new Set();

  constructor(config: ReconnectionConfig) {
    this.config = {
      strategy: config.strategy,
      maxAttempts: config.maxAttempts ?? 0,
      initialDelay: config.initialDelay ?? 1000,
      maxDelay: config.maxDelay ?? 30000,
      multiplier: config.multiplier ?? 2,
      increment: config.increment ?? 1000,
      jitterRange: config.jitterRange ?? 0.1,
      timeout: config.timeout ?? 10000,
    };

    this.state = {
      attempts: 0,
      isReconnecting: false,
      nextDelay: this.config.initialDelay,
    };
  }

  /**
   * 启动重连
   * @param connectFn 重连函数，返回 Promise<boolean> 表示是否成功
   * @returns Promise 是否重连成功
   */
  async start(connectFn: (attempt: number) => Promise<boolean>): Promise<boolean> {
    if (this.state.isReconnecting) {
      throw new Error('重连已在进行中');
    }

    this.state.isReconnecting = true;
    this.state.attempts = 0;
    this.state.startTime = Date.now();
    this.state.nextDelay = this.config.initialDelay;

    return new Promise((resolve, reject) => {
      this.attemptReconnection(connectFn, resolve, reject);
    });
  }

  /**
   * 执行重连尝试
   */
  private attemptReconnection(
    connectFn: (attempt: number) => Promise<boolean>,
    resolve: (value: boolean) => void,
    reject: (reason?: any) => void
  ): void {
    // 检查是否超过最大重连次数
    if (
      this.config.maxAttempts > 0 &&
      this.state.attempts >= this.config.maxAttempts
    ) {
      this.stop();
      this.notifyOnFailed();
      reject(new Error(`超过最大重连次数 (${this.config.maxAttempts})`));
      return;
    }

    this.state.attempts++;
    this.notifyOnAttempt();

    const delay = this.calculateDelay();
    this.state.nextDelay = delay;

    console.log(
      `[ReconnectionStrategy] 第 ${this.state.attempts} 次重连尝试，延迟 ${delay}ms`
    );

    // 设置超时
    this.timeoutId = setTimeout(async () => {
      try {
        // 添加超时保护
        const timeoutPromise = new Promise<boolean>((_, timeoutReject) => {
          setTimeout(() => timeoutReject(new Error('重连超时')), this.config.timeout);
        });

        const connectPromise = connectFn(this.state.attempts);
        const success = await Promise.race([connectPromise, timeoutPromise]);

        if (success) {
          console.log(`[ReconnectionStrategy] 重连成功 (尝试 ${this.state.attempts} 次)`);
          this.stop();
          this.notifyOnSuccess();
          resolve(true);
        } else {
          // 继续重连
          this.attemptReconnection(connectFn, resolve, reject);
        }
      } catch (error) {
        console.error(`[ReconnectionStrategy] 重连失败:`, error);
        // 继续重连
        this.attemptReconnection(connectFn, resolve, reject);
      }
    }, delay);
  }

  /**
   * 计算重连延迟
   */
  private calculateDelay(): number {
    let delay: number;

    switch (this.config.strategy) {
      case 'fixed':
        delay = this.config.initialDelay;
        break;

      case 'exponential':
        delay = this.config.initialDelay * Math.pow(this.config.multiplier, this.state.attempts - 1);
        break;

      case 'linear':
        delay = this.config.initialDelay + this.config.increment * (this.state.attempts - 1);
        break;

      case 'jitter':
        // 先使用指数退避计算基础延迟
        const baseDelay = this.config.initialDelay * Math.pow(this.config.multiplier, this.state.attempts - 1);
        // 添加随机抖动
        const jitter = baseDelay * this.config.jitterRange * (Math.random() * 2 - 1);
        delay = baseDelay + jitter;
        break;

      default:
        delay = this.config.initialDelay;
    }

    // 限制最大延迟
    return Math.min(delay, this.config.maxDelay);
  }

  /**
   * 停止重连
   */
  stop(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    this.state.isReconnecting = false;
  }

  /**
   * 重置重连状态
   */
  reset(): void {
    this.stop();
    this.state.attempts = 0;
    this.state.nextDelay = this.config.initialDelay;
    this.state.startTime = undefined;
  }

  /**
   * 订阅重连尝试事件
   */
  onAttempt(handler: ReconnectionEventHandler): () => void {
    this.onAttemptHandlers.add(handler);
    return () => this.onAttemptHandlers.delete(handler);
  }

  /**
   * 订阅重连成功事件
   */
  onSuccess(handler: ReconnectionEventHandler): () => void {
    this.onSuccessHandlers.add(handler);
    return () => this.onSuccessHandlers.delete(handler);
  }

  /**
   * 订阅重连失败事件
   */
  onFailed(handler: ReconnectionEventHandler): () => void {
    this.onFailedHandlers.add(handler);
    return () => this.onFailedHandlers.delete(handler);
  }

  /**
   * 触发重连尝试事件
   */
  private notifyOnAttempt(): void {
    this.onAttemptHandlers.forEach((handler) => handler(this.getState()));
  }

  /**
   * 触发重连成功事件
   */
  private notifyOnSuccess(): void {
    this.onSuccessHandlers.forEach((handler) => handler(this.getState()));
  }

  /**
   * 触发重连失败事件
   */
  private notifyOnFailed(): void {
    this.onFailedHandlers.forEach((handler) => handler(this.getState()));
  }

  /**
   * 获取当前状态
   */
  getState(): ReconnectionState {
    return { ...this.state };
  }

  /**
   * 获取配置
   */
  getConfig(): ReconnectionConfig {
    return { ...this.config };
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<ReconnectionConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

// ============================================================================
// 预设策略
// ============================================================================

/**
 * 获取快速重连策略（适合内网环境）
 */
export function getFastReconnectConfig(): ReconnectionConfig {
  return {
    strategy: 'exponential',
    maxAttempts: 10,
    initialDelay: 500,
    maxDelay: 10000,
    multiplier: 1.5,
    jitterRange: 0.1,
    timeout: 5000,
  };
}

/**
 * 获取标准重连策略（适合公网环境）
 */
export function getStandardReconnectConfig(): ReconnectionConfig {
  return {
    strategy: 'exponential',
    maxAttempts: 0, // 无限重连
    initialDelay: 1000,
    maxDelay: 30000,
    multiplier: 2,
    jitterRange: 0.1,
    timeout: 10000,
  };
}

/**
 * 获取保守重连策略（适合不稳定的网络）
 */
export function getConservativeReconnectConfig(): ReconnectionConfig {
  return {
    strategy: 'jitter',
    maxAttempts: 0,
    initialDelay: 2000,
    maxDelay: 60000,
    multiplier: 2,
    jitterRange: 0.3,
    timeout: 15000,
  };
}

// ============================================================================
// 工具函数
// ============================================================================

/**
 * 创建重连策略实例
 */
export function createReconnectionStrategy(
  config?: ReconnectionConfig
): ReconnectionStrategy {
  return new ReconnectionStrategy(config ?? getStandardReconnectConfig());
}
