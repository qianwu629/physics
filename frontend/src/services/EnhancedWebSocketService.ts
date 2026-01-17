/**
 * EnhancedWebSocketService - 增强版 WebSocket 客户端服务
 *
 * 集成功能:
 * - 可配置的重连策略（固定延迟、指数退避、线性退避、抖动）
 * - 优先级消息队列
 * - 消息持久化
 * - WebSocket 限流器
 * - 消息压缩优化（使用 pako 进行 deflate 压缩）
 * - 连接状态监控
 */

import {
  MessageType,
  ClientMessage,
  ServerMessage,
  PongMessage,
} from '@/negotiate/types';
import { createLogger } from '@/utils/logger';
import {
  ReconnectionStrategy,
  ReconnectionConfig,
  getStandardReconnectConfig,
  createReconnectionStrategy,
} from '@/utils/reconnectionStrategy';
import { WebSocketRateLimiter, WebSocketRateLimitConfig } from '@/hooks/useRateLimit';
import * as pako from 'pako';

const logger = createLogger('EnhancedWebSocketService');

// ============================================================================
// 压缩相关类型定义
// ============================================================================

/**
 * 压缩方法
 */
enum CompressionMethod {
  GZIP = 'gzip',
  ZLIB = 'zlib',
  NONE = 'none',
}

/**
 * 压缩后的消息格式
 */
interface CompressedMessage {
  _compressed: true;
  _method: CompressionMethod;
  _original_size: number;
  _compressed_size: number;
  data: string; // hex string
}

/**
 * 判断消息是否为压缩消息
 */
function isCompressedMessage(msg: any): msg is CompressedMessage {
  return msg && typeof msg === 'object' && msg._compressed === true;
}

// ============================================================================
// 类型定义
// ============================================================================

/**
 * WebSocket 消息处理器类型
 */
export type MessageHandler = (message: ServerMessage) => void;

/**
 * WebSocket 事件处理器类型
 */
type ConnectionHandler = () => void;
type ErrorHandler = (error: Event) => void;
type CloseHandler = (event: CloseEvent) => void;
type ReconnectingHandler = (state: { attempt: number; delay: number }) => void;

/**
 * 消息优先级
 */
export enum MessagePriority {
  LOW = 0,
  NORMAL = 1,
  HIGH = 2,
  CRITICAL = 3,
}

/**
 * 优先级消息
 */
export interface PriorityMessage extends ClientMessage {
  priority: MessagePriority;
  timestamp: number;
}

/**
 * WebSocket 服务配置
 */
export interface WebSocketServiceConfig {
  /** 重连配置 */
  reconnection?: ReconnectionConfig;
  /** 限流配置 */
  rateLimit?: WebSocketRateLimitConfig;
  /** 消息持久化（localStorage） */
  persistQueue?: boolean;
  /** 队列最大大小 */
  maxQueueSize?: number;
  /** 心跳间隔（毫秒） */
  heartbeatInterval?: number;
  /** 心跳超时（毫秒） */
  heartbeatTimeout?: number;
  /** 启用消息压缩（deflate） */
  enableCompression?: boolean;
  /** 压缩阈值（字节），超过此大小的消息将被压缩 */
  compressionThreshold?: number;
  /** 压缩级别 (0-9) */
  compressionLevel?: number;
}

// ============================================================================
// EnhancedWebSocketService - 增强版 WebSocket 服务
// ============================================================================

/**
 * EnhancedWebSocketService - 增强版 WebSocket 客户端服务
 *
 * @example
 * ```ts
 * const service = new EnhancedWebSocketService('ws://localhost:8000/ws', {
 *   reconnection: {
 *     strategy: 'exponential',
 *     maxAttempts: 10,
 *     initialDelay: 1000,
 *   },
 *   rateLimit: {
 *     strategy: 'tokenBucket',
 *     tokenBucket: { capacity: 10, refillRate: 5 },
 *   },
 *   persistQueue: true,
 * });
 *
 * service.connect();
 *
 * // 发送高优先级消息
 * service.sendWithPriority(message, MessagePriority.HIGH);
 * ```
 */
export class EnhancedWebSocketService {
  private ws: WebSocket | null = null;
  private url: string;
  private config: Required<WebSocketServiceConfig>;

  // 重连策略
  private reconnectionStrategy: ReconnectionStrategy;

  // 限流器
  private rateLimiter?: WebSocketRateLimiter;

  // 心跳相关
  private heartbeatTimeoutId: ReturnType<typeof setInterval> | null = null;
  private heartbeatResponseTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastPongTime = 0;

  // 优先级消息队列
  private messageQueue: PriorityMessage[] = [];

  // 事件处理器
  private messageHandlers: Map<MessageType, Set<MessageHandler>> = new Map();
  private onOpenHandlers: Set<ConnectionHandler> = new Set();
  private onErrorHandlers: Set<ErrorHandler> = new Set();
  private onCloseHandlers: Set<CloseHandler> = new Set();
  private onReconnectingHandlers: Set<ReconnectingHandler> = new Set();

  // 连接状态
  private manualClose = false;

  // 队列持久化 key
  private static QUEUE_STORAGE_KEY = 'ws_message_queue';

  // 压缩统计
  private compressionStats = {
    totalMessages: 0,
    compressedMessages: 0,
    originalSize: 0,
    compressedSize: 0,
  };

  constructor(url: string, config: WebSocketServiceConfig = {}) {
    this.url = url;
    this.config = {
      reconnection: config.reconnection ?? getStandardReconnectConfig(),
      rateLimit: config.rateLimit,
      persistQueue: config.persistQueue ?? false,
      maxQueueSize: config.maxQueueSize ?? 100,
      heartbeatInterval: config.heartbeatInterval ?? 30000,
      heartbeatTimeout: config.heartbeatTimeout ?? 5000,
      enableCompression: config.enableCompression ?? true,
      compressionThreshold: config.compressionThreshold ?? 512, // 512 字节
      compressionLevel: config.compressionLevel ?? 6, // 默认压缩级别 6
    };

    // 初始化重连策略
    this.reconnectionStrategy = createReconnectionStrategy(this.config.reconnection);
    this.setupReconnectionHandlers();

    // 初始化限流器
    if (this.config.rateLimit) {
      this.rateLimiter = new WebSocketRateLimiter(this.config.rateLimit);
    }

    // 加载持久化的队列
    if (this.config.persistQueue) {
      this.loadQueueFromStorage();
    }

    // 记录压缩配置
    if (this.config.enableCompression) {
      logger.info(`消息压缩已启用 (阈值: ${this.config.compressionThreshold} 字节, 级别: ${this.config.compressionLevel})`);
    }
  }

  /**
   * 设置重连事件处理器
   */
  private setupReconnectionHandlers(): void {
    this.reconnectionStrategy.onAttempt((state) => {
      logger.info(`正在重连 (第 ${state.attempts} 次，延迟 ${state.nextDelay}ms)`);
      this.onReconnectingHandlers.forEach((handler) =>
        handler({ attempt: state.attempts, delay: state.nextDelay })
      );
    });

    this.reconnectionStrategy.onSuccess((state) => {
      logger.info(`重连成功 (共尝试 ${state.attempts} 次)`);
    });

    this.reconnectionStrategy.onFailed((state) => {
      logger.error(`重连失败 (已尝试 ${state.attempts} 次)`);
    });
  }

  /**
   * 连接 WebSocket
   */
  connect(): Promise<boolean> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      logger.debug('已经连接');
      return Promise.resolve(true);
    }

    return new Promise((resolve, reject) => {
      try {
        logger.info(`正在连接到 ${this.url}...`);
        this.manualClose = false;

        this.ws = new WebSocket(this.url);

        // 连接成功
        this.ws.onopen = () => {
          logger.info('连接成功');
          this.reconnectionStrategy.reset();

          // 启动心跳
          this.startHeartbeat();

          // 发送队列中的消息
          this.flushMessageQueue();

          // 清除持久化的队列
          if (this.config.persistQueue) {
            this.clearQueueFromStorage();
          }

          // 触发 onOpen 处理器
          this.onOpenHandlers.forEach((handler) => handler());
          resolve(true);
        };

        // 接收消息
        this.ws.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        // 连接错误
        this.ws.onerror = (error) => {
          logger.error('连接错误', error);
          this.onErrorHandlers.forEach((handler) => handler(error));
        };

        // 连接关闭
        this.ws.onclose = (event) => {
          logger.info(`连接关闭: code=${event.code}, reason=${event.reason}`);
          this.stopHeartbeat();

          // 触发 onClose 处理器
          this.onCloseHandlers.forEach((handler) => handler(event));

          // 如果不是手动关闭，启动重连
          if (!this.manualClose) {
            this.startReconnection();
          }
        };
      } catch (error) {
        logger.error('连接失败', error);
        reject(error);
      }
    });
  }

  /**
   * 启动重连
   */
  private startReconnection(): void {
    this.reconnectionStrategy
      .start(async (attempt) => {
        try {
          await this.connect();
          return true;
        } catch {
          return false;
        }
      })
      .catch((error) => {
        logger.error('重连失败:', error);
      });
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    logger.info('主动断开连接');
    this.manualClose = true;

    // 停止重连
    this.reconnectionStrategy.stop();

    // 停止心跳
    this.stopHeartbeat();

    // 关闭 WebSocket
    if (this.ws) {
      this.ws.close(1000, 'Client disconnected');
      this.ws = null;
    }

    // 持久化队列
    if (this.config.persistQueue) {
      this.saveQueueToStorage();
    }
  }

  /**
   * 发送消息（带限流）
   */
  send(message: ClientMessage): void {
    // 验证消息格式
    if (!message.type || typeof message.timestamp !== 'number') {
      logger.error('发送消息格式无效:', message);
      return;
    }

    // 限流检查
    if (this.rateLimiter) {
      const canSend = this.rateLimiter.trySend(() => {
        this.doSend(message);
      });

      if (!canSend) {
        logger.warn('消息被限流，已加入队列');
        this.queueMessage(message, MessagePriority.NORMAL);
      }
    } else {
      this.doSend(message);
    }
  }

  /**
   * 发送消息（带优先级）
   */
  sendWithPriority(message: ClientMessage, priority: MessagePriority): void {
    // 验证消息格式
    if (!message.type || typeof message.timestamp !== 'number') {
      logger.error('发送消息格式无效:', message);
      return;
    }

    // 限流检查
    if (this.rateLimiter) {
      const canSend = this.rateLimiter.trySend(() => {
        this.doSend(message);
      });

      if (!canSend) {
        logger.warn(`消息被限流，已加入队列 (优先级: ${priority})`);
        this.queueMessage(message, priority);
      }
    } else {
      this.doSend(message);
    }
  }

  // ============================================================================
  // 压缩/解压方法
  // ============================================================================

  /**
   * 判断是否应该压缩数据
   */
  private shouldCompress(data: string): boolean {
    if (!this.config.enableCompression) {
      return false;
    }

    const byteSize = new TextEncoder().encode(data).length;
    return byteSize >= this.config.compressionThreshold;
  }

  /**
   * 压缩数据（使用 deflate/zlib）
   */
  private compressData(data: string): { compressed: string; originalSize: number; compressedSize: number } | null {
    try {
      const dataBytes = new TextEncoder().encode(data);
      const originalSize = dataBytes.length;

      // 使用 pako deflate 压缩（对应后端的 zlib）
      const compressed = pako.deflate(dataBytes, { level: this.config.compressionLevel });

      // 转换为 Uint8Array 并获取大小
      const compressedArray = new Uint8Array(compressed);
      const compressedSize = compressedArray.length;

      // 更新统计
      this.compressionStats.totalMessages++;
      this.compressionStats.compressedMessages++;
      this.compressionStats.originalSize += originalSize;
      this.compressionStats.compressedSize += compressedSize;

      // 转换为十六进制字符串
      const hexString = Array.from(compressedArray)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');

      const ratio = ((1 - compressedSize / originalSize) * 100).toFixed(1);
      logger.debug(`压缩: ${originalSize} → ${compressedSize} 字节 (减少 ${ratio}%)`);

      return { compressed: hexString, originalSize, compressedSize };
    } catch (error) {
      logger.error('压缩失败:', error);
      return null;
    }
  }

  /**
   * 解压数据
   */
  private decompressData(data: string, method: CompressionMethod): string | null {
    try {
      // 从十六进制字符串转换为字节数组
      const compressedArray = new Uint8Array(
        data.match(/[\da-f]{2}/gi)?.map(b => parseInt(b, 16)) ?? []
      );

      // 使用 pako inflate 解压
      const decompressed = pako.inflate(compressedArray);

      // 转换回字符串
      return new TextDecoder().decode(decompressed);
    } catch (error) {
      logger.error('解压失败:', error);
      return null;
    }
  }

  /**
   * 压缩消息（包装为压缩消息格式）
   */
  private compressMessage(message: ClientMessage): ClientMessage | CompressedMessage {
    const json = JSON.stringify(message, (_, value) =>
      typeof value === 'bigint' ? value.toString() : value
    );

    if (!this.shouldCompress(json)) {
      return message;
    }

    const result = this.compressData(json);
    if (!result) {
      return message;
    }

    // 返回压缩消息格式
    return {
      _compressed: true,
      _method: CompressionMethod.ZLIB,
      _original_size: result.originalSize,
      _compressed_size: result.compressedSize,
      data: result.compressed,
    } as CompressedMessage;
  }

  /**
   * 解压消息
   */
  private decompressMessage(message: any): ServerMessage {
    if (!isCompressedMessage(message)) {
      return message as ServerMessage;
    }

    const decompressed = this.decompressData(message.data, message._method);
    if (!decompressed) {
      logger.error('解压消息失败，返回原始消息');
      return message as ServerMessage;
    }

    try {
      return JSON.parse(decompressed) as ServerMessage;
    } catch (error) {
      logger.error('解析解压后的消息失败:', error);
      return message as ServerMessage;
    }
  }

  /**
   * 获取压缩统计信息
   */
  getCompressionStats(): {
    totalMessages: number;
    compressedMessages: number;
    originalSize: number;
    compressedSize: number;
    compressionRatio: number;
  } {
    const ratio = this.compressionStats.originalSize > 0
      ? (1 - this.compressionStats.compressedSize / this.compressionStats.originalSize) * 100
      : 0;

    return {
      ...this.compressionStats,
      compressionRatio: ratio,
    };
  }

  /**
   * 重置压缩统计
   */
  resetCompressionStats(): void {
    this.compressionStats = {
      totalMessages: 0,
      compressedMessages: 0,
      originalSize: 0,
      compressedSize: 0,
    };
    logger.info('压缩统计已重置');
  }

  // ============================================================================
  // 原有方法
  // ============================================================================

  /**
   * 实际发送消息
   */
  private doSend(message: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        // 压缩消息（如果启用且超过阈值）
        const messageToSend = this.compressMessage(message);
        const json = JSON.stringify(messageToSend);
        this.ws.send(json);
      } catch (error) {
        logger.error('发送消息失败', error);
        this.queueMessage(message, MessagePriority.NORMAL);
      }
    } else {
      logger.warn('未连接，消息已加入队列');
      this.queueMessage(message, MessagePriority.NORMAL);
    }
  }

  /**
   * 消息加入优先级队列
   */
  private queueMessage(message: ClientMessage, priority: MessagePriority): void {
    // 检查队列大小
    if (this.messageQueue.length >= this.config.maxQueueSize) {
      // 移除优先级最低的消息
      this.messageQueue.sort((a, b) => a.priority - b.priority);
      this.messageQueue.shift();
    }

    this.messageQueue.push({
      ...message,
      priority,
      timestamp: Date.now(),
    });

    // 按优先级排序（高优先级在前）
    this.messageQueue.sort((a, b) => b.priority - a.priority);

    // 持久化队列
    if (this.config.persistQueue) {
      this.saveQueueToStorage();
    }
  }

  /**
   * 发送队列中的所有消息
   */
  private flushMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();

      if (message && this.ws) {
        // 移除优先级字段
        const { priority, timestamp, ...originalMessage } = message;
        this.ws.send(JSON.stringify(originalMessage));
      }
    }

    // 持久化队列
    if (this.config.persistQueue) {
      this.saveQueueToStorage();
    }
  }

  /**
   * 保存队列到 localStorage
   */
  private saveQueueToStorage(): void {
    try {
      const data = JSON.stringify(this.messageQueue);
      localStorage.setItem(EnhancedWebSocketService.QUEUE_STORAGE_KEY, data);
    } catch (error) {
      logger.error('保存队列失败', error);
    }
  }

  /**
   * 从 localStorage 加载队列
   */
  private loadQueueFromStorage(): void {
    try {
      const data = localStorage.getItem(EnhancedWebSocketService.QUEUE_STORAGE_KEY);
      if (data) {
        this.messageQueue = JSON.parse(data);
        logger.info(`从存储加载 ${this.messageQueue.length} 条消息`);
      }
    } catch (error) {
      logger.error('加载队列失败', error);
    }
  }

  /**
   * 清除 localStorage 中的队列
   */
  private clearQueueFromStorage(): void {
    try {
      localStorage.removeItem(EnhancedWebSocketService.QUEUE_STORAGE_KEY);
    } catch (error) {
      logger.error('清除队列失败', error);
    }
  }

  /**
   * 处理接收到的消息
   */
  private handleMessage(data: string): void {
    try {
      const parsedMessage: any = JSON.parse(data);

      // 尝试解压消息（如果是压缩消息）
      const message = this.decompressMessage(parsedMessage);

      // 验证消息格式
      if (!message.type || typeof message.timestamp !== 'number') {
        logger.warn('收到格式无效的消息:', data);
        return;
      }

      // 处理 PONG 消息
      if (message.type === MessageType.PONG) {
        this.handlePong(message as PongMessage);
        return;
      }

      // 触发对应类型的处理器
      const handlers = this.messageHandlers.get(message.type);
      if (handlers) {
        handlers.forEach((handler) => handler(message));
      } else {
        logger.debug(`未处理的消息类型: ${message.type}`);
      }
    } catch (error) {
      logger.error('解析消息失败', error, 'Data:', data);
    }
  }

  /**
   * 启动心跳
   */
  private startHeartbeat(): void {
    this.stopHeartbeat();

    this.heartbeatTimeoutId = setInterval(() => {
      this.sendPing();
    }, this.config.heartbeatInterval);
  }

  /**
   * 停止心跳
   */
  private stopHeartbeat(): void {
    if (this.heartbeatTimeoutId) {
      clearInterval(this.heartbeatTimeoutId);
      this.heartbeatTimeoutId = null;
    }

    if (this.heartbeatResponseTimeoutId) {
      clearTimeout(this.heartbeatResponseTimeoutId);
      this.heartbeatResponseTimeoutId = null;
    }
  }

  /**
   * 发送 PING
   */
  private sendPing(): void {
    const clientTime = Date.now();

    this.send({
      type: MessageType.PING,
      timestamp: clientTime,
      payload: { client_time: clientTime },
    });

    // 设置 PONG 响应超时
    if (this.heartbeatResponseTimeoutId) {
      clearTimeout(this.heartbeatResponseTimeoutId);
    }

    this.heartbeatResponseTimeoutId = setTimeout(() => {
      logger.warn('PONG 响应超时，可能连接已断开');
      this.ws?.close(); // 触发重连
    }, this.config.heartbeatTimeout);
  }

  /**
   * 处理 PONG
   */
  private handlePong(message: PongMessage): void {
    this.lastPongTime = Date.now();

    if (this.heartbeatResponseTimeoutId) {
      clearTimeout(this.heartbeatResponseTimeoutId);
      this.heartbeatResponseTimeoutId = null;
    }

    // 计算延迟
    if (message.payload.latency !== undefined) {
      logger.debug(`延迟: ${message.payload.latency}ms`);
    }
  }

  /**
   * 订阅消息类型
   */
  on(messageType: MessageType, handler: MessageHandler): () => void {
    if (!this.messageHandlers.has(messageType)) {
      this.messageHandlers.set(messageType, new Set());
    }

    this.messageHandlers.get(messageType)!.add(handler);

    // 返回取消订阅函数
    return () => {
      this.off(messageType, handler);
    };
  }

  /**
   * 取消订阅
   */
  off(messageType: MessageType, handler: MessageHandler): void {
    const handlers = this.messageHandlers.get(messageType);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  /**
   * 订阅连接成功事件
   */
  onOpen(handler: ConnectionHandler): () => void {
    this.onOpenHandlers.add(handler);
    return () => {
      this.onOpenHandlers.delete(handler);
    };
  }

  /**
   * 订阅错误事件
   */
  onError(handler: ErrorHandler): () => void {
    this.onErrorHandlers.add(handler);
    return () => {
      this.onErrorHandlers.delete(handler);
    };
  }

  /**
   * 订阅关闭事件
   */
  onClose(handler: CloseHandler): () => void {
    this.onCloseHandlers.add(handler);
    return () => {
      this.onCloseHandlers.delete(handler);
    };
  }

  /**
   * 订阅重连事件
   */
  onReconnecting(handler: ReconnectingHandler): () => void {
    this.onReconnectingHandlers.add(handler);
    return () => {
      this.onReconnectingHandlers.delete(handler);
    };
  }

  /**
   * 获取连接状态
   */
  getReadyState(): number {
    return this.ws?.readyState ?? WebSocket.CLOSED;
  }

  /**
   * 是否已连接
   */
  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  /**
   * 获取队列状态
   */
  getQueueStatus(): { length: number; byPriority: Record<number, number> } {
    const byPriority: Record<number, number> = {};
    for (const msg of this.messageQueue) {
      byPriority[msg.priority] = (byPriority[msg.priority] || 0) + 1;
    }

    return {
      length: this.messageQueue.length,
      byPriority,
    };
  }

  /**
   * 获取限流器状态
   */
  getRateLimitStatus(): { available: number; waiting?: number } | null {
    return this.rateLimiter?.getStatus() ?? null;
  }

  /**
   * 更新重连配置
   */
  updateReconnectionConfig(config: Partial<ReconnectionConfig>): void {
    this.reconnectionStrategy.updateConfig(config);
  }

  /**
   * 手动触发重连
   */
  async reconnect(): Promise<boolean> {
    this.manualClose = true;
    if (this.ws) {
      this.ws.close();
    }
    this.manualClose = false;
    return this.connect();
  }
}

// ============================================================================
// 单例导出
// ============================================================================

let enhancedWsService: EnhancedWebSocketService | null = null;

/**
 * 获取增强版 WebSocket 服务单例
 */
export function getEnhancedWebSocketService(
  config?: WebSocketServiceConfig
): EnhancedWebSocketService {
  if (!enhancedWsService) {
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/api/v1/ws';
    enhancedWsService = new EnhancedWebSocketService(wsUrl, config);
  }

  return enhancedWsService;
}

/**
 * 销毁增强版 WebSocket 服务
 */
export function destroyEnhancedWebSocketService(): void {
  if (enhancedWsService) {
    enhancedWsService.disconnect();
    enhancedWsService = null;
  }
}
