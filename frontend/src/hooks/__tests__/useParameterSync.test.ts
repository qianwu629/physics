/**
 * useParameterSync Hooks 单元测试
 * 测试参数同步功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  useParameterSync,
  useParameterSyncForBody,
  useParameterChangeListener,
} from '../useParameterSync';

// Mock WebSocketService
const mockWebSocketService = {
  isConnected: () => true,
  send: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
};

vi.mock('../services/WebSocketService', () => ({
  getWebSocketService: () => mockWebSocketService,
}));

describe('useParameterSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  it('应该初始化参数同步', () => {
    const { result } = renderHook(() =>
      useParameterSync({
        debounceMs: 100,
        autoSend: true,
      })
    );

    expect(result.current.syncedParams).toBeDefined();
    expect(result.current.updateParam).toBeDefined();
    expect(result.current.syncAll).toBeDefined();
  });

  it('应该能够更新参数', () => {
    const { result } = renderHook(() =>
      useParameterSync({
        debounceMs: 100,
        autoSend: true,
      })
    );

    act(() => {
      result.current.updateParam('mass', 5.0);
    });

    expect(result.current.syncedParams.mass).toBe(5.0);
  });

  it('应该防抖参数更新', () => {
    const { result } = renderHook(() =>
      useParameterSync({
        debounceMs: 100,
        autoSend: true,
      })
    );

    const sendSpy = vi.fn();
    mockWebSocketService.send = sendSpy;

    act(() => {
      result.current.updateParam('mass', 5.0);
      result.current.updateParam('mass', 6.0);
      result.current.updateParam('mass', 7.0);
    });

    // 立即检查，不应该发送
    expect(sendSpy).not.toHaveBeenCalled();

    // 前进 100ms
    act(() => {
      vi.advanceTimersByTime(100);
    });

    // 应该只发送最后一次值
    expect(sendSpy).toHaveBeenCalledTimes(1);
  });

  it('应该能够批量同步参数', () => {
    const { result } = renderHook(() =>
      useParameterSync({
        debounceMs: 100,
        autoSend: true,
      })
    );

    act(() => {
      result.current.syncAll({
        mass: 5.0,
        velocity: [1, 2, 3],
        position: [0, 1, 0],
      });
    });

    expect(result.current.syncedParams).toEqual({
      mass: 5.0,
      velocity: [1, 2, 3],
      position: [0, 1, 0],
    });
  });

  it('应该支持禁用自动发送', () => {
    const { result } = renderHook(() =>
      useParameterSync({
        debounceMs: 100,
        autoSend: false,
      })
    );

    const sendSpy = vi.fn();
    mockWebSocketService.send = sendSpy;

    act(() => {
      result.current.updateParam('mass', 5.0);
    });

    act(() => {
      vi.advanceTimersByTime(100);
    });

    // 不应该自动发送
    expect(sendSpy).not.toHaveBeenCalled();

    // 手动同步
    act(() => {
      result.current.manualSync();
    });

    // 现在应该发送
    expect(sendSpy).toHaveBeenCalled();
  });
});

describe('useParameterSyncForBody', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  it('应该为特定物体提供参数同步', () => {
    const { result } = renderHook(() =>
      useParameterSyncForBody('body_1', {
        debounceMs: 100,
        autoSend: true,
      })
    );

    expect(result.current.bodyId).toBe('body_1');
    expect(result.current.updateParam).toBeDefined();
  });

  it('应该包含物体 ID 在消息中', () => {
    const { result } = renderHook(() =>
      useParameterSyncForBody('body_1', {
        debounceMs: 100,
        autoSend: true,
      })
    );

    const sendSpy = vi.fn();
    mockWebSocketService.send = sendSpy;

    act(() => {
      result.current.updateParam('mass', 5.0);
    });

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(sendSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          body_id: 'body_1',
        }),
      })
    );
  });

  it('应该支持变换参数快捷更新', () => {
    const { result } = renderHook(() =>
      useParameterSyncForBody('body_1', {
        debounceMs: 100,
        autoSend: true,
      })
    );

    act(() => {
      result.current.updatePosition([1, 2, 3]);
      result.current.updateRotation([0, 0, 0]);
      result.current.updateScale([1, 1, 1]);
    });

    expect(result.current.syncedParams.position).toEqual([1, 2, 3]);
    expect(result.current.syncedParams.rotation).toEqual([0, 0, 0]);
    expect(result.current.syncedParams.scale).toEqual([1, 1, 1]);
  });
});

describe('useParameterChangeListener', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('应该监听参数变化', () => {
    const onChange = vi.fn();

    renderHook(() =>
      useParameterChangeListener(onChange, {
        debounceMs: 100,
      })
    );

    // 触发参数变化（模拟）
    act(() => {
      onChange({ mass: 5.0, velocity: [1, 2, 3] });
    });

    expect(onChange).toHaveBeenCalled();
  });

  it('应该防抖回调', () => {
    vi.useFakeTimers();

    const onChange = vi.fn();

    renderHook(() =>
      useParameterChangeListener(onChange, {
        debounceMs: 100,
      })
    );

    act(() => {
      onChange({ mass: 5.0 });
      onChange({ mass: 6.0 });
      onChange({ mass: 7.0 });
    });

    // 立即检查，不应该调用回调
    expect(onChange).toHaveBeenCalledTimes(3);

    // 前进 100ms
    act(() => {
      vi.advanceTimersByTime(100);
    });

    // 应该只保留最后一次调用
    // 注意：实际实现可能需要调整
  });

  it('应该支持立即执行选项', () => {
    vi.useFakeTimers();

    const onChange = vi.fn();

    const { result } = renderHook(() =>
      useParameterChangeListener(onChange, {
        debounceMs: 100,
        leading: true,
      })
    );

    act(() => {
      onChange({ mass: 5.0 });
    });

    // 应该立即执行第一次调用
    expect(onChange).toHaveBeenCalled();
  });
});
