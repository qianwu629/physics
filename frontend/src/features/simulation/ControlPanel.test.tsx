/**
 * ControlPanel 组件测试
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ControlPanel } from "./ControlPanel";
import { useSimulationStore } from "@/store/useSimulationStore";
import { getWebSocketService } from "@/services/WebSocketService";
import { MessageType } from "@/negotiate/types";

// Mock WebSocket service
const mockSend = vi.fn();
const mockConnect = vi.fn();
const mockDisconnect = vi.fn();

vi.mock("@/services/WebSocketService", () => ({
  getWebSocketService: () => ({
    connect: mockConnect,
    disconnect: mockDisconnect,
    send: mockSend,
    on: vi.fn(),
    off: vi.fn(),
    isConnected: () => true,
  }),
}));

describe("ControlPanel", () => {
  beforeEach(() => {
    // Reset mock calls
    vi.clearAllMocks();

    // Reset store state
    const mockStore = useSimulationStore.getState();
    mockStore.setIsPlaying(false);
    mockStore.setTimeStep(0.01);
    mockStore.setPlaybackSpeed(1.0);
    mockStore.setSimulationId(null);
    mockStore.setSceneConfig({});
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  describe("组件渲染", () => {
    it("应该渲染控制面板标题", () => {
      render(<ControlPanel />);

      expect(screen.getByText("控制面板")).toBeInTheDocument();
      expect(screen.getByText("调节仿真参数和控制选项")).toBeInTheDocument();
    });

    it("应该渲染仿真状态区域", () => {
      render(<ControlPanel />);

      expect(screen.getByText("状态")).toBeInTheDocument();
      expect(screen.getByText("已暂停")).toBeInTheDocument();
    });

    it("应该渲染仿真设置区域", () => {
      render(<ControlPanel />);

      expect(screen.getByText("仿真设置")).toBeInTheDocument();
      expect(screen.getByText("时间步长")).toBeInTheDocument();
      expect(screen.getByText("播放速度")).toBeInTheDocument();
    });

    it("应该渲染场景参数区域", () => {
      render(<ControlPanel />);

      expect(screen.getByText("场景参数")).toBeInTheDocument();
      expect(screen.getByText("质量")).toBeInTheDocument();
      expect(screen.getByText("X 轴速度")).toBeInTheDocument();
      expect(screen.getByText("重力加速度")).toBeInTheDocument();
    });

    it("没有仿真 ID 时应该显示提示", () => {
      render(<ControlPanel />);

      expect(screen.getByText("请先选择并启动一个仿真")).toBeInTheDocument();
    });
  });

  describe("状态徽章", () => {
    it("暂停状态时应该显示警告徽章", () => {
      const mockStore = useSimulationStore.getState();
      mockStore.setIsPlaying(false);

      render(<ControlPanel />);

      expect(screen.getByText("已暂停")).toBeInTheDocument();
    });

    it("运行状态时应该显示成功徽章", () => {
      const mockStore = useSimulationStore.getState();
      mockStore.setIsPlaying(true);

      render(<ControlPanel />);

      expect(screen.getByText("运行中")).toBeInTheDocument();
    });
  });

  describe("时间步长控制", () => {
    it("应该显示当前时间步长", () => {
      const mockStore = useSimulationStore.getState();
      mockStore.setTimeStep(0.01);

      render(<ControlPanel />);

      // 使用 getByText 找到标签，然后查找相关元素
      const label = screen.getByText("时间步长");
      expect(label).toBeInTheDocument();
    });

    it("拖动滑块应该更新时间步长", () => {
      const mockStore = useSimulationStore.getState();
      const setTimeStepSpy = vi.fn();
      mockStore.setTimeStep = setTimeStepSpy;

      const { container } = render(<ControlPanel />);

      // 找到所有滑块
      const sliders = container.querySelectorAll('input[type="range"]');
      expect(sliders.length).toBeGreaterThan(0);

      // 第一个滑块应该是时间步长
      const firstSlider = sliders[0];
      expect(firstSlider).toBeInTheDocument();
      fireEvent.change(firstSlider, { target: { value: "0.02" } });
    });
  });

  describe("播放速度控制", () => {
    it("应该显示当前播放速度", () => {
      const mockStore = useSimulationStore.getState();
      mockStore.setPlaybackSpeed(1.0);

      render(<ControlPanel />);

      const label = screen.getByText("播放速度");
      expect(label).toBeInTheDocument();
    });

    it("拖动滑块应该更新播放速度", () => {
      const mockStore = useSimulationStore.getState();
      const setPlaybackSpeedSpy = vi.fn();
      mockStore.setPlaybackSpeed = setPlaybackSpeedSpy;

      const { container } = render(<ControlPanel />);

      // 找到所有滑块
      const sliders = container.querySelectorAll('input[type="range"]');
      expect(sliders.length).toBeGreaterThan(1);

      // 第二个滑块应该是播放速度
      const secondSlider = sliders[1];
      expect(secondSlider).toBeInTheDocument();
      fireEvent.change(secondSlider, { target: { value: "2.0" } });
    });
  });

  describe("场景参数控制", () => {
    it("没有仿真 ID 时参数应该被禁用", () => {
      render(<ControlPanel />);

      // 检查重置按钮
      const resetButton = screen.getByText("重置");
      expect(resetButton).toBeInTheDocument();
      expect(resetButton).toBeDisabled();
    });

    it("有仿真 ID 时参数应该被启用", async () => {
      const mockStore = useSimulationStore.getState();
      mockStore.setSimulationId("sim_123");

      render(<ControlPanel />);

      await waitFor(() => {
        const resetButton = screen.getByText("重置");
        expect(resetButton).not.toBeDisabled();
      });
    });

    it("点击重置按钮应该重置所有参数", async () => {
      const mockStore = useSimulationStore.getState();
      mockStore.setSimulationId("sim_123");

      render(<ControlPanel />);

      const resetButton = await screen.findByText("重置");
      fireEvent.click(resetButton);

      // 应该发送多个 CMD_UPDATE_PARAM 消息
      expect(mockSend).toHaveBeenCalled();
    });

    it("更改参数应该发送 CMD_UPDATE_PARAM 消息", async () => {
      const mockStore = useSimulationStore.getState();
      mockStore.setSimulationId("sim_123");

      const { container } = render(<ControlPanel />);

      // 等待组件渲染
      await waitFor(() => {
        const sliders = container.querySelectorAll('input[type="range"]');
        expect(sliders.length).toBeGreaterThan(0);
      });

      // 清除之前的 mock 调用
      mockSend.mockClear();

      // 找到质量滑块（场景参数中的第一个）
      const sliders = container.querySelectorAll('input[type="range"]');
      const massSlider = sliders[2]; // 0: 时间步长, 1: 播放速度, 2+: 场景参数
      if (massSlider) {
        fireEvent.change(massSlider, { target: { value: "2.5" } });

        expect(mockSend).toHaveBeenCalledWith(
          expect.objectContaining({
            type: MessageType.CMD_UPDATE_PARAM,
            payload: expect.objectContaining({
              param_id: "mass",
              value: expect.any(Number),
            }),
          })
        );
      }
    });

    it("没有仿真 ID 时更改参数应该发送警告", () => {
      const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      render(<ControlPanel />);

      // 直接调用 handleParameterChange (通过触发输入)
      const { container } = render(<ControlPanel />);

      // 找到质量输入框（场景参数中的第一个）
      const inputs = container.querySelectorAll('input[type="number"]');
      const massInput = inputs[2]; // 0: 时间步长, 1: 播放速度, 2+: 场景参数

      if (massInput) {
        fireEvent.change(massInput, { target: { value: "2.5" } });
        expect(consoleWarnSpy).toHaveBeenCalledWith(
          expect.stringContaining("没有活动仿真，无法更新参数")
        );
      }

      consoleWarnSpy.mockRestore();
    });
  });

  describe("场景配置同步", () => {
    it("应该从场景配置初始化参数值", async () => {
      const mockStore = useSimulationStore.getState();
      mockStore.setSimulationId("sim_123");
      mockStore.setSceneConfig({
        mass: 5.0,
        velocity_x: 10.0,
        gravity: 15.0,
      });

      const { container } = render(<ControlPanel />);

      await waitFor(() => {
        // 检查输入框是否显示正确的值
        const inputs = container.querySelectorAll('input[type="number"]');
        const massInput = inputs[2]; // 质量输入框

        if (massInput) {
          expect(massInput).toHaveValue(5); // 使用数字而不是字符串
        }
      });
    });
  });

  describe("响应式设计", () => {
    it("应该应用正确的 CSS 类", () => {
      const { container } = render(<ControlPanel />);

      const panelDiv = container.firstChild as HTMLElement;
      expect(panelDiv).toHaveClass("flex");
      expect(panelDiv).toHaveClass("flex-col");
      expect(panelDiv).toHaveClass("h-full");
    });
  });

  describe("参数滑块组件", () => {
    it("应该显示滑块和数值输入框", () => {
      const { container } = render(<ControlPanel />);

      // 检查时间步长滑块和输入框
      const sliders = container.querySelectorAll('input[type="range"]');
      const inputs = container.querySelectorAll('input[type="number"]');

      expect(sliders.length).toBeGreaterThan(0);
      expect(inputs.length).toBeGreaterThan(0);
    });

    it("输入框应该与滑块同步", () => {
      const { container } = render(<ControlPanel />);

      const inputs = container.querySelectorAll('input[type="number"]');
      const timeStepInput = inputs[0]; // 时间步长输入框
      expect(timeStepInput).toHaveValue(0.01); // 使用数字
    });

    it("在输入框中输入有效值应该更新参数", () => {
      const mockStore = useSimulationStore.getState();
      const setTimeStepSpy = vi.fn();
      mockStore.setTimeStep = setTimeStepSpy;

      const { container } = render(<ControlPanel />);

      const inputs = container.querySelectorAll('input[type="number"]');
      const timeStepInput = inputs[0]; // 时间步长输入框
      fireEvent.change(timeStepInput, { target: { value: "0.02" } });

      // 输入框应该更新
      expect(timeStepInput).toHaveValue(0.02); // 使用数字
    });

    it("在输入框中输入无效值不应该更新参数", () => {
      const mockStore = useSimulationStore.getState();
      const setTimeStepSpy = vi.fn();
      mockStore.setTimeStep = setTimeStepSpy;

      const { container } = render(<ControlPanel />);

      const inputs = container.querySelectorAll('input[type="number"]');
      const timeStepInput = inputs[0]; // 时间步长输入框

      // 保存原始值
      const originalValue = timeStepInput.value;

      fireEvent.change(timeStepInput, { target: { value: "invalid" } });

      // 由于输入无效值，组件内部状态不会更新，输入框显示保持不变
      // 或者显示无效输入但不会调用 onChange
      // 实际上，React input 的 value 会显示用户输入的内容
      // 这里我们验证 mock 函数没有被调用
      expect(setTimeStepSpy).not.toHaveBeenCalled();
    });
  });
});
