import {
  MessageType,
  ClientMessage,
  ServerMessage,
  PongMessage,
} from '@/negotiate/types';
import { createLogger } from '@/utils/logger';
import {
  compressMessage,
  decompressMessage,
  shouldCompress,
  globalCompressionStats,
  CompressionStats,
} from '@/utils/compression';

const logger = createLogger('WebSocketServiceCompressed');

// 消息处理器类型
export type MessageHandler = (message: ServerMessage) => void;

// WebSocket 事件处理器类型
type ConnectionHandler = () => void;
type ErrorHandler = (error: Event) => void;
type CloseHandler = (event: CloseEvent) => void;

/**
 * 压缩配置
 */
export interface CompressionConfig {
  enabled: boolean;
  minCompressSize: number;
  compressionLevel: number;
}

/**
 * WebSocketService - 带压缩功能的 WebSocket 客户端服务
 *
 * 功能:
 * - 连接管理（自动重连）
 * - 消息发送/接收（支持压缩）
 * - 心跳机制（PING/PONG）
 * - 消息队列缓冲
 * - 事件订阅系统
 * - 压缩统计
 */
export class WebSocketServiceCompressed {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private reconnectTimeoutId: ReturnType<typeof setTimeout> | null = null;

  // 心跳相关
  private heartbeatInterval = 30000;
  private heartbeatTimeoutId: ReturnType<typeof setInterval> | null = null;
  private heartbeatResponseTimeout = 15000;
  private heartbeatResponseTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastPongTime = 0;

  // 消息队列
  private messageQueue: ClientMessage[] = [];
  private maxQueueSize = 100;

  // 压缩配置
  private compressionEnabled: boolean;
  private compressionStats: CompressionStats;

  // 事件处理器
  private messageHandlers: Map<MessageType, Set<MessageHandler>> = new Map();
  private onOpenHandlers: Set<ConnectionHandler> = new Set();
  private onErrorHandlers: Set<ErrorHandler> = new Set();
  private onCloseHandlers: Set<CloseHandler> = new Set();

  constructor(url: string, compressionConfig?: Partial<CompressionConfig>) {
    this.url = url;
    this.compressionEnabled = compressionConfig?.enabled ?? true;
    this.compressionStats = new CompressionStats();
  }

  /**
   * 启用/禁用压缩
   */
  setCompressionEnabled(enabled: boolean): void {
    this.compressionEnabled = enabled;
    logger.info(`压缩${enabled ? '已启用' : '已禁用'}`);
  }

  /**
   * 获取压缩统计
   */
  getCompressionStats() {
    return this.compressionStats.getStats();
  }

  /**
   * 重置压缩统计
   */
  resetCompressionStats(): void {
    this.compressionStats.reset();
  }

  /**
   * 连接 WebSocket
   */
  connect(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      logger.debug('已经连接');
      return;
    }

    logger.info(`正在连接到 ${this.url}... (压缩: ${this.compressionEnabled ? 'ON' : 'OFF'})`);

    try {
      this.ws = new WebSocket(this.url);
      this.ws.binaryType = 'arraybuffer'; // 启用二进制模式

      this.ws.onopen = () => {
        logger.info('连接成功');
        this.reconnectAttempts = 0;
        this.reconnectDelay = 1000;
        this.startHeartbeat();
        this.flushMessageQueue();
        this.onOpenHandlers.forEach((handler) => handler());
      };

      this.ws.onmessage = async (event) => {
        await this.handleMessage(event.data);
      };

      this.ws.onerror = (error) => {
        logger.error('连接错误', error);
        this.onErrorHandlers.forEach((handler) => handler(error));
      };

      this.ws.onclose = (event) => {
        logger.info(`连接关闭: code=${event.code}, reason=${event.reason}`);
        this.stopHeartbeat();
        this.onCloseHandlers.forEach((handler) => handler(event));

        if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        }
      };
    } catch (error) {
      logger.error('连接失败', error);
      this.scheduleReconnect();
    }
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    logger.info('主动断开连接');

    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = null;
    }

    this.stopHeartbeat();

    if (this.ws) {
      this.ws.close(1000, 'Client disconnected');
      this.ws = null;
    }
  }

  /**
   * 发送消息（支持压缩）
   */
  async send(message: ClientMessage): Promise<void> {
    if (!message.type || typeof message.timestamp !== 'number') {
      logger.error('发送消息格式无效:', message);
      return;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        const json = JSON.stringify(message);
        const originalSize = new Blob([json]).size;

        // 判断是否需要压缩
        const needsCompression = this.compressionEnabled && shouldCompress(json);

        if (needsCompression) {
          // 压缩消息
          const compressed = await compressMessage(json);
          const compressedSize = compressed.byteLength;

          // 记录统计
          this.compressionStats.record(originalSize, compressedSize);

          // 发送压缩标记 + 压缩数据
          const payload = new Uint8Array(compressed.length + 1);
          payload[0] = 1; // 压缩标记
          payload.set(compressed, 1);

          this.ws.send(payload.buffer);
          logger.debug(`发送压缩消息: ${originalSize} -> ${compressedSize} bytes (${((compressedSize / originalSize) * 100).toFixed(1)}%)`);
        } else {
          // 发送未压缩消息
          const payload = new TextEncoder().encode(json);
          const header = new Uint8Array(payload.length + 1);
          header[0] = 0; // 未压缩标记
          header.set(payload, 1);

          this.ws.send(header.buffer);
          logger.debug(`发送未压缩消息: ${originalSize} bytes`);
        }
      } catch (error) {
        logger.error('发送消息失败', error);
        this.queueMessage(message);
      }
    } else {
      logger.warn('未连接，消息已加入队列');
      this.queueMessage(message);
    }
  }

  /**
   * 消息加入队列
   */
  private queueMessage(message: ClientMessage): void {
    if (this.messageQueue.length >= this.maxQueueSize) {
      this.messageQueue.shift();
    }
    this.messageQueue.push(message);
  }

  /**
   * 发送队列中的所有消息
   */
  private async flushMessageQueue(): Promise<void> {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      if (message) {
        await this.send(message);
      }
    }
  }

  /**
   * 处理接收到的消息（支持解压）
   */
  private async handleMessage(data: ArrayBuffer): Promise<void> {
    try {
      const bytes = new Uint8Array(data);
      const compressionFlag = bytes[0];
      const payload = bytes.slice(1);

      let messageText: string;

      if (compressionFlag === 1) {
        // 压缩消息，需要解压
        messageText = await decompressMessage(payload, true);
        logger.debug(`收到压缩消息: ${data.byteLength} bytes (解压后)`);
      } else {
        // 未压缩消息
        messageText = new TextDecoder().decode(payload);
        logger.debug(`收到未压缩消息: ${data.byteLength} bytes`);
      }

      const message: ServerMessage = JSON.parse(messageText);

      // 验证消息格式
      if (!message.type || typeof message.timestamp !== 'number') {
        logger.warn('收到格式无效的消息');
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
      logger.error('解析消息失败', error);
    }
  }

  /**
   * 启动心跳
   */
  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimeoutId = setInterval(() => {
      this.sendPing();
    }, this.heartbeatInterval);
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
  private async sendPing(): Promise<void> {
    const clientTime = Date.now();
    logger.debug(`发送 PING (client_time: ${clientTime})`);

    await this.send({
      type: MessageType.PING,
      timestamp: clientTime,
      payload: { client_time: clientTime },
    });

    if (this.heartbeatResponseTimeoutId) {
      clearTimeout(this.heartbeatResponseTimeoutId);
    }

    this.heartbeatResponseTimeoutId = setTimeout(() => {
      logger.warn(`PONG 响应超时 (${this.heartbeatResponseTimeout}ms)`);
      this.ws?.close();
    }, this.heartbeatResponseTimeout);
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

    if (message.payload.latency !== undefined) {
      logger.debug(`收到 PONG - 延迟: ${message.payload.latency}ms`);
    } else {
      logger.debug(`收到 PONG - server_time: ${message.payload.server_time}`);
    }
  }

  /**
   * 计划重连
   */
  private scheduleReconnect(): void {
    if (this.reconnectTimeoutId) {
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    logger.info(`将在 ${delay}ms 后尝试第 ${this.reconnectAttempts} 次重连...`);

    this.reconnectTimeoutId = setTimeout(() => {
      this.reconnectTimeoutId = null;
      this.connect();
    }, delay);
  }

  /**
   * 订阅消息类型
   */
  on(messageType: MessageType, handler: MessageHandler): () => void {
    if (!this.messageHandlers.has(messageType)) {
      this.messageHandlers.set(messageType, new Set());
    }

    this.messageHandlers.get(messageType)!.add(handler);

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
   * 获取最后 PONG 时间
   */
  getLastPongTime(): number {
    return this.lastPongTime;
  }
}

// ============================================================================
// 单例导出
// ============================================================================

let wsServiceCompressed: WebSocketServiceCompressed | null = null;

/**
 * 获取压缩版 WebSocket 服务单例
 */
export function getWebSocketServiceCompressed(): WebSocketServiceCompressed {
  if (!wsServiceCompressed) {
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8001/api/v1/ws';
    wsServiceCompressed = new WebSocketServiceCompressed(wsUrl, {
      enabled: true,
      minCompressSize: 512,
      compressionLevel: 6,
    });
  }

  return wsServiceCompressed;
}

/**
 * 销毁压缩版 WebSocket 服务
 */
export function destroyWebSocketServiceCompressed(): void {
  if (wsServiceCompressed) {
    wsServiceCompressed.disconnect();
    wsServiceCompressed = null;
  }
}
