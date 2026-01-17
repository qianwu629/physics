/**
 * useSceneClick - 场景点击检测 Hook
 *
 * 功能:
 * - 将 React Three Fiber 的 3D 事件转换为世界坐标
 * - 支持点击位置回调
 * - 支持地平面点击检测
 *
 * @example
 * ```tsx
 * const { handleSceneClick } = useSceneClick({
 *   enabled: editMode === EditMode.CREATE,
 *   onClick: (position) => {
 *     const objectId = createObject(ObjectType.SPHERE, position);
 *     selectObject(objectId);
 *   },
 *   groundLevel: 0,
 * });
 *
 * return (
 *   <Canvas>
 *     <mesh onPointerDown={handleSceneClick}>
 *       <planeGeometry args={[100, 100]} />
 *       <meshBasicMaterial transparent opacity={0} />
 *     </mesh>
 *   </Canvas>
 * );
 * ```
 */

import { useCallback } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

// ============================================================================
// 类型定义
// ============================================================================

export interface UseSceneClickOptions {
  /** 是否启用点击检测 */
  enabled?: boolean;
  /** 点击回调函数，返回世界坐标 [x, y, z] */
  onClick?: (position: [number, number, number]) => void;
  /** 地平面高度（Y 坐标），用于屏幕坐标转换方案 */
  groundLevel?: number;
}

export interface UseSceneClickReturn {
  /** 处理 3D 场景中的点击事件（支持 onClick 和 onPointerDown） */
  handleSceneClick: (event: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>) => void;
}

// ============================================================================
// useSceneClick Hook
// ============================================================================

/**
 * useSceneClick - 场景点击检测 Hook
 *
 * @param options - 配置选项
 * @returns 点击处理函数
 *
 * @remarks
 * 此 Hook 专为 React Three Fiber 设计，利用其内置的 raycasting 系统。
 * 当点击 3D 物体时，React Three Fiber 会自动计算交点并通过
 * event.point 属性提供世界坐标。
 */
export function useSceneClick(options: UseSceneClickOptions = {}): UseSceneClickReturn {
  const { enabled = true, onClick } = options;

  /**
   * 处理 3D 场景中的点击事件
   *
   * @param event - React Three Fiber 事件对象
   */
  const handleSceneClick = useCallback((event: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>) => {
    console.log('[useSceneClick] 事件触发:', {
      type: event.type,
      enabled,
      hasOnClick: !!onClick,
      hasPoint: !!event.point,
      point: event.point,
    });

    // 检查是否启用和回调是否存在
    if (!enabled || !onClick) {
      console.log('[useSceneClick] 事件被忽略:', { enabled, hasCallback: !!onClick });
      return;
    }

    // 停止事件冒泡，防止触发其他点击事件
    event.stopPropagation();

    // React Three Fiber 在事件对象上提供 point 属性（Intersection 类型）
    if (event.point) {
      const position: [number, number, number] = [
        event.point.x,
        event.point.y,
        event.point.z,
      ];
      console.log('[useSceneClick] 点击位置:', position);
      onClick(position);
    } else {
      console.warn('[useSceneClick] event.point 为空！');
    }
  }, [enabled, onClick]);

  return {
    handleSceneClick,
  };
}

// ============================================================================
// 导出
// ============================================================================

export default useSceneClick;
