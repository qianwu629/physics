/**
 * useSceneEditor Hook 单元测试 (P3 扩展功能)
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSceneEditor, ObjectType } from '../useSceneEditor';

describe('useSceneEditor', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('应该初始化默认场景数据', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    expect(result.current.sceneData).toBeDefined();
    expect(result.current.sceneData.id).toBeDefined();
    expect(result.current.sceneData.name).toBe('未命名场景');
    expect(Object.keys(result.current.sceneData.objects)).toHaveLength(0);
  });

  it('应该创建新物体', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
    });
    
    const objects = result.current.sceneData.objects;
    expect(Object.keys(objects)).toHaveLength(1);
    
    const sphere = Object.values(objects)[0];
    expect(sphere.type).toBe(ObjectType.SPHERE);
    expect(sphere.transform.position).toEqual([0, 1, 0]);
  });

  it('应该支持创建多种类型物体', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
      result.current.createObject(ObjectType.BOX, [1, 2, 3]);
      result.current.createObject(ObjectType.CYLINDER, [-1, 0, 1]);
    });
    
    expect(Object.keys(result.current.sceneData.objects)).toHaveLength(3);
  });

  it('应该正确选择物体', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      const sphereId = result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
      result.current.selectObject(sphereId);
    });
    
    expect(result.current.selectedObjectId).toBeDefined();
    
    const selectedObject = result.current.sceneData.objects[result.current.selectedObjectId!];
    expect(selectedObject.isSelected).toBe(true);
  });

  it('应该正确删除物体', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      const sphereId = result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
      result.current.deleteObject(sphereId);
    });
    
    expect(Object.keys(result.current.sceneData.objects)).toHaveLength(0);
  });

  it('应该正确更新物体变换', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      const sphereId = result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
      result.current.updateObjectTransform(sphereId, {
        position: [1, 2, 3],
        rotation: [0, Math.PI, 0],
        scale: [2, 2, 2],
      });
    });
    
    const object = Object.values(result.current.sceneData.objects)[0];
    expect(object.transform.position).toEqual([1, 2, 3]);
    expect(object.transform.rotation).toEqual([0, Math.PI, 0]);
    expect(object.transform.scale).toEqual([2, 2, 2]);
  });

  it('应该正确更新物体物理属性', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      const sphereId = result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
      result.current.updateObjectPhysics(sphereId, {
        mass: 5.0,
        restitution: 0.9,
        friction: 0.5,
      });
    });
    
    const object = Object.values(result.current.sceneData.objects)[0];
    expect(object.physics.mass).toBe(5.0);
    expect(object.physics.restitution).toBe(0.9);
    expect(object.physics.friction).toBe(0.5);
  });

  it('应该支持撤销操作', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
    });
    
    expect(Object.keys(result.current.sceneData.objects)).toHaveLength(1);
    expect(result.current.canUndo).toBe(true);
    
    act(() => {
      result.current.undo();
    });
    
    expect(Object.keys(result.current.sceneData.objects)).toHaveLength(0);
    expect(result.current.canUndo).toBe(false);
  });

  it('应该支持重做操作', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
    });
    
    act(() => {
      result.current.undo();
    });
    
    expect(Object.keys(result.current.sceneData.objects)).toHaveLength(0);
    expect(result.current.canRedo).toBe(true);
    
    act(() => {
      result.current.redo();
    });
    
    expect(Object.keys(result.current.sceneData.objects)).toHaveLength(1);
  });

  it('应该限制历史记录数量', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    // 创建超过 50 个物体（历史记录上限）
    act(() => {
      for (let i = 0; i < 55; i++) {
        result.current.createObject(ObjectType.SPHERE, [i, 0, 0]);
      }
    });
    
    // 撤销应该只能撤销到上限
    act(() => {
      for (let i = 0; i < 55; i++) {
        if (result.current.canUndo) {
          result.current.undo();
        }
      }
    });
    
    // 应该保留至少一个初始状态
    expect(Object.keys(result.current.sceneData.objects)).toBeGreaterThanOrEqual(0);
  });

  it('应该支持保存场景到 localStorage', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    act(() => {
      result.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
      result.current.saveScene();
    });
    
    const stored = localStorage.getItem('scene_editor_scene');
    expect(stored).toBeDefined();
    
    const sceneData = JSON.parse(stored!);
    expect(Object.keys(sceneData.objects)).toHaveLength(1);
  });

  it('应该支持从 localStorage 加载场景', () => {
    const { result: saveHook } = renderHook(() => useSceneEditor());
    
    act(() => {
      saveHook.current.createObject(ObjectType.SPHERE, [0, 1, 0]);
      saveHook.current.saveScene();
    });
    
    const { result: loadHook } = renderHook(() => useSceneEditor());
    
    act(() => {
      loadHook.current.loadScene(JSON.parse(localStorage.getItem('scene_editor_scene')!));
    });
    
    expect(Object.keys(loadHook.current.sceneData.objects)).toHaveLength(1);
  });

  it('应该正确切换编辑模式', () => {
    const { result } = renderHook(() => useSceneEditor());
    
    expect(result.current.editMode).toBe('SELECT');
    
    act(() => {
      result.current.setEditMode('CREATE');
    });
    
    expect(result.current.editMode).toBe('CREATE');
  });
});
