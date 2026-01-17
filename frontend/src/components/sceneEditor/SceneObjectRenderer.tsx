/**
 * SceneObjectRenderer - 场景物体渲染组件
 *
 * 在 Three.js 场景中渲染不同类型的物体
 */

import React, { useRef, useEffect, useMemo } from 'react';
import { TransformControls } from '@react-three/drei';
import { SceneObject, ObjectType, EditMode } from '@/hooks/useSceneEditor';
import * as THREE from 'three';

// ============================================================================
// 类型定义
// ============================================================================

export interface SceneObjectRendererProps {
  /** 场景物体数据 */
  object: SceneObject;
  /** 是否被选中 */
  isSelected: boolean;
  /** 点击回调 */
  onClick: () => void;
  /** 变换变化回调 */
  onTransformChange?: (transform: SceneObject['transform']) => void;
  /** 当前编辑模式 */
  editMode?: EditMode;
}

// ============================================================================
// SceneObjectRenderer 组件
// ============================================================================

export const SceneObjectRenderer: React.FC<SceneObjectRendererProps> = ({
  object,
  isSelected,
  onClick,
  onTransformChange,
  editMode = EditMode.SELECT,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  // 监控物体渲染
  useEffect(() => {
    console.log('[SceneObjectRenderer] 渲染物体:', {
      id: object.id,
      name: object.name,
      type: object.type,
      position: object.transform.position,
      isVisible: object.isVisible,
      isSelected,
    });
  }, [object.id, object.name, object.type, object.transform.position, object.isVisible, isSelected]);

  // 缓存方向向量，避免每次渲染都创建新对象
  const xAxisDirection = useMemo(() => new THREE.Vector3(1, 0, 0), []);
  const yAxisDirection = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const zAxisDirection = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const origin = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  // 根据物体类型渲染不同的几何体
  const renderGeometry = () => {
    const { type, color } = object;

    const commonProps = {
      ref: meshRef,
      castShadow: true,
      receiveShadow: true,
      onClick: (e: any) => {
        e.stopPropagation();
        onClick();
      },
    };

    switch (type) {
      case ObjectType.SPHERE:
        return (
          <mesh {...commonProps}>
            {/* 使用标准大小的球体：半径 0.5 */}
            <sphereGeometry args={[0.5, 32, 32]} />
            {/* 使用物体自身的颜色属性，并添加自发光效果以增强可见性 */}
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.3}
              metalness={0.1}
              roughness={0.2}
            />
          </mesh>
        );

      case ObjectType.BOX:
        return (
          <mesh {...commonProps}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );

      case ObjectType.CYLINDER:
        return (
          <mesh {...commonProps}>
            <cylinderGeometry args={[0.5, 0.5, 1, 32]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );

      case ObjectType.PLANE:
        return (
          <mesh {...commonProps}>
            <planeGeometry args={[2, 2]} />
            <meshStandardMaterial color={color} side={THREE.DoubleSide} />
          </mesh>
        );

      case ObjectType.CONE:
        return (
          <mesh {...commonProps}>
            <coneGeometry args={[0.5, 1, 32]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );

      case ObjectType.TORUS:
        return (
          <mesh {...commonProps}>
            <torusGeometry args={[0.5, 0.2, 16, 32]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );

      default:
        return null;
    }
  };

  return (
    <group
      ref={groupRef}
      position={object.transform.position}
      rotation={[
        (object.transform.rotation[0] * Math.PI) / 180,
        (object.transform.rotation[1] * Math.PI) / 180,
        (object.transform.rotation[2] * Math.PI) / 180,
      ]}
      scale={object.transform.scale}
      visible={object.isVisible}
    >
      {/* 物体几何体 */}
      {renderGeometry()}

      {/* 选中状态指示器 */}
      {isSelected && (
        <>
          {/* 包围盒 */}
          <mesh>
            <boxGeometry args={[1.2, 1.2, 1.2]} />
            <meshStandardMaterial color="#6366f1" wireframe opacity={0.3} transparent />
          </mesh>

          {/* 方向指示器 */}
          <arrowHelper args={[xAxisDirection, origin, 0.5, 0xff0000]} />
          <arrowHelper args={[yAxisDirection, origin, 0.5, 0x00ff00]} />
          <arrowHelper args={[zAxisDirection, origin, 0.5, 0x0000ff]} />
        </>
      )}

      {/* 变换控制器 - 始终渲染，使用 enabled 控制是否启用 */}
      <TransformControls
        key={`transform-${object.id}`}
        object={groupRef.current || undefined}
        enabled={isSelected && editMode !== EditMode.CREATE && !!groupRef.current}
        mode={
          editMode === EditMode.TRANSLATE ? 'translate' :
          editMode === EditMode.ROTATE ? 'rotate' :
          editMode === EditMode.SCALE ? 'scale' :
          'translate'
        }
        onObjectChange={(e) => {
          if (!e?.target) return;
          const target = e.target as { object?: THREE.Object3D };
          if (target.object && onTransformChange) {
            const obj = target.object;
            onTransformChange({
              position: [obj.position.x, obj.position.y, obj.position.z],
              rotation: [
                (obj.rotation.x * 180) / Math.PI,
                (obj.rotation.y * 180) / Math.PI,
                (obj.rotation.z * 180) / Math.PI,
              ],
              scale: [obj.scale.x, obj.scale.y, obj.scale.z],
            });
          }
        }}
      />
    </group>
  );
};

export default SceneObjectRenderer;
