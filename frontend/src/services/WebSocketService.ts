import {
  MessageType,
  ClientMessage,
  ServerMessage,
  StateUpdateMessage,
  SceneLoadedMessage,
  PongMessage,
  ErrorMessage,
  InfoMessage,
} from '@/negotiate/types';
import { createLogger } from '@/utils/logger';

const logger = createLogger('WebSocketService');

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

/**
 * WebSocketService - WebSocket 客户端服务
 *
 * 功能:
 * - 连接管理（自动重连）
 * - 消息发送/接收
 * - 心跳机制（PING/PONG）
 * - 消息队列缓冲
 * - 事件订阅系统
 */
export class WebSocketService {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // 初始重连延迟 1 秒
  private reconnectTimeoutId: ReturnType<typeof setTimeout> | null = null;

  // 心跳相关
  private heartbeatInterval = 30000; // 30 秒发送一次心跳
  private heartbeatTimeoutId: ReturnType<typeof setInterval> | null = null;
  private heartbeatResponseTimeout = 15000; // 等待 PONG 响应超时（增加到 15 秒）
  private heartbeatResponseTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastPongTime = 0;

  // 消息队列（用于连接断开时缓存消息）
  private messageQueue: ClientMessage[] = [];
  private maxQueueSize = 100;

  // 事件处理器
  private messageHandlers: Map<MessageType, Set<MessageHandler>> = new Map();
  private onOpenHandlers: Set<ConnectionHandler> = new Set();
  private onErrorHandlers: Set<ErrorHandler> = new Set();
  private onCloseHandlers: Set<CloseHandler> = new Set();

  constructor(url: string) {
    this.url = url;
  }

  /**
   * 连接 WebSocket
   */
  connect(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      logger.debug('已经连接');
      return;
    }

    logger.info(`正在连接到 ${this.url}...`);

    try {
      this.ws = new WebSocket(this.url);

      // 连接成功
      this.ws.onopen = () => {
        logger.info('连接成功');
        this.reconnectAttempts = 0;
        this.reconnectDelay = 1000;

        // 启动心跳
        this.startHeartbeat();

        // 发送队列中的消息
        this.flushMessageQueue();

        // 触发 onOpen 处理器
        this.onOpenHandlers.forEach((handler) => handler());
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

        // 尝试重连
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

    // 清除重连定时器
    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = null;
    }

    // 停止心跳
    this.stopHeartbeat();

    // 关闭 WebSocket
    if (this.ws) {
      this.ws.close(1000, 'Client disconnected');
      this.ws = null;
    }
  }

  /**
   * 发送消息
   */
  send(message: ClientMessage): void {
    // 验证消息格式
    if (!message.type || typeof message.timestamp !== 'number') {
      logger.error('发送消息格式无效:', message);
      return;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        const json = JSON.stringify(message);
        this.ws.send(json);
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
      // 队列已满，移除最旧的消息
      this.messageQueue.shift();
    }
    this.messageQueue.push(message);
  }

  /**
   * 发送队列中的所有消息
   */
  private flushMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      if (message && this.ws) {
        this.ws.send(JSON.stringify(message));
      }
    }
  }

  /**
   * 处理接收到的消息
   */
  private handleMessage(data: string): void {
    try {
      const message: ServerMessage = JSON.parse(data);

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
  private sendPing(): void {
    const clientTime = Date.now();

    logger.debug(`发送 PING (client_time: ${clientTime})`);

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
      logger.warn(`PONG 响应超时 (${this.heartbeatResponseTimeout}ms)，关闭连接并触发重连`);
      this.ws?.close(); // 触发重连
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

    // 计算延迟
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
      return; // 已经在重连
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // 指数退避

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

let wsService: WebSocketService | null = null;

/**
 * 获取 WebSocket 服务单例
 */
export function getWebSocketService(): WebSocketService {
  if (!wsService) {
    // 注意：默认端口 8001 匹配后端 FastAPI 服务
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8001/api/v1/ws';
    wsService = new WebSocketService(wsUrl);
  }

  return wsService;
}

/**
 * 销毁 WebSocket 服务
 */
export function destroyWebSocketService(): void {
  if (wsService) {
    wsService.disconnect();
    wsService = null;
  }
}
