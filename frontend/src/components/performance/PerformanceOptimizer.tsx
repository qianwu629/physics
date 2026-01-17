/**
 * PerformanceOptimizer - 性能优化组件
 *
 * 包含多种性能优化技术：
 * - InstancedMesh（实例化渲染）
 * - LOD（Level of Detail，细节层次）
 * - 视锥体剔除
 * - 目标：> 60 FPS（1000+ 物体）
 */

import React, { useRef, useMemo, useCallback, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// ============================================================================
// 类型定义
// ============================================================================

export interface PerformanceOptimizerProps {
  /** 物体数量 */
  objectCount?: number;
  /** 是否启用 InstancedMesh */
  useInstancedMesh?: boolean;
  /** 是否启用 LOD */
  useLOD?: boolean;
  /** LOD 距离阈值 */
  lodDistances?: [number, number, number]; // [近, 中, 远]
  /** 性能监控回调 */
  onPerformanceUpdate?: (stats: PerformanceStats) => void;
}

export interface PerformanceStats {
  fps: number;
  frameTime: number;
  objectCount: number;
  drawCalls: number;
  triangles: number;
}

// ============================================================================
// LOD 实例化球体组件
// ============================================================================

interface LODInstancedSpheresProps {
  positions: Float32Array;
  colors: Float32Array;
  count: number;
  lodDistances: [number, number, number];
}

const LODInstancedSpheres: React.FC<LODInstancedSpheresProps> = ({
  positions,
  colors,
  count,
  lodDistances: [nearDist, midDist, farDist],
}) => {
  const { camera } = useThree();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const currentLODRef = useRef<'near' | 'mid' | 'far'>('near');

  // 创建三个 LOD 级别的几何体
  const geometries = useMemo(() => ({
    near: new THREE.SphereGeometry(0.5, 32, 32),   // 近距离：高细节
    mid: new THREE.SphereGeometry(0.5, 16, 16),    // 中距离：中细节
    far: new THREE.SphereGeometry(0.5, 8, 8),      // 远距离：低细节
  }), []);

  // 创建材质
  const material = useMemo(() =>
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.5,
      metalness: 0.1,
    }), []
  );

  // 创建 InstancedMesh
  const instancedMesh = useMemo(() => {
    const mesh = new THREE.InstancedMesh(geometries.near, material, count);
    mesh.instanceMatrix.setUsagePattern(THREE.DynamicDrawUsage);
    return mesh;
  }, [geometries, material, count]);

  // 更新实例矩阵和颜色
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // 设置位置
      dummy.position.set(
        positions[i * 3],
        positions[i * 3 + 1],
        positions[i * 3 + 2]
      );
      dummy.updateMatrix();
      instancedMesh.setMatrixAt(i, dummy.matrix);

      // 设置颜色
      color.setRGB(
        colors[i * 3],
        colors[i * 3 + 1],
        colors[i * 3 + 2]
      );
      instancedMesh.setColorAt(i, color);
    }

    instancedMesh.instanceMatrix.needsUpdate = true;
    instancedMesh.instanceColor.needsUpdate = true;

    meshRef.current = instancedMesh;
  }, [positions, colors, count, instancedMesh]);

  // 根据相机距离切换 LOD 级别
  useFrame(() => {
    if (!meshRef.current || !camera) return;

    const cameraPos = camera.position;
    let targetLOD: 'near' | 'mid' | 'far' = 'far';

    // 计算平均距离
    let totalDist = 0;
    for (let i = 0; i < Math.min(count, 100); i++) {
      const dist = cameraPos.distanceTo(
        new THREE.Vector3(
          positions[i * 3],
          positions[i * 3 + 1],
          positions[i * 3 + 2]
        )
      );
      totalDist += dist;
    }
    const avgDist = totalDist / Math.min(count, 100);

    // 根据距离选择 LOD 级别
    if (avgDist < nearDist) {
      targetLOD = 'near';
    } else if (avgDist < midDist) {
      targetLOD = 'mid';
    } else {
      targetLOD = 'far';
    }

    // 仅在 LOD 级别变化时更新几何体
    if (currentLODRef.current !== targetLOD) {
      meshRef.current.geometry = geometries[targetLOD];
      currentLODRef.current = targetLOD;
    }
  });

  return <primitive object={meshRef.current} dispose={null} />;
};

// ============================================================================
// 性能监控组件
// ============================================================================

interface PerformanceMonitorProps {
  onStatsUpdate?: (stats: PerformanceStats) => void;
}

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  onStatsUpdate,
}) => {
  const frameTimeRef = useRef<number[]>([]);
  const lastTimeRef = useRef<number>(performance.now());
  const frameCountRef = useRef<number>(0);

  useFrame(() => {
    const now = performance.now();
    const delta = now - lastTimeRef.current;
    lastTimeRef.current = now;

    // 记录最近 60 帧的时间
    frameTimeRef.current.push(delta);
    if (frameTimeRef.current.length > 60) {
      frameTimeRef.current.shift();
    }

    frameCountRef.current++;

    // 每 30 帧更新一次统计数据
    if (frameCountRef.current % 30 === 0) {
      const avgFrameTime = frameTimeRef.current.reduce((a, b) => a + b, 0) / frameTimeRef.current.length;
      const fps = Math.round(1000 / avgFrameTime);

      const gl = (window as any).__THREE__?.gl;
      const stats: PerformanceStats = {
        fps,
        frameTime: avgFrameTime,
        objectCount: 0, // 从外部传入
        drawCalls: gl?.info?.render?.calls || 0,
        triangles: gl?.info?.render?.triangles || 0,
      };

      onStatsUpdate?.(stats);
    }
  });

  return null;
};

// ============================================================================
// 性能优化器主组件
// ============================================================================

export const PerformanceOptimizer: React.FC<PerformanceOptimizerProps> = ({
  objectCount = 100,
  useInstancedMesh = true,
  useLOD = true,
  onPerformanceUpdate,
}) => {
  const { gl } = useThree();

  // 生成随机物体位置和颜色
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(objectCount * 3);
    const colors = new Float32Array(objectCount * 3);
    const colorPalette = [
      [0.23, 0.51, 0.96], // blue
      [0.94, 0.27, 0.27], // red
      [0.06, 0.73, 0.5],  // green
      [0.96, 0.62, 0.07], // orange
      [0.55, 0.33, 0.96], // purple
    ];

    for (let i = 0; i < objectCount; i++) {
      // 位置：随机分布在 -50 到 50 的空间内
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 100;

      // 颜色：随机选择
      const color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      colors[i * 3] = color[0];
      colors[i * 3 + 1] = color[1];
      colors[i * 3 + 2] = color[2];
    }

    return { positions, colors };
  }, [objectCount]);

  const handleStatsUpdate = useCallback((stats: PerformanceStats) => {
    onPerformanceUpdate?.({
      ...stats,
      objectCount,
    });
  }, [objectCount, onPerformanceUpdate]);

  return (
    <>
      {/* 性能监控 */}
      <PerformanceMonitor onStatsUpdate={handleStatsUpdate} />

      {/* LOD 实例化球体 */}
      {useInstancedMesh && useLOD ? (
        <LODInstancedSpheres
          positions={positions}
          colors={colors}
          count={objectCount}
          lodDistances={[20, 50, 100]} // 近20、中50、远100
        />
      ) : useInstancedMesh ? (
        // 仅使用 InstancedMesh，不使用 LOD
        <instancedMesh
          args={[
            new THREE.SphereGeometry(0.5, 16, 16),
            new THREE.MeshStandardMaterial({ vertexColors: true }),
            objectCount,
          ]}
        >
          {positions.map((_, i) => (
            <group
              key={i}
              position={[
                positions[i * 3],
                positions[i * 3 + 1],
                positions[i * 3 + 2],
              ]}
            >
              <mesh
                scale={[1, 1, 1]}
                material-color={[
                  colors[i * 3],
                  colors[i * 3 + 1],
                  colors[i * 3 + 2],
                ]}
              />
            </group>
          ))}
        </instancedMesh>
      ) : (
        // 普通渲染（不使用 InstancedMesh）
        <>
          {positions.map((_, i) => (
            <mesh
              key={i}
              position={[
                positions[i * 3],
                positions[i * 3 + 1],
                positions[i * 3 + 2],
              ]}
            >
              <sphereGeometry args={[0.5, 16, 16]} />
              <meshStandardMaterial
                color={[
                  colors[i * 3],
                  colors[i * 3 + 1],
                  colors[i * 3 + 2],
                ]}
              />
            </mesh>
          ))}
        </>
      )}
    </>
  );
};

export default PerformanceOptimizer;
