/**
 * 事件管理和发布订阅工具
 */

// ==========================================
// 类型定义
// ==========================================

export type EventHandler<T = unknown> = (data: T) => void;
export type EventListener<T = unknown> = EventHandler<T>;
export type EventMap = Record<string, unknown>;

// ==========================================
// 事件发射器
// ==========================================

/**
 * EventEmitter - 事件发射器类
 * 提供发布订阅模式的事件管理
 */
export class EventEmitter<TEvents extends EventMap = EventMap> {
  private listeners: Map<keyof TEvents | string, Set<EventHandler>> = new Map();

  /**
   * 订阅事件
   */
  on<TEventName extends keyof TEvents>(
    eventName: TEventName,
    handler: EventHandler<TEvents[TEventName]>,
  ): () => void {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName)!.add(handler);

    // 返回取消订阅函数
    return () => {
      this.off(eventName, handler);
    };
  }

  /**
   * 订阅事件（只触发一次）
   */
  once<TEventName extends keyof TEvents>(
    eventName: TEventName,
    handler: EventHandler<TEvents[TEventName]>,
  ): () => void {
    const onceHandler: EventHandler<TEvents[TEventName]> = (data) => {
      handler(data);
      this.off(eventName, onceHandler);
    };

    return this.on(eventName, onceHandler);
  }

  /**
   * 取消订阅事件
   */
  off<TEventName extends keyof TEvents>(
    eventName: TEventName,
    handler: EventHandler<TEvents[TEventName]>,
  ): void {
    const handlers = this.listeners.get(eventName);
    if (handlers) {
      handlers.delete(handler);

      if (handlers.size === 0) {
        this.listeners.delete(eventName);
      }
    }
  }

  /**
   * 触发事件
   */
  emit<TEventName extends keyof TEvents>(
    eventName: TEventName,
    data: TEvents[TEventName],
  ): void {
    const handlers = this.listeners.get(eventName);
    if (handlers) {
      // 使用副本避免在遍历时修改集合
      const handlersArray = Array.from(handlers);
      handlersArray.forEach((handler) => {
        try {
          handler(data);
        } catch (error) {
          console.error(`Error in event handler for "${String(eventName)}":`, error);
        }
      });
    }
  }

  /**
   * 移除所有事件监听器
   */
  removeAllListeners(eventName?: keyof TEvents): void {
    if (eventName) {
      this.listeners.delete(eventName);
    } else {
      this.listeners.clear();
    }
  }

  /**
   * 获取事件监听器数量
   */
  listenerCount(eventName?: keyof TEvents): number {
    if (eventName) {
      const handlers = this.listeners.get(eventName);
      return handlers ? handlers.size : 0;
    }

    let total = 0;
    for (const handlers of this.listeners.values()) {
      total += handlers.size;
    }
    return total;
  }

  /**
   * 获取所有事件名称
   */
  eventNames(): (keyof TEvents | string)[] {
    return Array.from(this.listeners.keys());
  }
}

// ==========================================
// 全局事件总线
// ==========================================

interface GlobalEvents extends EventMap {
  // 应用事件
  appReady: undefined;
  appError: { error: Error };

  // 用户事件
  userLogin: { userId: string; username: string };
  userLogout: undefined;

  // 仿真事件
  simulationStart: { simulationId: string };
  simulationStop: { simulationId: string; reason?: string };
  simulationReset: { simulationId: string };
  simulationPause: { simulationId: string };
  simulationResume: { simulationId: string };
  simulationUpdate: { simulationId: string; time: number; data: unknown };

  // WebSocket 事件
  wsConnected: { url: string };
  wsDisconnected: { reason?: string };
  wsError: { error: Error };
  wsMessage: { message: unknown };

  // 数据事件
  dataLoaded: { key: string; data: unknown };
  dataSaved: { key: string };
  dataDeleted: { key: string };

  // UI 事件
  themeChange: { theme: 'light' | 'dark' };
  languageChange: { language: string };
  resize: { width: number; height: number };
}

/**
 * 全局事件总线单例
 */
export const eventBus = new EventEmitter<GlobalEvents>();

// ==========================================
// Typed Event Wrapper
// ==========================================

/**
 * 创建类型安全的事件发射器
 */
export function createEventEmitter<TEvents extends EventMap>(): EventEmitter<TEvents> {
  return new EventEmitter<TEvents>();
}

// ==========================================
// 事件监听 Hook 工厂
// ==========================================

/**
 * 创建事件监听 Hook
 */
export function createEventListenerHook<TEvents extends EventMap>(
  eventEmitter: EventEmitter<TEvents>,
) {
  return function useEventListener<TEventName extends keyof TEvents>(
    eventName: TEventName,
    handler: EventHandler<TEvents[TEventName]>,
    deps: unknown[] = [],
  ): () => void {
    // 返回取消订阅函数，实际使用时需要在组件中配合 useEffect
    return eventEmitter.on(eventName, handler);
  };
}

// ==========================================
// 批量事件处理
// ==========================================

/**
 * BatchEventEmitter - 支持批量触发的事件发射器
 */
export class BatchEventEmitter<TEvents extends EventMap = EventMap> extends EventEmitter<TEvents> {
  private batchQueue: Map<keyof TEvents, unknown[]> = new Map();
  private batchTimeout: ReturnType<typeof setTimeout> | null = null;
  private batchDelay: number;

  constructor(batchDelay = 0) {
    super();
    this.batchDelay = batchDelay;
  }

  /**
   * 批量触发事件
   */
  emitBatch<TEventName extends keyof TEvents>(
    eventName: TEventName,
    data: TEvents[TEventName],
  ): void {
    if (!this.batchQueue.has(eventName)) {
      this.batchQueue.set(eventName, []);
    }

    this.batchQueue.get(eventName)!.push(data);

    if (!this.batchTimeout) {
      this.batchTimeout = setTimeout(() => {
        this.flushBatch();
      }, this.batchDelay);
    }
  }

  /**
   * 刷新批量队列
   */
  private flushBatch(): void {
    for (const [eventName, dataArray] of this.batchQueue.entries()) {
      dataArray.forEach((data) => {
        super.emit(eventName, data);
      });
    }

    this.batchQueue.clear();
    this.batchTimeout = null;
  }
}

// ==========================================
// 异步事件处理
// ==========================================

/**
 * AsyncEventEmitter - 支持异步事件处理的事件发射器
 */
export class AsyncEventEmitter<TEvents extends EventMap = EventMap> {
  private listeners: Map<keyof TEvents | string, Set<EventHandler>> = new Map();

  /**
   * 订阅事件（异步处理）
   */
  async on<TEventName extends keyof TEvents>(
    eventName: TEventName,
    handler: EventHandler<TEvents[TEventName]>,
  ): Promise<() => Promise<void>> {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName)!.add(handler);

    // 返回异步取消订阅函数
    return async () => {
      await this.off(eventName, handler);
    };
  }

  /**
   * 取消订阅事件
   */
  async off<TEventName extends keyof TEvents>(
    eventName: TEventName,
    handler: EventHandler<TEvents[TEventName]>,
  ): Promise<void> {
    const handlers = this.listeners.get(eventName);
    if (handlers) {
      handlers.delete(handler);

      if (handlers.size === 0) {
        this.listeners.delete(eventName);
      }
    }
  }

  /**
   * 触发事件（异步等待所有监听器完成）
   */
  async emitAsync<TEventName extends keyof TEvents>(
    eventName: TEventName,
    data: TEvents[TEventName],
  ): Promise<void> {
    const handlers = this.listeners.get(eventName);
    if (handlers) {
      const promises = Array.from(handlers).map(async (handler) => {
        try {
          await Promise.resolve(handler(data));
        } catch (error) {
          console.error(`Error in async event handler for "${String(eventName)}":`, error);
        }
      });

      await Promise.all(promises);
    }
  }

  /**
   * 触发事件（并行执行，不等待完成）
   */
  emit<TEventName extends keyof TEvents>(
    eventName: TEventName,
    data: TEvents[TEventName],
  ): void {
    const handlers = this.listeners.get(eventName);
    if (handlers) {
      handlers.forEach((handler) => {
        Promise.resolve()
          .then(() => handler(data))
          .catch((error) => {
            console.error(`Error in async event handler for "${String(eventName)}":`, error);
          });
      });
    }
  }
}

// ==========================================
// 事件名称常量
// ==========================================

export const AppEvents = {
  READY: 'appReady',
  ERROR: 'appError',
} as const;

export const UserEvents = {
  LOGIN: 'userLogin',
  LOGOUT: 'userLogout',
} as const;

export const SimulationEvents = {
  START: 'simulationStart',
  STOP: 'simulationStop',
  RESET: 'simulationReset',
  PAUSE: 'simulationPause',
  RESUME: 'simulationResume',
  UPDATE: 'simulationUpdate',
} as const;

export const WsEvents = {
  CONNECTED: 'wsConnected',
  DISCONNECTED: 'wsDisconnected',
  ERROR: 'wsError',
  MESSAGE: 'wsMessage',
} as const;
