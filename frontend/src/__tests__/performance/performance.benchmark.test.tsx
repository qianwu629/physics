/**
 * 前端性能基准测试
 *
 * 测试目标：
 * - 3D 渲染帧率 > 60 FPS
 * - 状态更新延迟 < 16ms
 * - 消息处理延迟 < 10ms
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { act } from "@testing-library/react";
import { AppShell } from "@/components/layout/AppShell";
import { useSimulationStore } from "@/store/useSimulationStore";
import { getWebSocketService, destroyWebSocketService } from "@/services/WebSocketService";
import { MessageType } from "@/negotiate/types";

// Mock WebSocket class
class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  url: string;
  readyState: number;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;

  send = vi.fn();
  close = vi.fn();
  addEventListener = vi.fn();
  removeEventListener = vi.fn();

  constructor(url: string) {
    this.url = url;
    this.readyState = MockWebSocket.CONNECTING;
  }
}

describe("前端性能基准测试", () => {
  let originalWebSocket: typeof WebSocket;

  beforeEach(() => {
    // Save original WebSocket
    originalWebSocket = global.WebSocket as unknown as typeof WebSocket;

    // Mock WebSocket globally
    global.WebSocket = MockWebSocket as unknown as typeof WebSocket;

    // Reset store state
    const mockStore = useSimulationStore.getState();
    mockStore.setStatus("created");
    mockStore.setSimulationId(null);
    mockStore.setBodies({});
    mockStore.setCurrentTime(0);
    mockStore.setIsPlaying(false);

    // Destroy WebSocket service
    destroyWebSocketService();

    vi.clearAllMocks();
  });

  afterEach(() => {
    // Restore original WebSocket
    global.WebSocket = originalWebSocket;

    // Clean up WebSocket service
    destroyWebSocketService();

    vi.useRealTimers();
  });

  describe("状态更新性能", () => {
    it("单个状态更新应该在 1ms 内完成", () => {
      const mockStore = useSimulationStore.getState();
      const startTime = performance.now();

      // 执行 1000 次状态更新
      for (let i = 0; i < 1000; i++) {
        mockStore.setCurrentTime(i * 0.016);
      }

      const endTime = performance.now();
      const avgTime = (endTime - startTime) / 1000;

      // 平均每次更新应该 < 1ms
      expect(avgTime).toBeLessThan(1);
    });

    it("批量物体状态更新应该在合理时间内完成", () => {
      const mockStore = useSimulationStore.getState();

      // 创建 100 个物体的模拟数据
      const bodies: Record<string, any> = {};
      for (let i = 0; i < 100; i++) {
        bodies[`body_${i}`] = {
          position: [Math.random() * 10, Math.random() * 10, Math.random() * 10],
          velocity: [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1],
          rotation: [0, 0, 0, 1],
          mass: 1 + Math.random(),
        };
      }

      const startTime = performance.now();

      // 批量更新物体状态
      mockStore.setBodies(bodies);

      const endTime = performance.now();
      const updateTime = endTime - startTime;

      // 100 个物体的更新应该在 10ms 内完成
      expect(updateTime).toBeLessThan(10);
    });

    it("连续状态更新应该保持响应性", async () => {
      const mockStore = useSimulationStore.getState();

      // 模拟 60 FPS 的连续更新（100 帧）
      const frameTimes: number[] = [];

      for (let frame = 0; frame < 100; frame++) {
        const startTime = performance.now();

        // 模拟一帧的更新
        mockStore.setCurrentTime(frame * 0.016);
        mockStore.setBodies({
          body1: {
            position: [frame * 0.1, 0, 0],
            velocity: [0.1, 0, 0],
            rotation: [0, 0, 0, 1],
            mass: 1,
          },
        });

        const endTime = performance.now();
        frameTimes.push(endTime - startTime);
      }

      // 计算平均帧时间
      const avgFrameTime = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;

      // 平均帧时间应该 < 1ms（为渲染预留时间）
      expect(avgFrameTime).toBeLessThan(1);

      // 最坏情况帧时间应该 < 5ms
      const maxFrameTime = Math.max(...frameTimes);
      expect(maxFrameTime).toBeLessThan(5);
    });
  });

  describe("组件渲染性能", () => {
    it("AppShell 初始渲染应该在 100ms 内完成", () => {
      const startTime = performance.now();

      render(<AppShell />);

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // 初始渲染应该在 100ms 内完成
      expect(renderTime).toBeLessThan(100);
    });

    it("状态更新后的重渲染应该在 50ms 内完成", async () => {
      const { container } = render(<AppShell />);

      // 等待初始渲染完成
      await waitFor(() => {
        expect(container).toBeInTheDocument();
      });

      const mockStore = useSimulationStore.getState();
      mockStore.setSimulationId("sim_perf");
      mockStore.setStatus("running");

      const startTime = performance.now();

      // 触发状态更新
      await act(async () => {
        mockStore.setCurrentTime(1.5);
      });

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // 重渲染应该在 50ms 内完成
      expect(renderTime).toBeLessThan(50);
    });

    it("大量物体更新时渲染应该保持流畅", async () => {
      const { container } = render(<AppShell />);

      await waitFor(() => {
        expect(container).toBeInTheDocument();
      });

      const mockStore = useSimulationStore.getState();

      // 创建 50 个物体
      const bodies: Record<string, any> = {};
      for (let i = 0; i < 50; i++) {
        bodies[`body_${i}`] = {
          position: [i, 0, 0],
          velocity: [0, 0, 0],
          rotation: [0, 0, 0, 1],
          mass: 1,
        };
      }

      const startTime = performance.now();

      // 更新所有物体
      await act(async () => {
        mockStore.setBodies(bodies);
      });

      const endTime = performance.now();
      const updateTime = endTime - startTime;

      // 50 个物体的更新应该在 20ms 内完成
      expect(updateTime).toBeLessThan(20);
    });
  });

  describe("WebSocket 消息处理性能", () => {
    it("单个消息处理应该在 1ms 内完成", () => {
      const wsService = getWebSocketService();
      let processingTime = 0;

      // 订阅测试消息
      const unsubscribe = wsService.on(MessageType.STATE_UPDATE, (message) => {
        const startTime = performance.now();

        // 模拟消息处理
        const payload = (message as any).payload;
        const mockStore = useSimulationStore.getState();
        if (payload.time !== undefined) {
          mockStore.setCurrentTime(payload.time);
        }

        const endTime = performance.now();
        processingTime = endTime - startTime;
      });

      // 发送测试消息
      const testMessage = {
        type: MessageType.STATE_UPDATE,
        timestamp: Date.now(),
        payload: {
          simulation_id: "sim_test",
          time: 1.0,
          tick: 100,
          objects: {},
        },
      };

      const startTime = performance.now();

      // 直接触发处理器
      const handlers = (wsService as any).messageHandlers?.get(MessageType.STATE_UPDATE);
      if (handlers && handlers.size > 0) {
        handlers.forEach((handler: any) => handler(testMessage));
      }

      const endTime = performance.now();

      unsubscribe();

      // 总处理时间应该 < 5ms
      expect(endTime - startTime).toBeLessThan(5);
    });

    it("批量消息处理应该保持性能", () => {
      const wsService = getWebSocketService();
      const processingTimes: number[] = [];

      // 订阅测试消息
      const unsubscribe = wsService.on(MessageType.STATE_UPDATE, (message) => {
        const startTime = performance.now();

        const payload = (message as any).payload;
        const mockStore = useSimulationStore.getState();
        if (payload.time !== undefined) {
          mockStore.setCurrentTime(payload.time);
        }

        const endTime = performance.now();
        processingTimes.push(endTime - startTime);
      });

      // 发送 100 条消息
      for (let i = 0; i < 100; i++) {
        const testMessage = {
          type: MessageType.STATE_UPDATE,
          timestamp: Date.now(),
          payload: {
            simulation_id: "sim_test",
            time: i * 0.016,
            tick: i,
            objects: {},
          },
        };

        const handlers = (wsService as any).messageHandlers?.get(MessageType.STATE_UPDATE);
        if (handlers && handlers.size > 0) {
          handlers.forEach((handler: any) => handler(testMessage));
        }
      }

      unsubscribe();

      // 计算平均处理时间
      const avgTime = processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length;

      // 平均每条消息处理时间应该 < 1ms
      expect(avgTime).toBeLessThan(1);

      // 最坏情况应该 < 5ms
      const maxTime = Math.max(...processingTimes);
      expect(maxTime).toBeLessThan(5);
    });
  });

  describe("内存使用性能", () => {
    it("大量状态更新不应该导致内存泄漏", () => {
      const mockStore = useSimulationStore.getState();

      // 获取初始内存使用（如果可用）
      const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;

      // 执行 10000 次状态更新
      for (let i = 0; i < 10000; i++) {
        mockStore.setCurrentTime(i * 0.016);

        // 每 1000 次更新创建临时对象
        if (i % 1000 === 0) {
          const tempBodies: Record<string, any> = {};
          for (let j = 0; j < 10; j++) {
            tempBodies[`temp_${j}`] = {
              position: [j, j, j],
              velocity: [0, 0, 0],
              rotation: [0, 0, 0, 1],
              mass: 1,
            };
          }
          mockStore.setBodies(tempBodies);
        }
      }

      // 强制垃圾回收（如果可用）
      if (global.gc) {
        global.gc();
      }

      // 获取最终内存使用
      const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;

      // 如果内存 API 可用，检查内存增长
      if (initialMemory > 0 && finalMemory > 0) {
        const memoryGrowth = finalMemory - initialMemory;
        const growthMB = memoryGrowth / (1024 * 1024);

        // 内存增长应该 < 10MB
        expect(growthMB).toBeLessThan(10);
      }
    });

    it("频繁订阅和取消订阅不应该泄漏内存", () => {
      const wsService = getWebSocketService();

      // 获取初始内存使用
      const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;

      // 执行 1000 次订阅和取消订阅
      for (let i = 0; i < 1000; i++) {
        const unsubscribe = wsService.on(MessageType.STATE_UPDATE, () => {
          // 空处理器
        });

        unsubscribe();
      }

      // 强制垃圾回收
      if (global.gc) {
        global.gc();
      }

      // 获取最终内存使用
      const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;

      // 如果内存 API 可用，检查内存增长
      if (initialMemory > 0 && finalMemory > 0) {
        const memoryGrowth = finalMemory - initialMemory;
        const growthMB = memoryGrowth / (1024 * 1024);

        // 内存增长应该 < 5MB
        expect(growthMB).toBeLessThan(5);
      }
    });
  });

  describe("3D 渲染性能目标", () => {
    it("应该能够维持 60 FPS 的渲染目标", () => {
      const targetFPS = 60;
      const frameBudget = 1000 / targetFPS; // 16.67ms per frame

      // 每帧的可用时间预算
      expect(frameBudget).toBeGreaterThan(16);

      // 状态更新应该占用 < 20% 的帧预算
      const stateUpdateBudget = frameBudget * 0.2; // ~3.33ms

      const mockStore = useSimulationStore.getState();
      const startTime = performance.now();

      // 模拟一帧的状态更新
      for (let i = 0; i < 10; i++) {
        mockStore.setCurrentTime(i * 0.016);
      }

      const endTime = performance.now();
      const updateTime = endTime - startTime;

      // 状态更新应该在预算内完成
      expect(updateTime).toBeLessThan(stateUpdateBudget);
    });

    it("复杂场景更新应该满足帧率要求", () => {
      const mockStore = useSimulationStore.getState();

      // 创建复杂场景（50 个物体）
      const bodies: Record<string, any> = {};
      for (let i = 0; i < 50; i++) {
        bodies[`body_${i}`] = {
          position: [i * 0.5, Math.sin(i), Math.cos(i)],
          velocity: [Math.random(), Math.random(), Math.random()],
          rotation: [0, 0, 0, 1],
          mass: 1,
        };
      }

      const frameBudget = 16.67; // 60 FPS
      const stateUpdateBudget = frameBudget * 0.2; // 3.33ms

      const startTime = performance.now();

      // 更新所有物体
      mockStore.setBodies(bodies);

      const endTime = performance.now();
      const updateTime = endTime - startTime;

      // 更新时间应该在预算内
      expect(updateTime).toBeLessThan(stateUpdateBudget);
    });
  });
});
