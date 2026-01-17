/**
 * 场景编辑器创建功能简化测试
 *
 * 用于验证物体创建功能是否正常工作
 */

import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useSceneEditor, EditMode, ObjectType } from '@/hooks/useSceneEditor';
import * as THREE from 'three';

// ============================================================================
// 简化的物体渲染组件
// ============================================================================

interface TestObjectRendererProps {
  position: [number, number, number];
  color: string;
}

const TestObjectRenderer: React.FC<TestObjectRendererProps> = ({ position, color }) => {
  return (
    <mesh position={position}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
};

// ============================================================================
// 点击平面组件
// ============================================================================

interface ClickPlaneProps {
  groundLevel: number;
  onClick: (position: [number, number, number]) => void;
}

const ClickPlane: React.FC<ClickPlaneProps> = ({ groundLevel, onClick }) => {
  const handleClick = (e: any) => {
    console.log('[ClickPlane] 点击事件触发:', { point: e.point });
    if (e.point) {
      const position: [number, number, number] = [
        e.point.x,
        e.point.y,
        e.point.z,
      ];
      onClick(position);
    }
  };

  return (
    <group position={[0, groundLevel + 0.01, 0]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={handleClick}
      >
        <planeGeometry args={[20, 20]} />
        <meshBasicMaterial
          transparent
          opacity={0.15}
          color="#6366f1"
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

// ============================================================================
// 主测试组件
// ============================================================================

export const SceneEditorCreateTest: React.FC = () => {
  const {
    sceneData,
    editMode,
    createObjectType,
    createObject,
    setEditMode,
    setCreateObjectType,
  } = useSceneEditor();

  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  const handleCreateModeClick = (position: [number, number, number]) => {
    console.log('[SceneEditorCreateTest] 创建模式点击:', { position, type: createObjectType });

    try {
      const objectId = createObject(createObjectType, position);
      console.log('[SceneEditorCreateTest] 物体创建成功:', objectId);
      setLastCreatedId(objectId);

      // 创建后切换回选择模式
      setEditMode(EditMode.SELECT);
    } catch (error) {
      console.error('[SceneEditorCreateTest] 物体创建失败:', error);
    }
  };

  console.log('[SceneEditorCreateTest] 渲染状态:', {
    editMode,
    objectCount: sceneData.objects.length,
    lastCreatedId,
  });

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 顶部控制栏 */}
      <div style={{
        padding: '16px',
        background: '#1f2937',
        color: 'white',
        display: 'flex',
        gap: '16px',
        alignItems: 'center',
      }}>
        <h2>创建功能测试</h2>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setEditMode(EditMode.SELECT)}
            style={{
              padding: '8px 16px',
              background: editMode === EditMode.SELECT ? '#6366f1' : '#374151',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            选择模式
          </button>
          <button
            onClick={() => setEditMode(EditMode.CREATE)}
            style={{
              padding: '8px 16px',
              background: editMode === EditMode.CREATE ? '#6366f1' : '#374151',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            创建模式
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setCreateObjectType(ObjectType.SPHERE)}
            style={{
              padding: '8px 16px',
              background: createObjectType === ObjectType.SPHERE ? '#10b981' : '#374151',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            ⚪ 球体
          </button>
          <button
            onClick={() => setCreateObjectType(ObjectType.BOX)}
            style={{
              padding: '8px 16px',
              background: createObjectType === ObjectType.BOX ? '#10b981' : '#374151',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            ⬜ 立方体
          </button>
        </div>

        <div style={{ marginLeft: 'auto', color: '#9ca3af' }}>
          物体数量: {sceneData.objects.length}
        </div>
      </div>

      {/* 3D 视口 */}
      <div style={{ flex: 1, position: 'relative' }}>
        <Canvas
          shadows
          camera={{ position: [5, 5, 5], fov: 50 }}
          style={{ width: '100%', height: '100%' }}
        >
          {/* 灯光 */}
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} castShadow />

          {/* 辅助网格 */}
          <gridHelper args={[20, 20]} />

          {/* 轨道控制 - 创建模式下禁用 */}
          <OrbitControls
            enabled={editMode !== EditMode.CREATE}
            enableDamping={true}
            dampingFactor={0.05}
          />

          {/* 渲染所有物体 */}
          {sceneData.objects.map((obj) => (
            <TestObjectRenderer
              key={obj.id}
              position={obj.transform.position}
              color={obj.color}
            />
          ))}

          {/* 创建模式下的点击平面 */}
          {editMode === EditMode.CREATE && (
            <ClickPlane
              groundLevel={sceneData.environment.groundLevel}
              onClick={handleCreateModeClick}
            />
          )}
        </Canvas>

        {/* 模式指示器 */}
        <div style={{
          position: 'absolute',
          top: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          padding: '8px 16px',
          background: 'rgba(0, 0, 0, 0.7)',
          color: 'white',
          borderRadius: '20px',
          pointerEvents: 'none',
        }}>
          {editMode === EditMode.SELECT ? '👆 选择模式' : '➕ 创建模式'}
        </div>

        {/* 最后创建的物体 ID */}
        {lastCreatedId && (
          <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            padding: '8px 16px',
            background: 'rgba(16, 185, 129, 0.9)',
            color: 'white',
            borderRadius: '4px',
          }}>
            最后创建: {lastCreatedId}
          </div>
        )}

        {/* 使用说明 */}
        <div style={{
          position: 'absolute',
          bottom: '16px',
          right: '16px',
          padding: '16px',
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          borderRadius: '8px',
          maxWidth: '300px',
          fontSize: '14px',
        }}>
          <h3>使用说明：</h3>
          <ol style={{ paddingLeft: '20px' }}>
            <li>点击"创建模式"按钮</li>
            <li>选择要创建的物体类型</li>
            <li>点击紫色半透明平面</li>
            <li>物体将被创建在点击位置</li>
          </ol>
          <p style={{ color: '#fbbf24', marginTop: '8px' }}>
            {editMode === EditMode.CREATE
              ? '✅ 创建模式已激活，点击平面创建物体'
              : '❌ 请先进入创建模式'}
          </p>
        </div>
      </div>

      {/* 物体列表 */}
      <div style={{
        height: '150px',
        background: '#1f2937',
        color: 'white',
        padding: '16px',
        overflowY: 'auto',
      }}>
        <h3>物体列表 ({sceneData.objects.length})</h3>
        {sceneData.objects.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>暂无物体</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {sceneData.objects.map((obj) => (
              <li
                key={obj.id}
                style={{
                  padding: '8px',
                  background: '#374151',
                  marginBottom: '4px',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span>{obj.type === ObjectType.SPHERE ? '⚪' : '⬜'}</span>
                <span>{obj.name}</span>
                <span style={{ color: '#9ca3af', fontSize: '12px' }}>
                  [{obj.transform.position.map((v) => v.toFixed(1)).join(', ')}]
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default SceneEditorCreateTest;
