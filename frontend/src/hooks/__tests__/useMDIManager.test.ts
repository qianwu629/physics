/**
 * useMDIManager Hook 单元测试 (P3 扩展功能)
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMDIManager, WindowLayout } from '../useMDIManager';

describe('useMDIManager', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('应该初始化为空窗口列表', () => {
    const { result } = renderHook(() => useMDIManager());
    
    expect(result.current.windows).toEqual([]);
    expect(result.current.activeWindowId).toBeNull();
  });

  it('应该创建新窗口', () => {
    const { result } = renderHook(() => useMDIManager());
    
    act(() => {
      result.current.createWindow({
        id: 'window_1',
        title: '测试窗口',
        sceneId: 'test_scene',
        position: { x: 100, y: 100 },
        size: { width: 500, height: 400 },
      });
    });
    
    expect(result.current.windows).toHaveLength(1);
    expect(result.current.windows[0].id).toBe('window_1');
    expect(result.current.activeWindowId).toBe('window_1');
  });

  it('应该正确关闭窗口', () => {
    const { result } = renderHook(() => useMDIManager());
    
    act(() => {
      result.current.createWindow({
        id: 'window_1',
        title: '测试窗口',
        sceneId: 'test_scene',
        position: { x: 100, y: 100 },
        size: { width: 500, height: 400 },
      });
    });
    
    expect(result.current.windows).toHaveLength(1);
    
    act(() => {
      result.current.closeWindow('window_1');
    });
    
    expect(result.current.windows).toHaveLength(0);
    expect(result.current.activeWindowId).toBeNull();
  });

  it('应该能够激活窗口', () => {
    const { result } = renderHook(() => useMDIManager());
    
    act(() => {
      result.current.createWindow({
        id: 'window_1',
        title: '窗口1',
        sceneId: 'scene1',
        position: { x: 100, y: 100 },
        size: { width: 500, height: 400 },
      });
      
      result.current.createWindow({
        id: 'window_2',
        title: '窗口2',
        sceneId: 'scene2',
        position: { x: 200, y: 200 },
        size: { width: 500, height: 400 },
      });
    });
    
    expect(result.current.activeWindowId).toBe('window_2');
    
    act(() => {
      result.current.activateWindow('window_1');
    });
    
    expect(result.current.activeWindowId).toBe('window_1');
  });

  it('应该支持水平平铺布局', () => {
    const { result } = renderHook(() => useMDIManager());
    
    act(() => {
      for (let i = 0; i < 3; i++) {
        result.current.createWindow({
          id: `window_${i}`,
          title: `窗口${i}`,
          sceneId: `scene${i}`,
          position: { x: 100, y: 100 },
          size: { width: 500, height: 400 },
        });
      }
      
      result.current.tileWindows();
    });
    
    const windows = result.current.windows;
    for (let i = 0; i < windows.length - 1; i++) {
      expect(windows[i].position.x).toBeLessThan(windows[i + 1].position.x);
    }
  });

  it('应该支持网格布局', () => {
    const { result } = renderHook(() => useMDIManager());
    
    act(() => {
      for (let i = 0; i < 4; i++) {
        result.current.createWindow({
          id: `window_${i}`,
          title: `窗口${i}`,
          sceneId: `scene${i}`,
          position: { x: 100, y: 100 },
          size: { width: 500, height: 400 },
        });
      }
      
      result.current.gridWindows();
    });
    
    expect(result.current.windows).toHaveLength(4);
  });

  it('应该支持持久化到 localStorage', () => {
    const { result: saveHook } = renderHook(() => useMDIManager());
    
    act(() => {
      saveHook.current.createWindow({
        id: 'window_1',
        title: '测试窗口',
        sceneId: 'test_scene',
        position: { x: 100, y: 100 },
        size: { width: 500, height: 400 },
      });
    });
    
    const stored = localStorage.getItem('mdi_windows');
    expect(stored).toBeDefined();
    
    const { result: loadHook } = renderHook(() => useMDIManager());
    expect(loadHook.current.windows).toHaveLength(1);
  });
});
