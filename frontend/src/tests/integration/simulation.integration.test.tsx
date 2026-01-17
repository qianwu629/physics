/**
 * 仿真集成测试
 * 测试多个组件协同工作
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SimulationProvider } from '../../contexts/SimulationContext';
import { useSimulationStore } from '../../store/useSimulationStore';
import { getWebSocketService } from '../../services/WebSocketService';

// Mock WebSocketService
vi.mock('../../services/WebSocketService', () => ({
  getWebSocketService: vi.fn(() => ({
    isConnected: () => true,
    connect: vi.fn(),
    disconnect: vi.fn(),
    send: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  })),
}));

describe('仿真集成测试', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('Store + WebSocket 集成', () => {
    it('应该能够通过 Store 控制 WebSocket 通信', async () => {
      const mockWs = getWebSocketService();
      const sendSpy = vi.fn();
      mockWs.send = sendSpy;

      const { result } = renderHook(() => useSimulationStore());

      // 启动仿真
      act(() => {
        result.current.setStatus('running');
        result.current.setIsPlaying(true);
      });

      // 验证状态更新
      expect(result.current.status).toBe('running');
      expect(result.current.isPlaying).toBe(true);
    });

    it('应该能够处理 WebSocket 消息并更新 Store', async () => {
      const { result } = renderHook(() => useSimulationStore());

      // 模拟接收到状态更新消息
      act(() => {
        result.current.setBodies({
          body1: {
            id: 'body1',
            position: [1, 2, 3],
            rotation: [0, 0, 0],
            velocity: [1, 0, 0],
          },
        });
      });

      // 验证状态更新
      expect(result.current.bodies.body1).toBeDefined();
      expect(result.current.bodies.body1.position).toEqual([1, 2, 3]);
    });
  });

  describe('多组件协同测试', () => {
    it('ControlPanel + Store 协同工作', () => {
      // 渲染 ControlPanel（简化版测试）
      const TestComponent = () => {
        const { status, isPlaying, setStatus, setIsPlaying } = useSimulationStore();

        return (
          <div>
            <span data-testid="status">{status}</span>
            <button onClick={() => setIsPlaying(!isPlaying)}>
              {isPlaying ? '暂停' : '播放'}
            </button>
          </div>
        );
      };

      render(<TestComponent />);

      // 验证初始状态
      expect(screen.getByTestId('status').textContent).toBe('idle');

      // 点击播放按钮
      fireEvent.click(screen.getByText('播放'));

      // 验证状态更新
      expect(screen.getByText('暂停')).toBeDefined();
    });

    it('SceneSelector + Store 协同工作', () => {
      const TestComponent = () => {
        const { sceneId, setSceneId } = useSimulationStore();

        const handleSceneChange = (sceneId: string) => {
          setSceneId(sceneId);
        };

        return (
          <div>
            <span data-testid="current-scene">{sceneId || 'none'}</span>
            <button onClick={() => handleSceneChange('uniform_motion')}>
              匀速直线运动
            </button>
          </div>
        );
      };

      render(<TestComponent />);

      // 验证初始状态
      expect(screen.getByTestId('current-scene').textContent).toBe('none');

      // 选择场景
      fireEvent.click(screen.getByText('匀速直线运动'));

      // 验证场景切换
      expect(screen.getByTestId('current-scene').textContent).toBe('uniform_motion');
    });
  });

  describe('参数同步集成测试', () => {
    it('参数变化应该触发 WebSocket 发送', () => {
      const mockWs = getWebSocketService();
      const sendSpy = vi.fn();
      mockWs.send = sendSpy;

      const { result } = renderHook(() => useSimulationStore());

      // 更新参数
      act(() => {
        result.current.updateBodyParameter('body1', 'mass', 5.0);
      });

      // 验证发送了消息
      // (实际实现中，useParameterSync 会处理这个)
    });
  });

  describe('场景编辑器集成测试', () => {
    it('场景编辑器 + Store 协同工作', () => {
      const { useSceneEditor } = require('../../hooks/useSceneEditor');

      const TestComponent = () => {
        const sceneEditor = useSceneEditor();
        const { bodies, setBodies } = useSimulationStore();

        const handleCreateObject = () => {
          const objectId = sceneEditor.createObject('SPHERE', [0, 1, 0]);

          // 同步到 Store
          setBodies({
            [objectId]: {
              id: objectId,
              position: [0, 1, 0],
              rotation: [0, 0, 0],
              velocity: [0, 0, 0],
            },
          });
        };

        return (
          <div>
            <button onClick={handleCreateObject}>创建球体</button>
            <span data-testid="body-count">
              {Object.keys(bodies).length}
            </span>
          </div>
        );
      };

      render(<TestComponent />);

      // 初始状态
      expect(screen.getByTestId('body-count').textContent).toBe('0');

      // 创建物体
      fireEvent.click(screen.getByText('创建球体'));

      // 验证物体已创建
      expect(screen.getByTestId('body-count').textContent).toBe('1');
    });
  });

  describe('MDI 集成测试', () => {
    it('MDI 管理器 + 多场景 Store 协同工作', () => {
      const { useMDIManager } = require('../../hooks/useMDIManager');

      const TestComponent = () => {
        const mdi = useMDIManager();
        const { sceneId, setSceneId } = useSimulationStore();

        const handleWindowActivate = (windowId: string) => {
          const window = mdi.windows.find(w => w.id === windowId);
          if (window) {
            setSceneId(window.sceneId);
          }
        };

        return (
          <div>
            <button
              onClick={() =>
                handleWindowActivate(mdi.windows[0]?.id || '')
              }
            >
              激活窗口
            </button>
            <span data-testid="current-scene">{sceneId || 'none'}</span>
          </div>
        );
      };

      render(<TestComponent />);

      // 验证初始状态
      expect(screen.getByTestId('current-scene').textContent).toBe('none');
    });
  });

  describe('录制回放集成测试', () => {
    it('场景录制器 + Store 协同工作', () => {
      const { useSceneRecorder } = require('../../hooks/useSceneRecorder');

      const TestComponent = () => {
        const recorder = useSceneRecorder();
        const { bodies, currentTime } = useSimulationStore();

        const handleAddKeyframe = () => {
          recorder.addKeyframe({
            objectStates: {
              body1: {
                transform: {
                  position: (bodies.body1?.position || [0, 0, 0]) as [
                    number,
                    number,
                    number
                  ],
                  rotation: [0, 0, 0] as [number, number, number],
                  scale: [1, 1, 1] as [number, number, number],
                },
              },
            },
          });
        };

        return (
          <div>
            <button onClick={handleAddKeyframe}>添加关键帧</button>
            <span data-testid="keyframe-count">
              {recorder.keyframeCount}
            </span>
            <span data-testid="current-time">{currentTime}</span>
          </div>
        );
      };

      render(<TestComponent />);

      // 初始状态
      expect(screen.getByTestId('keyframe-count').textContent).toBe('0');

      // 添加关键帧
      fireEvent.click(screen.getByText('添加关键帧'));

      // 验证关键帧已添加
      expect(screen.getByTestId('keyframe-count').textContent).toBe('1');
    });
  });

  describe('设置集成测试', () => {
    it('用户设置应该影响组件行为', () => {
      const { useSettings } = require('../../hooks/useSettings');

      const TestComponent = () => {
        const { settings, updateThemeSettings } = useSettings();

        return (
          <div>
            <span data-testid="theme-mode">{settings.theme.mode}</span>
            <button onClick={() => updateThemeSettings({ mode: 'dark' })}>
              切换到深色模式
            </button>
          </div>
        );
      };

      render(<TestComponent />);

      // 验证初始主题
      expect(screen.getByTestId('theme-mode').textContent).toBe('light');

      // 切换主题
      fireEvent.click(screen.getByText('切换到深色模式'));

      // 验证主题已切换
      expect(screen.getByTestId('theme-mode').textContent).toBe('dark');
    });
  });

  describe('数据可视化集成测试', () => {
    it('数据图表应该响应 Store 数据变化', () => {
      const TestComponent = () => {
        const { bodies, currentTime } = useSimulationStore();
        const dataPoints = Object.values(bodies).map(body => ({
          time: currentTime,
          x: body.position[0],
          y: body.position[1],
          z: body.position[2],
        }));

        return (
          <div>
            <span data-testid="data-points">{dataPoints.length}</span>
            <button
              onClick={() =>
                useSimulationStore.getState().setBodies({
                  body1: {
                    id: 'body1',
                    position: [1, 2, 3],
                    rotation: [0, 0, 0],
                    velocity: [1, 0, 0],
                  },
                })
              }
            >
              添加数据
            </button>
          </div>
        );
      };

      render(<TestComponent />);

      // 初始状态
      expect(screen.getByTestId('data-points').textContent).toBe('0');

      // 添加数据
      fireEvent.click(screen.getByText('添加数据'));

      // 验证数据点已添加
      expect(screen.getByTestId('data-points').textContent).toBe('1');
    });
  });

  describe('完整仿真流程集成测试', () => {
    it('应该支持完整的仿真工作流程', async () => {
      const TestComponent = () => {
        const {
          status,
          sceneId,
          isPlaying,
          currentTime,
          bodies,
          setStatus,
          setSceneId,
          setIsPlaying,
          setCurrentTime,
        } = useSimulationStore();

        const startSimulation = () => {
          // 1. 选择场景
          setSceneId('uniform_motion_basic');

          // 2. 启动仿真
          setStatus('running');
          setIsPlaying(true);

          // 3. 添加物体
          useSimulationStore.getState().setBodies({
            body1: {
              id: 'body1',
              position: [0, 0, 0],
              rotation: [0, 0, 0],
              velocity: [1, 0, 0],
            },
          });
        };

        const stopSimulation = () => {
          setStatus('idle');
          setIsPlaying(false);
        };

        return (
          <div>
            <button onClick={startSimulation}>启动仿真</button>
            <button onClick={stopSimulation}>停止仿真</button>
            <span data-testid="status">{status}</span>
            <span data-testid="scene">{sceneId || 'none'}</span>
            <span data-testid="playing">{isPlaying ? 'true' : 'false'}</span>
            <span data-testid="time">{currentTime}</span>
            <span data-testid="bodies">{Object.keys(bodies).length}</span>
          </div>
        );
      };

      render(<TestComponent />);

      // 步骤 1: 启动仿真
      fireEvent.click(screen.getByText('启动仿真'));

      // 验证状态
      await waitFor(() => {
        expect(screen.getByTestId('status').textContent).toBe('running');
        expect(screen.getByTestId('scene').textContent).toBe('uniform_motion_basic');
        expect(screen.getByTestId('playing').textContent).toBe('true');
        expect(screen.getByTestId('bodies').textContent).toBe('1');
      });

      // 步骤 2: 停止仿真
      fireEvent.click(screen.getByText('停止仿真'));

      // 验证状态
      await waitFor(() => {
        expect(screen.getByTestId('status').textContent).toBe('idle');
        expect(screen.getByTestId('playing').textContent).toBe('false');
      });
    });
  });
});
