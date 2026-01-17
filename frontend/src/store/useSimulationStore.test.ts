/**
 * useSimulationStore 单元测试
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { useSimulationStore } from "./useSimulationStore";
import { SimulationStatus } from "@/negotiate/types";
import { mockBodyState, mockSimulationState } from "@/tests/test-utils";

describe("useSimulationStore", () => {
  beforeEach(() => {
    // 每个测试前重置 store
    useSimulationStore.getState().reset();
  });

  describe("初始状态", () => {
    it("应该有正确的初始值", () => {
      const state = useSimulationStore.getState();

      expect(state.status).toBe(SimulationStatus.CREATED);
      expect(state.simulationId).toBeNull();
      expect(state.sceneId).toBeNull();
      expect(state.currentScene).toBeNull();
      expect(state.sceneConfig).toEqual({});
      expect(state.currentTime).toBe(0);
      expect(state.bodies).toEqual({});
      expect(state.connected).toBe(false);
      expect(state.connecting).toBe(false);
      expect(state.error).toBeNull();
      expect(state.selectedSceneId).toBeNull();
      expect(state.isPlaying).toBe(false);
      expect(state.timeStep).toBe(0.01);
      expect(state.playbackSpeed).toBe(1.0);
    });
  });

  describe("状态更新 - setStatus", () => {
    it("应该正确更新仿真状态", () => {
      const { setStatus } = useSimulationStore.getState();

      setStatus(SimulationStatus.RUNNING);
      expect(useSimulationStore.getState().status).toBe(SimulationStatus.RUNNING);

      setStatus(SimulationStatus.PAUSED);
      expect(useSimulationStore.getState().status).toBe(SimulationStatus.PAUSED);
    });
  });

  describe("状态更新 - setSimulationId", () => {
    it("应该正确设置仿真 ID", () => {
      const { setSimulationId } = useSimulationStore.getState();

      setSimulationId("sim_123");
      expect(useSimulationStore.getState().simulationId).toBe("sim_123");

      setSimulationId(null);
      expect(useSimulationStore.getState().simulationId).toBeNull();
    });
  });

  describe("状态更新 - setSceneId", () => {
    it("应该正确设置场景 ID", () => {
      const { setSceneId } = useSimulationStore.getState();

      setSceneId("uniform_motion_basic");
      expect(useSimulationStore.getState().sceneId).toBe("uniform_motion_basic");
    });
  });

  describe("状态更新 - setCurrentTime", () => {
    it("应该正确更新当前时间", () => {
      const { setCurrentTime } = useSimulationStore.getState();

      setCurrentTime(1.5);
      expect(useSimulationStore.getState().currentTime).toBe(1.5);

      setCurrentTime(0);
      expect(useSimulationStore.getState().currentTime).toBe(0);
    });
  });

  describe("状态更新 - setBodies", () => {
    it("应该正确设置所有物体", () => {
      const { setBodies } = useSimulationStore.getState();

      setBodies({
        body_1: mockBodyState,
      });

      expect(useSimulationStore.getState().bodies).toEqual({
        body_1: mockBodyState,
      });
    });

    it("应该替换之前的物体状态", () => {
      const { setBodies } = useSimulationStore.getState();

      setBodies({
        body_1: mockBodyState,
      });

      const newBodyState = { ...mockBodyState, id: "body_2", position: [2, 0, 0] };
      setBodies({
        body_2: newBodyState,
      });

      expect(useSimulationStore.getState().bodies).toEqual({
        body_2: newBodyState,
      });
    });
  });

  describe("状态更新 - updateBody", () => {
    it("应该正确更新单个物体状态", () => {
      const { setBodies, updateBody } = useSimulationStore.getState();

      // 先设置初始状态
      setBodies({
        body_1: mockBodyState,
      });

      // 更新物体位置
      const updatedState = {
        ...mockBodyState,
        position: [3.0, 1.0, 2.0],
      };
      updateBody("body_1", updatedState);

      expect(useSimulationStore.getState().bodies["body_1"]).toEqual(
        updatedState
      );
    });

    it("应该添加新物体如果不存在", () => {
      const { updateBody } = useSimulationStore.getState();

      updateBody("body_2", mockBodyState);

      expect(useSimulationStore.getState().bodies["body_2"]).toEqual(
        mockBodyState
      );
    });

    it("应该保留其他物体的状态", () => {
      const { setBodies, updateBody } = useSimulationStore.getState();

      const body1 = { ...mockBodyState, id: "body_1" };
      const body2 = { ...mockBodyState, id: "body_2", position: [1, 0, 0] };

      setBodies({
        body_1: body1,
        body_2: body2,
      });

      // 更新 body_1
      updateBody("body_1", { ...body1, position: [5, 0, 0] });

      const state = useSimulationStore.getState();
      expect(state.bodies["body_1"].position).toEqual([5, 0, 0]);
      expect(state.bodies["body_2"].position).toEqual([1, 0, 0]);
    });
  });

  describe("状态更新 - setConnected", () => {
    it("应该正确更新连接状态", () => {
      const { setConnected } = useSimulationStore.getState();

      setConnected(true);
      expect(useSimulationStore.getState().connected).toBe(true);

      setConnected(false);
      expect(useSimulationStore.getState().connected).toBe(false);
    });
  });

  describe("状态更新 - setIsPlaying", () => {
    it("应该正确更新播放状态", () => {
      const { setIsPlaying } = useSimulationStore.getState();

      setIsPlaying(true);
      expect(useSimulationStore.getState().isPlaying).toBe(true);

      setIsPlaying(false);
      expect(useSimulationStore.getState().isPlaying).toBe(false);
    });
  });

  describe("状态更新 - setTimeStep", () => {
    it("应该正确更新时间步长", () => {
      const { setTimeStep } = useSimulationStore.getState();

      setTimeStep(0.02);
      expect(useSimulationStore.getState().timeStep).toBe(0.02);

      setTimeStep(0.001);
      expect(useSimulationStore.getState().timeStep).toBe(0.001);
    });
  });

  describe("状态更新 - setPlaybackSpeed", () => {
    it("应该正确更新播放速度", () => {
      const { setPlaybackSpeed } = useSimulationStore.getState();

      setPlaybackSpeed(2.0);
      expect(useSimulationStore.getState().playbackSpeed).toBe(2.0);

      setPlaybackSpeed(0.5);
      expect(useSimulationStore.getState().playbackSpeed).toBe(0.5);
    });
  });

  describe("状态更新 - setError", () => {
    it("应该正确设置错误消息", () => {
      const { setError } = useSimulationStore.getState();

      setError("Connection failed");
      expect(useSimulationStore.getState().error).toBe("Connection failed");

      setError(null);
      expect(useSimulationStore.getState().error).toBeNull();
    });
  });

  describe("状态更新 - setSelectedSceneId", () => {
    it("应该正确设置选中的场景 ID", () => {
      const { setSelectedSceneId } = useSimulationStore.getState();

      setSelectedSceneId("projectile_motion_basic");
      expect(useSimulationStore.getState().selectedSceneId).toBe(
        "projectile_motion_basic"
      );
    });
  });

  describe("状态更新 - setCurrentScene", () => {
    it("应该正确设置当前场景", () => {
      const { setCurrentScene } = useSimulationStore.getState();

      const mockScene = {
        scene_id: "test_scene",
        name: "测试场景",
        category: "test",
        description: "测试描述",
      };

      setCurrentScene(mockScene);
      expect(useSimulationStore.getState().currentScene).toEqual(mockScene);
    });
  });

  describe("状态更新 - setSceneConfig", () => {
    it("应该正确设置场景配置", () => {
      const { setSceneConfig } = useSimulationStore.getState();

      const config = { mass: 1.0, velocity: [2, 0, 0] };
      setSceneConfig(config);
      expect(useSimulationStore.getState().sceneConfig).toEqual(config);
    });
  });

  describe("状态更新 - setConnecting", () => {
    it("应该正确更新连接中状态", () => {
      const { setConnecting } = useSimulationStore.getState();

      setConnecting(true);
      expect(useSimulationStore.getState().connecting).toBe(true);

      setConnecting(false);
      expect(useSimulationStore.getState().connecting).toBe(false);
    });
  });

  describe("重置功能", () => {
    it("应该重置所有状态到初始值", () => {
      const store = useSimulationStore.getState();

      // 设置各种状态
      store.setStatus(SimulationStatus.RUNNING);
      store.setSimulationId("sim_123");
      store.setSceneId("test_scene");
      store.setCurrentTime(5.0);
      store.setBodies({ body_1: mockBodyState });
      store.setConnected(true);
      store.setError("Test error");
      store.setIsPlaying(true);

      // 重置
      store.reset();

      const state = useSimulationStore.getState();
      expect(state.status).toBe(SimulationStatus.CREATED);
      expect(state.simulationId).toBeNull();
      expect(state.sceneId).toBeNull();
      expect(state.currentTime).toBe(0);
      expect(state.bodies).toEqual({});
      expect(state.connected).toBe(false);
      expect(state.error).toBeNull();
      expect(state.isPlaying).toBe(false);
    });
  });

  describe("复杂场景测试", () => {
    it("应该正确处理完整的仿真流程", () => {
      // 1. 选择场景
      useSimulationStore.getState().setSelectedSceneId("uniform_motion_basic");
      expect(useSimulationStore.getState().selectedSceneId).toBe(
        "uniform_motion_basic"
      );

      // 2. 创建仿真
      useSimulationStore.getState().setSimulationId("sim_123");
      useSimulationStore.getState().setSceneId("uniform_motion_basic");
      useSimulationStore.getState().setStatus(SimulationStatus.CREATED);
      expect(useSimulationStore.getState().simulationId).toBe("sim_123");
      expect(useSimulationStore.getState().status).toBe(
        SimulationStatus.CREATED
      );

      // 3. 连接 WebSocket
      useSimulationStore.getState().setConnecting(true);
      useSimulationStore.getState().setConnected(true);
      useSimulationStore.getState().setConnecting(false);
      expect(useSimulationStore.getState().connected).toBe(true);
      expect(useSimulationStore.getState().connecting).toBe(false);

      // 4. 开始仿真
      useSimulationStore.getState().setIsPlaying(true);
      useSimulationStore.getState().setStatus(SimulationStatus.RUNNING);
      expect(useSimulationStore.getState().isPlaying).toBe(true);
      expect(useSimulationStore.getState().status).toBe(
        SimulationStatus.RUNNING
      );

      // 5. 接收状态更新
      useSimulationStore.getState().setCurrentTime(1.0);
      useSimulationStore.getState().setBodies({
        body_1: mockBodyState,
      });
      expect(useSimulationStore.getState().currentTime).toBe(1.0);
      expect(useSimulationStore.getState().bodies["body_1"]).toEqual(
        mockBodyState
      );

      // 6. 更新物体状态
      useSimulationStore.getState().updateBody("body_1", {
        ...mockBodyState,
        position: [2.5, 0, 4.5],
      });
      expect(useSimulationStore.getState().bodies["body_1"].position).toEqual([
        2.5, 0, 4.5,
      ]);

      // 7. 暂停仿真
      useSimulationStore.getState().setIsPlaying(false);
      useSimulationStore.getState().setStatus(SimulationStatus.PAUSED);
      expect(useSimulationStore.getState().isPlaying).toBe(false);
      expect(useSimulationStore.getState().status).toBe(
        SimulationStatus.PAUSED
      );

      // 8. 重置仿真
      useSimulationStore.getState().reset();
      expect(useSimulationStore.getState().simulationId).toBeNull();
      expect(useSimulationStore.getState().bodies).toEqual({});
    });

    it("应该正确处理错误场景", () => {
      // 连接失败
      useSimulationStore.getState().setConnecting(true);
      useSimulationStore.getState().setError("WebSocket connection failed");
      useSimulationStore.getState().setConnecting(false);

      expect(useSimulationStore.getState().connecting).toBe(false);
      expect(useSimulationStore.getState().error).toBe(
        "WebSocket connection failed"
      );

      // 清除错误并重试
      useSimulationStore.getState().setError(null);
      useSimulationStore.getState().setConnecting(true);
      expect(useSimulationStore.getState().error).toBeNull();
      expect(useSimulationStore.getState().connecting).toBe(true);
    });
  });
});
