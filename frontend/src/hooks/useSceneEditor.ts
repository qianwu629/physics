/**
 * useSceneEditor - 场景编辑器 Hook
 *
 * 提供自定义场景编辑功能:
 * - 物体创建（球体、立方体、圆柱体等）
 * - 物体选择和操作
 * - 参数编辑
 * - 场景保存和加载
 * - 撤销/重做
 */

import { useCallback, useRef, useState, useEffect } from 'react';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 物体类型
 */
export enum ObjectType {
  SPHERE = 'sphere',
  BOX = 'box',
  CYLINDER = 'cylinder',
  PLANE = 'plane',
  CONE = 'cone',
  TORUS = 'torus',
}

/**
 * 物体变换
 */
export interface Transform {
  /** 位置 [x, y, z] */
  position: [number, number, number];
  /** 旋转 [x, y, z]（欧拉角，单位：度） */
  rotation: [number, number, number];
  /** 缩放 [x, y, z] */
  scale: [number, number, number];
}

/**
 * 物理属性
 */
export interface PhysicsProperties {
  /** 质量（kg） */
  mass: number;
  /** 弹性系数（0-1） */
  restitution: number;
  /** 摩擦系数（0-1） */
  friction: number;
  /** 是否启用碰撞 */
  collisionEnabled: boolean;
  /** 是否启用重力 */
  gravityEnabled: boolean;
}

/**
 * 场景物体
 */
export interface SceneObject {
  /** 物体 ID */
  id: string;
  /** 物体名称 */
  name: string;
  /** 物体类型 */
  type: ObjectType;
  /** 变换属性 */
  transform: Transform;
  /** 物理属性 */
  physics: PhysicsProperties;
  /** 颜色 */
  color: string;
  /** 是否被选中 */
  isSelected: boolean;
  /** 是否可见 */
  isVisible: boolean;
  /** 是否锁定（不可编辑） */
  isLocked: boolean;
  /** 创建时间 */
  createdAt: number;
}

/**
 * 场景数据
 */
export interface SceneData {
  /** 场景 ID */
  id: string;
  /** 场景名称 */
  name: string;
  /** 场景描述 */
  description?: string;
  /** 物体列表 */
  objects: SceneObject[];
  /** 环境设置 */
  environment: {
    /** 重力加速度 [x, y, z] */
    gravity: [number, number, number];
    /** 是否启用地面 */
    groundEnabled: boolean;
    /** 地面高度 */
    groundLevel: number;
  };
  /** 创建时间 */
  createdAt: number;
  /** 最后修改时间 */
  updatedAt: number;
}

/**
 * 编辑模式
 */
export enum EditMode {
  SELECT = 'select',       // 选择模式
  CREATE = 'create',       // 创建模式
  TRANSLATE = 'translate', // 平移模式
  ROTATE = 'rotate',       // 旋转模式
  SCALE = 'scale',         // 缩放模式
}

/**
 * 编辑历史记录
 */
interface HistoryRecord {
  /** 场景数据快照 */
  sceneData: SceneData;
  /** 时间戳 */
  timestamp: number;
}

// ============================================================================
// useSceneEditor Hook
// ============================================================================

/**
 * useSceneEditor Hook 返回值
 */
export interface UseSceneEditorReturn {
  /** 当前场景数据 */
  sceneData: SceneData;
  /** 选中的物体 ID */
  selectedObjectId: string | null;
  /** 编辑模式 */
  editMode: EditMode;
  /** 要创建的物体类型 */
  createObjectType: ObjectType;
  /** 历史记录索引 */
  historyIndex: number;
  /** 历史记录数量 */
  historyCount: number;

  /** 场景操作 */
  createObject: (type: ObjectType, position?: [number, number, number]) => string;
  deleteObject: (objectId: string) => void;
  selectObject: (objectId: string | null) => void;
  duplicateObject: (objectId: string) => void;
  updateObjectTransform: (objectId: string, transform: Partial<Transform>) => void;
  updateObjectPhysics: (objectId: string, physics: Partial<PhysicsProperties>) => void;
  updateObjectColor: (objectId: string, color: string) => void;
  toggleObjectVisibility: (objectId: string) => void;
  toggleObjectLock: (objectId: string) => void;

  /** 场景管理 */
  newScene: () => void;
  loadScene: (sceneData: SceneData) => void;
  exportScene: () => string;
  importScene: (jsonData: string) => void;
  saveToLocalStorage: (key: string) => void;
  loadFromLocalStorage: (key: string) => boolean;

  /** 历史记录 */
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;

  /** 编辑模式 */
  setEditMode: (mode: EditMode) => void;
  setCreateObjectType: (type: ObjectType) => void;

  /** 环境设置 */
  updateEnvironment: (updates: Partial<SceneData['environment']>) => void;
}

/**
 * 默认场景数据
 */
const createDefaultScene = (): SceneData => ({
  id: `scene_${Date.now()}`,
  name: '新场景',
  description: '',
  objects: [],
  environment: {
    gravity: [0, -9.81, 0],
    groundEnabled: true,
    groundLevel: 0,
  },
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

/**
 * 生成物体 ID
 */
const generateObjectId = (): string => {
  return `obj_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
};

/**
 * useSceneEditor - 场景编辑器 Hook
 *
 * @returns 场景编辑器 API
 *
 * @example
 * ```tsx
 * function SceneEditor() {
 *   const {
 *     sceneData,
 *     selectedObjectId,
 *     editMode,
 *     createObject,
 *     selectObject,
 *     deleteObject,
 *     updateObjectTransform,
 *     setEditMode,
 *   } = useSceneEditor();
 *
 *   const handleCanvasClick = (position: [number, number, number]) => {
 *     if (editMode === EditMode.CREATE) {
 *       const objectId = createObject(ObjectType.SPHERE, position);
 *       selectObject(objectId);
 *       setEditMode(EditMode.SELECT);
 *     }
 *   };
 *
 *   return (
 *     <div>
 *       <Canvas onClick={handleCanvasClick}>
 *         {sceneData.objects.map(obj => (
 *           <SceneObjectRenderer
 *             key={obj.id}
 *             object={obj}
 *             isSelected={obj.id === selectedObjectId}
 *             onClick={() => selectObject(obj.id)}
 *           />
 *         ))}
 *       </Canvas>
 *       <ControlPanel
 *         selectedObject={sceneData.objects.find(o => o.id === selectedObjectId)}
 *         onUpdateTransform={(transform) =>
 *           updateObjectTransform(selectedObjectId!, transform)
 *         }
 *         onDelete={() => deleteObject(selectedObjectId!)}
 *       />
 *     </div>
 *   );
 * }
 * ```
 */
export function useSceneEditor(): UseSceneEditorReturn {
  const [sceneData, setSceneData] = useState<SceneData>(createDefaultScene);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState<EditMode>(EditMode.SELECT);
  const [createObjectType, setCreateObjectType] = useState<ObjectType>(ObjectType.SPHERE);

  const historyRef = useRef<HistoryRecord[]>([{ sceneData: createDefaultScene(), timestamp: Date.now() }]);
  const historyIndexRef = useRef(0);
  const isUndoRedoRef = useRef(false);

  // 添加历史记录
  const addHistoryRecord = useCallback(() => {
    if (isUndoRedoRef.current) {
      isUndoRedoRef.current = false;
      return;
    }

    // 删除当前索引之后的历史记录
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);

    // 添加新记录
    historyRef.current.push({
      sceneData: JSON.parse(JSON.stringify(sceneData)),
      timestamp: Date.now(),
    });

    historyIndexRef.current = historyRef.current.length - 1;

    // 限制历史记录数量（最多 50 条）
    if (historyRef.current.length > 50) {
      historyRef.current.shift();
      historyIndexRef.current--;
    }
  }, [sceneData]);

  // 创建物体
  const createObject = useCallback((type: ObjectType, position: [number, number, number] = [0, 0, 0]): string => {
    const objectId = generateObjectId();
    console.log('[useSceneEditor] 开始创建物体:', { objectId, type, position });

    // 根据物体类型设置不同的默认颜色，避免与网格颜色冲突
    // 网格颜色是 #6366f1 (indigo)，所以使用其他醒目的颜色
    const defaultColorMap: Record<ObjectType, string> = {
      [ObjectType.SPHERE]: '#3b82f6',   // 亮蓝色
      [ObjectType.BOX]: '#ef4444',      // 红色
      [ObjectType.CYLINDER]: '#10b981', // 绿色
      [ObjectType.PLANE]: '#f59e0b',    // 橙色
      [ObjectType.CONE]: '#8b5cf6',     // 紫色
      [ObjectType.TORUS]: '#ec4899',    // 粉色
    };

    const newObject: SceneObject = {
      id: objectId,
      name: `${type}_${objectId.substring(7, 13)}`,
      type,
      transform: {
        position,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      physics: {
        mass: 1.0,
        restitution: 0.5,
        friction: 0.5,
        collisionEnabled: true,
        gravityEnabled: true,
      },
      color: defaultColorMap[type] || '#3b82f6',  // 使用类型对应的颜色，而不是统一的 #6366f1
      isSelected: false,
      isVisible: true,
      isLocked: false,
      createdAt: Date.now(),
    };

    setSceneData((prev) => {
      const updated = {
        ...prev,
        objects: [...prev.objects, newObject],
        updatedAt: Date.now(),
      };
      console.log('[useSceneEditor] 物体已添加到场景，当前总数:', updated.objects.length);
      return updated;
    });

    console.log('[useSceneEditor] 物体创建完成，返回 ID:', objectId);
    return objectId;
  }, []);

  // 删除物体
  const deleteObject = useCallback((objectId: string) => {
    setSceneData((prev) => ({
      ...prev,
      objects: prev.objects.filter((obj) => obj.id !== objectId),
      updatedAt: Date.now(),
    }));

    // 使用函数式更新避免闭包问题
    setSelectedObjectId((currentSelected) => {
      if (currentSelected === objectId) {
        return null;
      }
      return currentSelected;
    });
  }, []);

  // 选择物体
  const selectObject = useCallback((objectId: string | null) => {
    setSceneData((prev) => ({
      ...prev,
      objects: prev.objects.map((obj) => ({
        ...obj,
        isSelected: obj.id === objectId,
      })),
    }));
    setSelectedObjectId(objectId);
  }, []);

  // 复制物体
  const duplicateObject = useCallback((objectId: string) => {
    setSceneData((prev) => {
      const original = prev.objects.find((obj) => obj.id === objectId);
      if (!original) return prev;

      const newObjectId = generateObjectId();
      const duplicated: SceneObject = {
        ...JSON.parse(JSON.stringify(original)),
        id: newObjectId,
        name: `${original.name}_copy`,
        transform: {
          ...original.transform,
          position: [
            original.transform.position[0] + 1,
            original.transform.position[1],
            original.transform.position[2] + 1,
          ],
        },
        isSelected: true,
        createdAt: Date.now(),
      };

      // 更新选中状态
      setSelectedObjectId(newObjectId);

      return {
        ...prev,
        objects: prev.objects.map((obj) => ({
          ...obj,
          isSelected: false,
        })).concat(duplicated),
        updatedAt: Date.now(),
      };
    });
  }, []);

  // 更新物体变换
  const updateObjectTransform = useCallback((objectId: string, transform: Partial<Transform>) => {
    setSceneData((prev) => ({
      ...prev,
      objects: prev.objects.map((obj) =>
        obj.id === objectId
          ? { ...obj, transform: { ...obj.transform, ...transform } }
          : obj
      ),
      updatedAt: Date.now(),
    }));
  }, []);

  // 更新物体物理属性
  const updateObjectPhysics = useCallback((objectId: string, physics: Partial<PhysicsProperties>) => {
    setSceneData((prev) => ({
      ...prev,
      objects: prev.objects.map((obj) =>
        obj.id === objectId
          ? { ...obj, physics: { ...obj.physics, ...physics } }
          : obj
      ),
      updatedAt: Date.now(),
    }));
  }, []);

  // 更新物体颜色
  const updateObjectColor = useCallback((objectId: string, color: string) => {
    setSceneData((prev) => ({
      ...prev,
      objects: prev.objects.map((obj) =>
        obj.id === objectId ? { ...obj, color } : obj
      ),
      updatedAt: Date.now(),
    }));
  }, []);

  // 切换物体可见性
  const toggleObjectVisibility = useCallback((objectId: string) => {
    setSceneData((prev) => ({
      ...prev,
      objects: prev.objects.map((obj) =>
        obj.id === objectId ? { ...obj, isVisible: !obj.isVisible } : obj
      ),
      updatedAt: Date.now(),
    }));
  }, []);

  // 切换物体锁定状态
  const toggleObjectLock = useCallback((objectId: string) => {
    setSceneData((prev) => ({
      ...prev,
      objects: prev.objects.map((obj) =>
        obj.id === objectId ? { ...obj, isLocked: !obj.isLocked } : obj
      ),
      updatedAt: Date.now(),
    }));
  }, []);

  // 新建场景
  const newScene = useCallback(() => {
    const newSceneData = createDefaultScene();
    setSceneData(newSceneData);
    setSelectedObjectId(null);

    historyRef.current = [{ sceneData: newSceneData, timestamp: Date.now() }];
    historyIndexRef.current = 0;
  }, []);

  // 加载场景
  const loadScene = useCallback((sceneData: SceneData) => {
    setSceneData(sceneData);
    setSelectedObjectId(null);

    historyRef.current = [{ sceneData: JSON.parse(JSON.stringify(sceneData)), timestamp: Date.now() }];
    historyIndexRef.current = 0;
  }, []);

  // 导出场景
  const exportScene = useCallback((): string => {
    return JSON.stringify(sceneData, null, 2);
  }, [sceneData]);

  // 导入场景
  const importScene = useCallback((jsonData: string) => {
    try {
      const parsed = JSON.parse(jsonData) as SceneData;
      loadScene(parsed);
    } catch (error) {
      console.error('导入场景失败:', error);
      throw new Error('无效的场景数据');
    }
  }, [loadScene]);

  // 保存到 localStorage
  const saveToLocalStorage = useCallback((key: string) => {
    try {
      localStorage.setItem(`scene_${key}`, JSON.stringify(sceneData));
    } catch (error) {
      console.error('保存场景失败:', error);
    }
  }, [sceneData]);

  // 从 localStorage 加载
  const loadFromLocalStorage = useCallback((key: string): boolean => {
    try {
      const data = localStorage.getItem(`scene_${key}`);
      if (data) {
        const parsed = JSON.parse(data) as SceneData;
        loadScene(parsed);
        return true;
      }
      return false;
    } catch (error) {
      console.error('加载场景失败:', error);
      return false;
    }
  }, [loadScene]);

  // 撤销
  const undo = useCallback(() => {
    if (historyIndexRef.current > 0) {
      isUndoRedoRef.current = true;
      historyIndexRef.current--;
      const record = historyRef.current[historyIndexRef.current];
      setSceneData(JSON.parse(JSON.stringify(record.sceneData)));
    }
  }, []);

  // 重做
  const redo = useCallback(() => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      isUndoRedoRef.current = true;
      historyIndexRef.current++;
      const record = historyRef.current[historyIndexRef.current];
      setSceneData(JSON.parse(JSON.stringify(record.sceneData)));
    }
  }, []);

  // 更新环境设置
  const updateEnvironment = useCallback((updates: Partial<SceneData['environment']>) => {
    setSceneData((prev) => ({
      ...prev,
      environment: { ...prev.environment, ...updates },
      updatedAt: Date.now(),
    }));
  }, []);

  // 监听场景变化，添加历史记录
  // 修复：避免在组件初始化时添加历史记录
  const isInitialMountRef = useRef(true);
  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    // 直接添加历史记录，不调用 addHistoryRecord 函数以避免依赖循环
    if (isUndoRedoRef.current) {
      isUndoRedoRef.current = false;
      return;
    }

    // 删除当前索引之后的历史记录
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);

    // 添加新记录
    historyRef.current.push({
      sceneData: JSON.parse(JSON.stringify(sceneData)),
      timestamp: Date.now(),
    });

    historyIndexRef.current = historyRef.current.length - 1;

    // 限制历史记录数量（最多 50 条）
    if (historyRef.current.length > 50) {
      historyRef.current.shift();
      historyIndexRef.current--;
    }
  }, [sceneData]);

  const canUndo = historyIndexRef.current > 0;
  const canRedo = historyIndexRef.current < historyRef.current.length - 1;

  return {
    sceneData,
    selectedObjectId,
    editMode,
    createObjectType,
    historyIndex: historyIndexRef.current,
    historyCount: historyRef.current.length,
    createObject,
    deleteObject,
    selectObject,
    duplicateObject,
    updateObjectTransform,
    updateObjectPhysics,
    updateObjectColor,
    toggleObjectVisibility,
    toggleObjectLock,
    newScene,
    loadScene,
    exportScene,
    importScene,
    saveToLocalStorage,
    loadFromLocalStorage,
    undo,
    redo,
    canUndo,
    canRedo,
    setEditMode,
    setCreateObjectType,
    updateEnvironment,
  };
}
