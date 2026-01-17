/**
 * 性能基准测试 (Performance Benchmark Tests)
 * 测试关键功能和组件的性能指标
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// 测试工具函数
function measurePerformance<T>(fn: () => T): { result: T; duration: number } {
  const start = performance.now();
  const result = fn();
  const end = performance.now();
  return { result, duration: end - start };
}

function measureMemoryUsage(): number {
  if (global.gc) {
    global.gc();
  }
  if (performance.memory) {
    return performance.memory.usedJSHeapSize / 1024 / 1024; // MB
  }
  return 0;
}

describe('性能基准测试', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('React Hooks 性能', () => {
    it('useToggle 应该在 1ms 内完成状态切换', () => {
      const { useToggle } = require('../../hooks/useToggle');
      const { result } = renderHook(() => useToggle());

      const { duration } = measurePerformance(() => {
        act(() => {
          result.current[1]();
        });
      });

      expect(duration).toBeLessThan(1);
    });

    it('useDebounce 应该正确延迟值更新', () => {
      vi.useFakeTimers();
      const { useDebounce } = require('../../hooks/useDebounce');
      const { result, rerender } = renderHook(
        ({ value, delay }) => useDebounce(value, delay),
        { initialProps: { value: 'initial', delay: 500 } }
      );

      // 更新值
      rerender({ value: 'updated', delay: 500 });

      // 立即检查，值应该未变
      expect(result.current).toBe('initial');

      // 前进 400ms，值应该仍未变
      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(result.current).toBe('initial');

      // 前进到 500ms，值应该更新
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(result.current).toBe('updated');

      vi.useRealTimers();
    });

    it('useLocalStorage 应该在 5ms 内完成读写', () => {
      const { useLocalStorage } = require('../../hooks/useLocalStorage');
      const { result } = renderHook(() => useLocalStorage('test_key', 'default'));

      const writeDuration = measurePerformance(() => {
        act(() => {
          result.current[1]('new_value');
        });
      }).duration;

      const readDuration = measurePerformance(() => {
        const value = result.current[0];
        expect(value).toBe('new_value');
      }).duration;

      expect(writeDuration).toBeLessThan(5);
      expect(readDuration).toBeLessThan(1);
    });
  });

  describe('场景编辑器性能', () => {
    it('应该能够快速创建 100 个物体', () => {
      const { useSceneEditor } = require('../../hooks/useSceneEditor');
      const { result } = renderHook(() => useSceneEditor());

      const { duration, result: objectCount } = measurePerformance(() => {
        act(() => {
          for (let i = 0; i < 100; i++) {
            result.current.createObject('SPHERE', [0, 1, 0]);
          }
        });
        return Object.keys(result.current.sceneData.objects).length;
      });

      expect(objectCount).toBe(100);
      expect(duration).toBeLessThan(100); // 100 个物体创建应在 100ms 内完成
    });

    it('应该能够快速删除 50 个物体', () => {
      const { useSceneEditor } = require('../../hooks/useSceneEditor');
      const { result } = renderHook(() => useSceneEditor());

      // 先创建 50 个物体
      act(() => {
        for (let i = 0; i < 50; i++) {
          result.current.createObject('BOX', [i, 0, 0]);
        }
      });

      const objectIds = Object.keys(result.current.sceneData.objects);

      const { duration } = measurePerformance(() => {
        act(() => {
          objectIds.forEach(id => {
            result.current.deleteObject(id);
          });
        });
      });

      expect(Object.keys(result.current.sceneData.objects)).toHaveLength(0);
      expect(duration).toBeLessThan(50);
    });

    it('撤销/重做应该快速响应', () => {
      const { useSceneEditor } = require('../../hooks/useSceneEditor');
      const { result } = renderHook(() => useSceneEditor());

      // 创建 10 个物体
      act(() => {
        for (let i = 0; i < 10; i++) {
          result.current.createObject('SPHERE', [i, 0, 0]);
        }
      });

      const undoDuration = measurePerformance(() => {
        act(() => {
          for (let i = 0; i < 10; i++) {
            result.current.undo();
          }
        });
      }).duration;

      const redoDuration = measurePerformance(() => {
        act(() => {
          for (let i = 0; i < 10; i++) {
            result.current.redo();
          }
        });
      }).duration;

      expect(undoDuration).toBeLessThan(50);
      expect(redoDuration).toBeLessThan(50);
    });
  });

  describe('MDI 管理器性能', () => {
    it('应该能够快速创建 20 个窗口', () => {
      const { useMDIManager } = require('../../hooks/useMDIManager');
      const { result } = renderHook(() => useMDIManager());

      const { duration } = measurePerformance(() => {
        act(() => {
          for (let i = 0; i < 20; i++) {
            result.current.createWindow({
              id: `window_${i}`,
              title: `窗口 ${i}`,
              sceneId: 'test_scene',
              position: { x: i * 50, y: i * 50 },
              size: { width: 400, height: 300 },
            });
          }
        });
      });

      expect(result.current.windows).toHaveLength(20);
      expect(duration).toBeLessThan(100);
    });

    it('窗口布局切换应该快速完成', () => {
      const { useMDIManager } = require('../../hooks/useMDIManager');
      const { result } = renderHook(() => useMDIManager());

      // 创建多个窗口
      act(() => {
        for (let i = 0; i < 9; i++) {
          result.current.createWindow({
            id: `window_${i}`,
            title: `窗口 ${i}`,
            sceneId: 'test_scene',
            position: { x: 100, y: 100 },
            size: { width: 400, height: 300 },
          });
        }
      });

      const layouts = ['CASCADE', 'TILE_HORIZONTAL', 'TILE_VERTICAL', 'GRID'];

      const { duration } = measurePerformance(() => {
        act(() => {
          layouts.forEach(layout => {
            result.current.setLayout(layout as any);
          });
        });
      });

      expect(duration).toBeLessThan(50); // 4 次布局切换应在 50ms 内完成
    });
  });

  describe('场景录制器性能', () => {
    it('应该能够快速添加关键帧', () => {
      const { useSceneRecorder } = require('../../hooks/useSceneRecorder');
      const { result } = renderHook(() => useSceneRecorder());

      act(() => {
        result.current.startRecording('性能测试');
      });

      const keyframeData = {
        objectStates: {
          obj1: {
            transform: {
              position: [0, 1, 0] as [number, number, number],
              rotation: [0, 0, 0] as [number, number, number],
              scale: [1, 1, 1] as [number, number, number],
            },
          },
        },
      };

      const { duration } = measurePerformance(() => {
        act(() => {
          for (let i = 0; i < 100; i++) {
            result.current.addKeyframe(keyframeData);
          }
        });
      });

      expect(result.current.keyframeCount).toBe(100);
      expect(duration).toBeLessThan(100); // 100 个关键帧应在 100ms 内添加
    });

    it('导出大型录制应该快速完成', () => {
      const { useSceneRecorder } = require('../../hooks/useSceneRecorder');
      const { result } = renderHook(() => useSceneRecorder());

      act(() => {
        result.current.startRecording('大型录制');
        // 添加 500 个关键帧
        for (let i = 0; i < 500; i++) {
          result.current.addKeyframe({
            objectStates: {
              [`obj_${i}`]: {
                transform: {
                  position: [i, i * 0.1, i * 0.01] as [number, number, number],
                  rotation: [i * 0.01, i * 0.02, i * 0.03] as [number, number, number],
                  scale: [1, 1, 1] as [number, number, number],
                },
              },
            },
          });
        }
        result.current.stopRecording();
      });

      const { duration, result: exported } = measurePerformance(() => {
        return result.current.exportRecording();
      });

      expect(exported.keyframes).toHaveLength(500);
      expect(duration).toBeLessThan(50); // 导出 500 个关键帧应在 50ms 内完成
    });
  });

  describe('电磁场计算性能', () => {
    it('电场计算应该快速完成', () => {
      const { useElectromagneticField, sineFunction, FieldType } = require('../../hooks/useElectromagneticField');
      const { result } = renderHook(() => useElectromagneticField());

      act(() => {
        result.current.setElectricField({
          type: FieldType.ELECTRIC,
          function: sineFunction(1000, 2 * Math.PI),
          direction: [0, 1, 0] as [number, number, number],
        });
      });

      const positions: [number, number, number][] = [];
      for (let i = 0; i < 100; i++) {
        positions.push([i, i * 0.1, i * 0.01] as [number, number, number]);
      }

      const { duration } = measurePerformance(() => {
        positions.forEach(pos => {
          result.current.getElectricFieldAt(pos);
        });
      });

      expect(duration).toBeLessThan(50); // 100 次电场计算应在 50ms 内完成
    });

    it('洛伦兹力计算应该快速完成', () => {
      const { useElectromagneticField, FieldType } = require('../../hooks/useElectromagneticField');
      const { result } = renderHook(() => useElectromagneticField());

      act(() => {
        result.current.setElectricField({
          type: FieldType.ELECTRIC,
          function: () => 1000,
          direction: [1, 0, 0] as [number, number, number],
        });

        result.current.setMagneticField({
          type: FieldType.MAGNETIC,
          function: () => 0.5,
          direction: [0, 0, 1] as [number, number, number],
        });

        // 添加 50 个电荷
        for (let i = 0; i < 50; i++) {
          result.current.addCharge({
            id: `charge_${i}`,
            charge: 1.6e-19,
            mass: 1.67e-27,
            position: [i, 0, 0] as [number, number, number],
            velocity: [1e6, 0, 0] as [number, number, number],
          });
        }
      });

      const { duration } = measurePerformance(() => {
        for (let i = 0; i < 50; i++) {
          result.current.calculateLorentzForceAt(`charge_${i}`);
        }
      });

      expect(duration).toBeLessThan(100); // 50 次洛伦兹力计算应在 100ms 内完成
    });
  });

  describe('内存使用测试', () => {
    it('大量物体创建后内存使用应该合理', () => {
      const { useSceneEditor } = require('../../hooks/useSceneEditor');
      const { result } = renderHook(() => useSceneEditor());

      const initialMemory = measureMemoryUsage();

      act(() => {
        // 创建 1000 个物体
        for (let i = 0; i < 1000; i++) {
          result.current.createObject('SPHERE', [i % 10, Math.floor(i / 10), 0]);
        }
      });

      const finalMemory = measureMemoryUsage();
      const memoryIncrease = finalMemory - initialMemory;

      // 内存增长应该小于 50MB（这是一个宽松的限制）
      expect(memoryIncrease).toBeLessThan(50);
    });

    it('大量关键帧录制后内存使用应该合理', () => {
      const { useSceneRecorder } = require('../../hooks/useSceneRecorder');
      const { result } = renderHook(() => useSceneRecorder());

      const initialMemory = measureMemoryUsage();

      act(() => {
        result.current.startRecording('内存测试');
        // 添加 1000 个关键帧
        for (let i = 0; i < 1000; i++) {
          result.current.addKeyframe({
            objectStates: {
              obj1: {
                transform: {
                  position: [i * 0.01, i * 0.02, i * 0.03] as [number, number, number],
                  rotation: [0, 0, 0] as [number, number, number],
                  scale: [1, 1, 1] as [number, number, number],
                },
              },
            },
          });
        }
        result.current.stopRecording();
      });

      const finalMemory = measureMemoryUsage();
      const memoryIncrease = finalMemory - initialMemory;

      // 内存增长应该小于 100MB
      expect(memoryIncrease).toBeLessThan(100);
    });
  });

  describe('数据结构性能', () => {
    it('Zustand store 更新应该快速完成', () => {
      const { useSimulationStore } = require('../../store/useSimulationStore');

      const iterations = 1000;
      const { duration } = measurePerformance(() => {
        for (let i = 0; i < iterations; i++) {
          useSimulationStore.getState().setIsPlaying(true);
          useSimulationStore.getState().setCurrentTime(i * 0.01);
        }
      });

      expect(duration).toBeLessThan(50); // 1000 次状态更新应在 50ms 内完成
    });

    it('复杂状态序列化应该快速完成', () => {
      const complexState = {
        windows: Array.from({ length: 20 }, (_, i) => ({
          id: `window_${i}`,
          title: `窗口 ${i}`,
          position: { x: i * 50, y: i * 50 },
          size: { width: 400, height: 300 },
        })),
        sceneData: {
          objects: Array.from({ length: 100 }, (_, i) => ({
            id: `obj_${i}`,
            type: 'SPHERE',
            transform: {
              position: [i, i * 0.1, i * 0.01],
              rotation: [0, 0, 0],
              scale: [1, 1, 1],
            },
          })),
        },
      };

      const { duration, result: serialized } = measurePerformance(() => {
        return JSON.stringify(complexState);
      });

      expect(serialized).toBeDefined();
      expect(duration).toBeLessThan(10); // 序列化应在 10ms 内完成
    });
  });
});
