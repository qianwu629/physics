/**
 * 测试工具函数
 */

import { render, RenderOptions } from "@testing-library/react";
import { ReactElement } from "react";

// 创建自定义 render 函数，可以添加全局 Provider
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) {
  // 这里可以添加全局 Provider，如 ThemeProvider, StoreProvider 等
  return render(ui, options);
}

// Mock WebSocket
export class MockWebSocket {
  static instances: MockWebSocket[] = [];
  url: string;
  readyState: number = 0; // CONNECTING
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  sentMessages: any[] = [];

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
    // 模拟异步连接
    setTimeout(() => {
      this.readyState = 1; // OPEN
      this.onopen?.(new Event("open"));
    }, 0);
  }

  send(data: string) {
    this.sentMessages.push(JSON.parse(data));
  }

  close() {
    this.readyState = 3; // CLOSED
    this.onclose?.(new CloseEvent("close"));
  }

  // 模拟服务端推送消息
  static mockServerMessage(message: any, index = 0) {
    const ws = MockWebSocket.instances[index];
    if (ws && ws.onmessage) {
      ws.onmessage(
        new MessageEvent("message", {
          data: JSON.stringify(message),
        })
      );
    }
  }

  static clear() {
    MockWebSocket.instances = [];
  }
}

// 重置所有 mocks
beforeEach(() => {
  MockWebSocket.clear();
});

// Mock Zustand store
export function createMockStore(initialState?: {
  status?: string;
  simulationId?: string | null;
  sceneId?: string | null;
  currentTime?: number;
  bodies?: Record<string, any>;
  connected?: boolean;
  isPlaying?: boolean;
}) {
  return {
    status: initialState?.status || "idle",
    simulationId: initialState?.simulationId || null,
    sceneId: initialState?.sceneId || null,
    currentTime: initialState?.currentTime || 0,
    bodies: initialState?.bodies || {},
    connected: initialState?.connected || false,
    isPlaying: initialState?.isPlaying || false,
    timeStep: 0.01,
    playbackSpeed: 1.0,
    setStatus: vi.fn(),
    setSimulationId: vi.fn(),
    setSceneId: vi.fn(),
    setCurrentTime: vi.fn(),
    setBodies: vi.fn(),
    setConnected: vi.fn(),
    setIsPlaying: vi.fn(),
    reset: vi.fn(),
  };
}

// 示例测试数据
export const mockBodyState = {
  id: "body_1",
  type: "sphere" as const,
  position: [1.5, 0.0, 4.5] as [number, number, number],
  velocity: [1.5, 0.0, 0.0] as [number, number, number],
  rotation: [0.0, 0.0, 0.0, 1.0] as [number, number, number, number],
  mass: 1.0,
  color: "#6366f1",
};

export const mockSimulationState = {
  tick: 1000,
  time: 1.0,
  bodies: {
    body_1: mockBodyState,
  },
};

export const mockWebSocketMessage = {
  type: "STATE_UPDATE",
  timestamp: Date.now(),
  payload: mockSimulationState,
};
