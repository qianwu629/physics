/**
 * WebSocketService 单元测试
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { WebSocketService, getWebSocketService, destroyWebSocketService } from "./WebSocketService";
import { MessageType } from "@/negotiate/types";

// Mock WebSocket 常量
const MOCK_WEBSOCKET_CONSTANTS = {
  CONNECTING: 0,
  OPEN: 1,
  CLOSING: 2,
  CLOSED: 3,
};

// Mock WebSocket
class MockWebSocket {
  static instances: MockWebSocket[] = [];
  static CONNECTING = MOCK_WEBSOCKET_CONSTANTS.CONNECTING;
  static OPEN = MOCK_WEBSOCKET_CONSTANTS.OPEN;
  static CLOSING = MOCK_WEBSOCKET_CONSTANTS.CLOSING;
  static CLOSED = MOCK_WEBSOCKET_CONSTANTS.CLOSED;

  url: string;
  readyState: number = MOCK_WEBSOCKET_CONSTANTS.CONNECTING;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  sentMessages: string[] = [];
  closeCode: number | null = null;
  closeReason: string | null = null;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
    // 不自动连接，需要手动调用 connect()
  }

  // 手动触发连接成功
  connect() {
    if (this.readyState === MOCK_WEBSOCKET_CONSTANTS.CONNECTING) {
      this.readyState = MOCK_WEBSOCKET_CONSTANTS.OPEN;
      this.onopen?.(new Event("open"));
    }
  }

  send(data: string) {
    this.sentMessages.push(data);
  }

  close(code = 1000, reason = "") {
    this.readyState = MOCK_WEBSOCKET_CONSTANTS.CLOSED;
    this.closeCode = code;
    this.closeReason = reason;
    this.onclose?.(
      new CloseEvent("close", {
        code,
        reason,
        wasClean: code === 1000,
      })
    );
  }

  // 模拟服务端推送消息
  mockServerMessage(data: string) {
    if (this.onmessage) {
      this.onmessage(
        new MessageEvent("message", {
          data,
        })
      );
    }
  }

  static clear() {
    MockWebSocket.instances = [];
  }
}

// 在全局范围内替换 WebSocket 及其常量
// @ts-ignore
global.WebSocket = MockWebSocket;
// @ts-ignore
global.WebSocket.CONNECTING = MOCK_WEBSOCKET_CONSTANTS.CONNECTING;
// @ts-ignore
global.WebSocket.OPEN = MOCK_WEBSOCKET_CONSTANTS.OPEN;
// @ts-ignore
global.WebSocket.CLOSING = MOCK_WEBSOCKET_CONSTANTS.CLOSING;
// @ts-ignore
global.WebSocket.CLOSED = MOCK_WEBSOCKET_CONSTANTS.CLOSED;

describe("WebSocketService", () => {
  beforeEach(() => {
    // 确保每次测试前都是干净的状态
    MockWebSocket.clear();
    destroyWebSocketService();
    vi.clearAllMocks();
    // 不在这里调用 vi.useRealTimers()，让每个测试套件自己管理定时器
  });

  afterEach(() => {
    destroyWebSocketService();
    MockWebSocket.clear(); // 确保每次测试后清理
    // 清理时恢复真实定时器
    vi.useRealTimers();
  });

  describe("单例模式", () => {
    it("应该返回相同的实例", () => {
      const service1 = getWebSocketService();
      const service2 = getWebSocketService();

      expect(service1).toBe(service2);
    });

    it("destroy 后应该创建新实例", () => {
      const service1 = getWebSocketService();
      destroyWebSocketService();
      const service2 = getWebSocketService();

      expect(service1).not.toBe(service2);
    });
  });

  describe("连接管理", () => {
    it("应该成功连接到 WebSocket", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");
      const onOpenCallback = vi.fn();

      service.onOpen(onOpenCallback);
      service.connect();

      // 手动触发 MockWebSocket 连接
      MockWebSocket.instances[0].connect();

      expect(onOpenCallback).toHaveBeenCalled();
      expect(service.isConnected()).toBe(true);
    });

    it("重复连接应该忽略", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      const wsInstance = MockWebSocket.instances[0];

      service.connect();

      // 应该只有一个 WebSocket 实例
      expect(MockWebSocket.instances.length).toBe(1);
    });

    it("应该正确断开连接", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");
      const onCloseCallback = vi.fn();

      service.onClose(onCloseCallback);
      service.connect();
      MockWebSocket.instances[0].connect();

      service.disconnect();

      expect(service.isConnected()).toBe(false);
      expect(onCloseCallback).toHaveBeenCalled();
      expect(MockWebSocket.instances[0].closeCode).toBe(1000);
      expect(MockWebSocket.instances[0].closeReason).toBe("Client disconnected");
    });

    it("应该正确获取连接状态", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      expect(service.isConnected()).toBe(false);
      expect(service.getReadyState()).toBe(3); // CLOSED

      service.connect();
      MockWebSocket.instances[0].connect();

      expect(service.isConnected()).toBe(true);
      expect(service.getReadyState()).toBe(1); // OPEN
    });
  });

  describe("消息发送", () => {
    it("应该发送消息到服务器", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      const message = {
        type: MessageType.CMD_START,
        timestamp: Date.now(),
        payload: { simulation_id: "sim_123" },
      };

      service.send(message);

      const sentData = MockWebSocket.instances[0].sentMessages[0];
      expect(sentData).toBeDefined();

      const parsedMessage = JSON.parse(sentData);
      expect(parsedMessage.type).toBe(MessageType.CMD_START);
      expect(parsedMessage.payload.simulation_id).toBe("sim_123");
    });

    it("未连接时应该将消息加入队列", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      const message = {
        type: MessageType.CMD_START,
        timestamp: Date.now(),
        payload: { simulation_id: "sim_123" },
      };

      service.send(message);

      // 消息应该在队列中，尚未发送
      expect(MockWebSocket.instances[0]?.sentMessages.length ?? 0).toBe(0);
    });

    it("连接后应该发送队列中的消息", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      // 在连接前发送消息
      const message = {
        type: MessageType.CMD_START,
        timestamp: Date.now(),
        payload: { simulation_id: "sim_123" },
      };

      service.send(message);

      // 连接
      service.connect();
      MockWebSocket.instances[0].connect();

      // 队列中的消息应该被发送
      expect(MockWebSocket.instances[0].sentMessages.length).toBe(1);
    });

    it("队列满时应该移除最旧的消息", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      // 发送超过队列大小（100）的消息
      for (let i = 0; i < 105; i++) {
        service.send({
          type: MessageType.CMD_START,
          timestamp: Date.now(),
          payload: { index: i },
        });
      }

      service.connect();
      MockWebSocket.instances[0].connect();

      // 应该只有 maxQueueSize 条消息被发送
      expect(MockWebSocket.instances[0].sentMessages.length).toBe(100);

      // 最旧的消息应该是 index=5 (0-4 被移除)
      const firstMessage = JSON.parse(
        MockWebSocket.instances[0].sentMessages[0]
      );
      expect(firstMessage.payload.index).toBe(5);
    });
  });

  describe("消息接收", () => {
    it("应该接收并处理 STATE_UPDATE 消息", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");
      const messageHandler = vi.fn();

      service.on(MessageType.STATE_UPDATE, messageHandler);
      service.connect();
      MockWebSocket.instances[0].connect();

      const serverMessage = {
        type: MessageType.STATE_UPDATE,
        timestamp: Date.now(),
        payload: {
          simulation_id: "sim_123",
          tick: 100,
          time: 1.0,
          bodies: {},
        },
      };

      MockWebSocket.instances[0].mockServerMessage(
        JSON.stringify(serverMessage)
      );

      expect(messageHandler).toHaveBeenCalledWith(serverMessage);
    });

    it("应该处理 PONG 消息", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      const pongMessage = {
        type: MessageType.PONG,
        timestamp: Date.now(),
        payload: {
          client_time: Date.now(),
          server_time: Date.now(),
          latency: 50,
        },
      };

      MockWebSocket.instances[0].mockServerMessage(
        JSON.stringify(pongMessage)
      );

      expect(service.getLastPongTime()).toBeGreaterThan(0);
    });

    it("应该处理无效的 JSON 消息", () => {
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      // 发送无效的 JSON
      MockWebSocket.instances[0].mockServerMessage("invalid json{");

      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  describe("事件订阅", () => {
    it("应该支持多个订阅者", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      service.on(MessageType.STATE_UPDATE, handler1);
      service.on(MessageType.STATE_UPDATE, handler2);
      service.connect();
      MockWebSocket.instances[0].connect();

      const message = {
        type: MessageType.STATE_UPDATE,
        timestamp: Date.now(),
        payload: {},
      };

      MockWebSocket.instances[0].mockServerMessage(JSON.stringify(message));

      expect(handler1).toHaveBeenCalledWith(message);
      expect(handler2).toHaveBeenCalledWith(message);
    });

    it("应该支持取消订阅", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");
      const handler = vi.fn();

      const unsubscribe = service.on(MessageType.STATE_UPDATE, handler);
      service.connect();
      MockWebSocket.instances[0].connect();

      unsubscribe();

      const message = {
        type: MessageType.STATE_UPDATE,
        timestamp: Date.now(),
        payload: {},
      };

      MockWebSocket.instances[0].mockServerMessage(JSON.stringify(message));

      expect(handler).not.toHaveBeenCalled();
    });

    it("onOpen 应该返回取消订阅函数", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");
      const handler = vi.fn();

      const unsubscribe = service.onOpen(handler);
      unsubscribe();

      service.connect();
      MockWebSocket.instances[0].connect();

      // handler 不应该被调用，因为已经取消订阅
      expect(handler).not.toHaveBeenCalled();
    });

    it("onError 应该返回取消订阅函数", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");
      const handler = vi.fn();

      const unsubscribe = service.onError(handler);
      unsubscribe();

      // 触发错误
      service.connect();
      MockWebSocket.instances[0].connect();
      MockWebSocket.instances[0].onerror?.(new Event("error"));

      expect(handler).not.toHaveBeenCalled();
    });

    it("onClose 应该返回取消订阅函数", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");
      const handler = vi.fn();

      const unsubscribe = service.onClose(handler);
      unsubscribe();

      service.connect();
      MockWebSocket.instances[0].connect();

      service.disconnect();
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe("心跳机制", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      // 清理所有待处理的定时器，避免恢复真实定时器时立即执行
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    });

    it("应该定期发送 PING 消息", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      const initialSentCount = MockWebSocket.instances[0].sentMessages.length;

      // 前进 30 秒并执行待处理的定时器
      vi.advanceTimersByTime(30000);
      vi.runOnlyPendingTimers();

      // 应该发送了一条 PING 消息
      const newSentCount = MockWebSocket.instances[0].sentMessages.length;
      expect(newSentCount).toBe(initialSentCount + 1);

      const pingMessage = JSON.parse(
        MockWebSocket.instances[0].sentMessages[initialSentCount]
      );
      expect(pingMessage.type).toBe(MessageType.PING);
    });

    it("应该处理 PONG 响应超时", () => {
      const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      // 前进 30 秒发送 PING
      vi.advanceTimersByTime(30000);
      vi.runOnlyPendingTimers();

      // 前进 5 秒超时
      vi.advanceTimersByTime(5000);
      vi.runOnlyPendingTimers();

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining("PONG 响应超时")
      );

      consoleWarnSpy.mockRestore();
    });

    it("接收 PONG 应该取消超时定时器", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      // 前进 30 秒发送 PING
      vi.advanceTimersByTime(30000);
      vi.runOnlyPendingTimers();

      // 接收 PONG
      const pongMessage = {
        type: MessageType.PONG,
        timestamp: Date.now(),
        payload: { client_time: Date.now() },
      };
      MockWebSocket.instances[0].mockServerMessage(JSON.stringify(pongMessage));

      // 再前进 5 秒，不应该触发超时
      vi.advanceTimersByTime(5000);
      vi.runOnlyPendingTimers();

      // 连接应该仍然打开
      expect(service.isConnected()).toBe(true);
    });

    it("断开连接应该停止心跳", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      // 前进 30 秒发送一条 PING
      vi.advanceTimersByTime(30000);
      vi.runOnlyPendingTimers();
      const initialSentCount = MockWebSocket.instances[0].sentMessages.length;

      // 断开连接
      service.disconnect();

      // 再前进 30 秒，不应该发送新的 PING
      vi.advanceTimersByTime(30000);
      vi.runOnlyPendingTimers();
      const newSentCount = MockWebSocket.instances[0].sentMessages.length;

      expect(newSentCount).toBe(initialSentCount);
    });
  });

  describe("自动重连", () => {
    beforeEach(() => {
      // 额外清理，确保这个测试套件开始时是干净的
      MockWebSocket.clear();
      vi.useFakeTimers();
    });

    afterEach(() => {
      // 清理所有待处理的定时器，避免恢复真实定时器时立即执行
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
      // 清理后也确保清除实例
      MockWebSocket.clear();
    });

    it("应该在非正常关闭时尝试重连", () => {
      const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      // 模拟非正常关闭
      MockWebSocket.instances[0].close(1006, "Abnormal closure");

      // 前进到重连时间（1 秒后）并执行定时器
      vi.advanceTimersByTime(1000);
      vi.runOnlyPendingTimers();

      // 应该创建了新的 WebSocket 实例（重连）
      expect(MockWebSocket.instances.length).toBe(2);

      consoleLogSpy.mockRestore();
    });

    it("应该使用指数退避策略", () => {
      const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});

      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      // 第一次断开
      MockWebSocket.instances[0].close(1006, "Connection lost");

      // 前进到第一次重连时间（1 秒）
      vi.advanceTimersByTime(1000);
      vi.runOnlyPendingTimers();
      // 检查是否创建了新实例并连接
      if (MockWebSocket.instances.length > 1) {
        MockWebSocket.instances[1].connect();
      }

      // 第一次重连也失败
      MockWebSocket.instances[1].close(1006, "Connection lost");

      // 前进到第二次重连时间（需要 2 秒）
      vi.advanceTimersByTime(1000);
      vi.runOnlyPendingTimers();
      expect(MockWebSocket.instances.length).toBe(2); // 还没到重连时间

      // 再前进 1 秒（总共 2 秒）
      vi.advanceTimersByTime(1000);
      vi.runOnlyPendingTimers();
      expect(MockWebSocket.instances.length).toBe(3); // 应该重连了

      consoleLogSpy.mockRestore();
    });

    it("应该在达到最大重连次数后停止", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      // 尝试 5 次重连
      for (let i = 0; i < 5; i++) {
        // 断开
        const instanceIndex = MockWebSocket.instances.length - 1;
        MockWebSocket.instances[instanceIndex].close(1006, "Connection lost");

        // 前进到重连时间并执行定时器
        vi.advanceTimersByTime(1000 * Math.pow(2, i));
        vi.runOnlyPendingTimers();
        // 连接新创建的实例（如果有）
        if (MockWebSocket.instances.length > instanceIndex) {
          MockWebSocket.instances[MockWebSocket.instances.length - 1].connect();
        }
      }

      // 应该有 1 个初始连接 + 5 次重连 = 6 个实例
      expect(MockWebSocket.instances.length).toBe(6);

      // 再断开一次
      MockWebSocket.instances[5].close(1006, "Connection lost");

      // 前进很长时间，不应该有新的重连
      vi.advanceTimersByTime(100000);
      vi.runOnlyPendingTimers();

      expect(MockWebSocket.instances.length).toBe(6);
    });

    it("正常关闭不应该触发重连", () => {
      const service = new WebSocketService("ws://localhost:8000/ws");

      service.connect();
      MockWebSocket.instances[0].connect();

      // 正常关闭
      service.disconnect();

      // 前进很长时间并执行所有待处理的定时器
      vi.advanceTimersByTime(100000);
      vi.runOnlyPendingTimers();

      // 应该只有 1 个实例（没有重连）
      expect(MockWebSocket.instances.length).toBe(1);
    });
  });
});
