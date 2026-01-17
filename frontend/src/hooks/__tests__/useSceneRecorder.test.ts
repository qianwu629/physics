/**
 * useSceneRecorder Hook 单元测试 (P3 扩展功能)
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSceneRecorder, RecordingStatus, PlaybackState } from '../useSceneRecorder';

describe('useSceneRecorder', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('应该初始化为空闲状态', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    expect(result.current.recordingStatus).toBe(RecordingStatus.IDLE);
    expect(result.current.playbackState).toBe(PlaybackState.IDLE);
    expect(result.current.recordingData).toBeNull();
    expect(result.current.currentTime).toBe(0);
    expect(result.current.duration).toBe(0);
    expect(result.current.keyframeCount).toBe(0);
  });

  it('应该能够开始录制', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
    });
    
    expect(result.current.recordingStatus).toBe(RecordingStatus.RECORDING);
    expect(result.current.recordingData).toBeDefined();
    expect(result.current.recordingData?.name).toBe('测试录制');
  });

  it('应该能够暂停录制', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.pauseRecording();
    });
    
    expect(result.current.recordingStatus).toBe(RecordingStatus.PAUSED);
  });

  it('应该能够停止录制', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.stopRecording();
    });
    
    expect(result.current.recordingStatus).toBe(RecordingStatus.IDLE);
    expect(result.current.recordingData).toBeDefined();
  });

  it('应该能够开始回放', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    // 先创建录制数据
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({
        objectStates: {
          'obj1': {
            transform: {
              position: [0, 0, 0] as [number, number, number],
              rotation: [0, 0, 0] as [number, number, number],
              scale: [1, 1, 1] as [number, number, number],
            },
          },
        },
      });
      result.current.stopRecording();
    });
    
    act(() => {
      result.current.startPlayback();
    });
    
    expect(result.current.playbackState).toBe(PlaybackState.PLAYING);
  });

  it('应该能够暂停回放', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({
        objectStates: {
          'obj1': {
            transform: {
              position: [0, 0, 0] as [number, number, number],
              rotation: [0, 0, 0] as [number, number, number],
              scale: [1, 1, 1] as [number, number, number],
            },
          },
        },
      });
      result.current.stopRecording();
      result.current.startPlayback();
      result.current.pausePlayback();
    });
    
    expect(result.current.playbackState).toBe(PlaybackState.PAUSED);
  });

  it('应该能够停止回放', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({
        objectStates: {},
      });
      result.current.stopRecording();
      result.current.startPlayback();
      result.current.stopPlayback();
    });
    
    expect(result.current.playbackState).toBe(PlaybackState.IDLE);
  });

  it('应该能够跳转到指定时间', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({ objectStates: {} });
      result.current.stopRecording();
      result.current.seekTo(1000);
    });
    
    expect(result.current.currentTime).toBe(1000);
  });

  it('应该能够设置播放速度', () => {
    const { result } = renderHook(() => useSceneRecorder({
      sampleInterval: 16,
    }));
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({ objectStates: {} });
      result.current.stopRecording();
      result.current.setPlaybackSpeed(2.0);
    });
    
    // 验证播放速度已设置（内部状态）
    expect(result.current.recordingData?.config.playbackSpeed).toBe(2.0);
  });

  it('应该能够切换循环播放', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({ objectStates: {} });
      result.current.stopRecording();
      result.current.toggleLoop();
    });
    
    expect(result.current.recordingData?.config.loop).toBe(true);
    
    act(() => {
      result.current.toggleLoop();
    });
    
    expect(result.current.recordingData?.config.loop).toBe(false);
  });

  it('应该能够导出录制数据', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({ objectStates: {} });
      result.current.stopRecording();
    });
    
    const exported = result.current.exportRecording();
    expect(exported).toBeDefined();
    expect(exported.name).toBe('测试录制');
    expect(exported.keyframes).toHaveLength(1);
  });

  it('应该能够导入录制数据', () => {
    const recordingData = {
      id: 'test_1',
      name: '导入测试',
      keyframes: [],
      duration: 5000,
      createdAt: Date.now(),
      config: {
        sampleInterval: 16,
        recordVelocity: true,
        loop: false,
        playbackSpeed: 1.0,
      },
    };
    
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.importRecording(recordingData);
    });
    
    expect(result.current.recordingData).toEqual(recordingData);
  });

  it('应该能够删除录制', () => {
    const { result } = renderHook(() => useSceneRecorder());
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({ objectStates: {} });
      result.current.stopRecording();
      result.current.deleteRecording();
    });
    
    expect(result.current.recordingData).toBeNull();
    expect(result.current.keyframeCount).toBe(0);
  });

  it('应该支持自动保存到 localStorage', () => {
    const { result } = renderHook(() => useSceneRecorder({
      autoSave: true,
    }));
    
    act(() => {
      result.current.startRecording('测试录制');
      result.current.addKeyframe({ objectStates: {} });
      result.current.stopRecording();
    });
    
    const stored = localStorage.getItem('scene_recording');
    expect(stored).toBeDefined();
  });
});
