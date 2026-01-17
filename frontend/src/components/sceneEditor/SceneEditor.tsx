/**
 * SceneEditor - 场景编辑器容器组件
 *
 * 集成场景编辑功能，包括 3D 视口、工具栏、属性面板
 */

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { Canvas, ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useSceneEditor, EditMode, ObjectType } from '@/hooks/useSceneEditor';
import { ObjectToolbar } from './ObjectToolbar';
import { PropertiesPanel } from './PropertiesPanel';
import { SceneObjectRenderer } from './SceneObjectRenderer';
import * as THREE from 'three';
import './SceneEditor.css';

// ============================================================================
// 类型定义
// ============================================================================

export interface SceneEditorProps {
  /** 场景 ID（可选，用于加载特定场景） */
  sceneId?: string;
  /** 容器类名 */
  className?: string;
  /** 容器样式 */
  style?: React.CSSProperties;
}

// ============================================================================
// SceneEditor 组件
// ============================================================================

export const SceneEditor: React.FC<SceneEditorProps> = ({
  sceneId: _sceneId,  // unused but kept for interface
  className = '',
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    sceneData,
    selectedObjectId,
    editMode,
    createObjectType,
    createObject,
    selectObject,
    deleteObject,
    duplicateObject,
    updateObjectTransform,
    updateObjectPhysics,
    updateObjectColor,
    toggleObjectVisibility,
    toggleObjectLock,
    undo,
    redo,
    canUndo,
    canRedo,
    setEditMode,
    setCreateObjectType,
  } = useSceneEditor();

  // 直接处理 3D 场景点击（不使用 useSceneClick Hook，简化逻辑）
  const handleScenePlaneClick = useCallback((event: ThreeEvent<MouseEvent>) => {
    if (editMode !== EditMode.CREATE) {
      console.log('[SceneEditor] 点击被忽略，当前模式:', editMode);
      return;
    }

    if (!event.point) {
      console.warn('[SceneEditor] event.point 为空！');
      return;
    }

    console.log('[SceneEditor] 点击平面，位置:', event.point);

    try {
      // 根据物体类型调整 Y 坐标偏移
      const yOffsetMap: Record<ObjectType, number> = {
        [ObjectType.SPHERE]: 0.5,
        [ObjectType.BOX]: 0.5,
        [ObjectType.CYLINDER]: 0.5,
        [ObjectType.PLANE]: 0.01,
        [ObjectType.CONE]: 0.5,
        [ObjectType.TORUS]: 0.25,
      };

      const yOffset = yOffsetMap[createObjectType] || 0.5;
      const position: [number, number, number] = [
        event.point.x,
        event.point.y + yOffset,
        event.point.z,
      ];

      console.log('[SceneEditor] 创建物体:', {
        type: createObjectType,
        position,
        yOffset,
      });

      const objectId = createObject(createObjectType, position);
      console.log('[SceneEditor] 物体已创建，ID:', objectId);

      // 创建后选择物体并切换回选择模式
      selectObject(objectId);
      setEditMode(EditMode.SELECT);
    } catch (error) {
      console.error('[SceneEditor] 创建物体时出错:', error);
    }
  }, [editMode, createObjectType, createObject, selectObject, setEditMode]);

  // 获取选中的物体
  const selectedObject = sceneData.objects.find((obj) => obj.id === selectedObjectId) || null;

  // 验证：监控 sceneData.objects 的变化
  useEffect(() => {
    console.log('[SceneEditor] sceneData.objects 更新:', {
      count: sceneData.objects.length,
      objects: sceneData.objects.map(o => ({ id: o.id, name: o.name, type: o.type, visible: o.isVisible })),
    });
  }, [sceneData.objects]);

  // 备用方案：处理 Canvas 点击（仅在非创建模式下，避免与点击平面冲突）
  const handleCanvasClick = useCallback((_event: React.MouseEvent<HTMLDivElement>) => {
    // 创建模式下不处理，让点击平面的 onClick 处理
    if (editMode === EditMode.CREATE) return;

    // 其他模式下可以选择性处理
    console.log('[SceneEditor] Canvas 点击，当前模式:', editMode);
  }, [editMode]);

  return (
    <div className={`scene-editor ${className}`} style={{...style, height: style?.height || '100vh'}}>
      {/* 顶部工具栏 */}
      <div className="scene-editor-toolbar">
        <div className="toolbar-title">场景编辑器</div>

        {/* 编辑模式工具栏 */}
        <ObjectToolbar
          editMode={editMode}
          createObjectType={createObjectType}
          onEditModeChange={setEditMode}
          onCreateObjectTypeChange={setCreateObjectType}
        />

        {/* 操作按钮 */}
        <div className="toolbar-actions">
          <button
            className="toolbar-action-btn"
            onClick={undo}
            disabled={!canUndo}
            title="撤销 (Ctrl+Z)"
          >
            ↩️
          </button>
          <button
            className="toolbar-action-btn"
            onClick={redo}
            disabled={!canRedo}
            title="重做 (Ctrl+Y)"
          >
            ↪️
          </button>
          <div className="toolbar-divider" />
          <button
            className="toolbar-action-btn"
            onClick={() => {
              const json = JSON.stringify(sceneData, null, 2);
              const blob = new Blob([json], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `scene_${sceneData.name}_${Date.now()}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            title="导出场景"
          >
            💾
          </button>
          <button
            className="toolbar-action-btn"
            onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = '.json';
              input.onchange = (e: any) => {
                const file = e.target.files[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (event) => {
                    try {
                      const jsonData = event.target?.result as string;
                      // TODO: 实现场景导入功能
                      // const parsed = JSON.parse(jsonData);
                      // loadScene(parsed);
                      console.log('[SceneEditor] 导入场景功能待实现:', jsonData.substring(0, 100));
                    } catch (error) {
                      console.error('导入场景失败:', error);
                    }
                  };
                  reader.readAsText(file);
                }
              };
              input.click();
            }}
            title="导入场景"
          >
            📂
          </button>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="scene-editor-content">
        {/* 左侧面板 - 属性编辑 */}
        <div className="scene-editor-left-panel">
          <PropertiesPanel
            selectedObject={selectedObject}
            onUpdateTransform={(transform) => {
              if (selectedObjectId) updateObjectTransform(selectedObjectId, transform);
            }}
            onUpdatePhysics={(physics) => {
              if (selectedObjectId) updateObjectPhysics(selectedObjectId, physics);
            }}
            onUpdateColor={(color) => {
              if (selectedObjectId) updateObjectColor(selectedObjectId, color);
            }}
            onDelete={() => {
              if (selectedObjectId) deleteObject(selectedObjectId);
            }}
            onDuplicate={() => {
              if (selectedObjectId) duplicateObject(selectedObjectId);
            }}
            onToggleVisibility={() => {
              if (selectedObjectId) toggleObjectVisibility(selectedObjectId);
            }}
            onToggleLock={() => {
              if (selectedObjectId) toggleObjectLock(selectedObjectId);
            }}
          />
        </div>

        {/* 中间 - 3D 视口 */}
        <div className="scene-editor-viewport" onClick={handleCanvasClick}>
          <Canvas
            ref={canvasRef}
            camera={{ position: [5, 5, 5], fov: 50 }}
            gl={{
              preserveDrawingBuffer: false,
              antialias: false,
              powerPreference: 'high-performance'
            }}
            dpr={[1, 1.5]}
            style={{ width: '100%', height: '100%' }}
          >
            {/* 灯光 */}
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 10, 5]} intensity={1} />
            <hemisphereLight args={['#ffffff', '#444444', 0.6]} />

            {/* 辅助工具 - 使用 gridHelper 替代 Grid 组件以避免兼容性问题 */}
            <gridHelper args={[20, 20, '#8b5cf6', '#6366f1']} />
            <OrbitControls
              makeDefault
              enableDamping={true}
              dampingFactor={0.05}
            />

            {/* 场景物体 */}
            {sceneData.objects.map((obj) => (
              <SceneObjectRenderer
                key={obj.id}
                object={obj}
                isSelected={obj.id === selectedObjectId}
                onClick={() => selectObject(obj.id)}
                editMode={editMode}
                onTransformChange={(transform) => {
                  if (selectedObjectId === obj.id) {
                    updateObjectTransform(obj.id, transform);
                  }
                }}
              />
            ))}

            {/* 可点击的地平面（始终渲染，根据模式控制点击行为） */}
            <group position={[0, sceneData.environment.groundLevel + 0.01, 0]}>
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                visible={editMode === EditMode.CREATE}
                onClick={handleScenePlaneClick}
              >
                <planeGeometry args={[20, 20]} />
                <meshBasicMaterial
                  transparent
                  opacity={editMode === EditMode.CREATE ? 0.2 : 0}
                  color="#6366f1"
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>

            {/* 地面 */}
            {sceneData.environment.groundEnabled && (
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, sceneData.environment.groundLevel, 0]}
                receiveShadow
              >
                <planeGeometry args={[20, 20]} />
                <meshStandardMaterial color="#1f2937" opacity={0.5} transparent />
              </mesh>
            )}
          </Canvas>

          {/* 模式指示器 */}
          <div className="viewport-indicator">
            <span className="indicator-icon">
              {editMode === EditMode.SELECT && '👆'}
              {editMode === EditMode.CREATE && '➕'}
              {editMode === EditMode.TRANSLATE && '✥'}
              {editMode === EditMode.ROTATE && '🔄'}
              {editMode === EditMode.SCALE && '⤢'}
            </span>
            <span className="indicator-text">
              {editMode === EditMode.SELECT && '选择模式'}
              {editMode === EditMode.CREATE && '创建模式'}
              {editMode === EditMode.TRANSLATE && '平移模式'}
              {editMode === EditMode.ROTATE && '旋转模式'}
              {editMode === EditMode.SCALE && '缩放模式'}
            </span>
          </div>
        </div>
      </div>

      {/* 物体列表 */}
      <div className="scene-editor-objects-list">
        <div className="objects-list-header">
          <h4>物体列表 ({sceneData.objects.length})</h4>
        </div>
        <div className="objects-list-content">
          {sceneData.objects.length === 0 ? (
            <div className="objects-list-empty">暂无物体</div>
          ) : (
            sceneData.objects.map((obj) => (
              <div
                key={obj.id}
                className={`objects-list-item ${obj.id === selectedObjectId ? 'selected' : ''}`}
                onClick={() => selectObject(obj.id)}
              >
                <span className="object-icon">
                  {obj.type === ObjectType.SPHERE && '⚪'}
                  {obj.type === ObjectType.BOX && '⬜'}
                  {obj.type === ObjectType.CYLINDER && '🔷'}
                  {obj.type === ObjectType.PLANE && '▬'}
                  {obj.type === ObjectType.CONE && '🔺'}
                  {obj.type === ObjectType.TORUS && '⭕'}
                </span>
                <span className="object-name">{obj.name}</span>
                {!obj.isVisible && '👁️‍🗨️'}
                {obj.isLocked && '🔒'}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SceneEditor;
