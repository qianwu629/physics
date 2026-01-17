/**
 * ChargeRenderer - 电荷渲染器组件
 *
 * 渲染电荷及其运动轨迹
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Line } from '@react-three/drei';
import * as THREE from 'three';
import { ChargeState } from '@/hooks/useElectromagneticField';

// ============================================================================
// 类型定义
// ============================================================================

export interface ChargeRendererProps {
  /** 电荷状态 */
  charge: ChargeState;
  /** 是否显示轨迹 */
  showTrajectory?: boolean;
  /** 轨迹长度限制 */
  trajectoryLimit?: number;
  /** 电荷颜色 */
  color?: string;
  /** 轨迹颜色 */
  trajectoryColor?: string;
  /** 是否显示速度向量 */
  showVelocity?: boolean;
  /** 是否显示力向量 */
  showForce?: boolean;
  /** 力向量 */
  force?: [number, number, number];
}

// ============================================================================
// ChargeRenderer 组件
// ============================================================================

export const ChargeRenderer: React.FC<ChargeRendererProps> = ({
  charge,
  showTrajectory = true,
  trajectoryLimit = 100,
  color,
  trajectoryColor = '#6366f1',
  showVelocity = false,
  showForce = false,
  force,
}) => {
  const sphereRef = useRef<THREE.Mesh>(null);

  // 根据电荷正负确定颜色
  const chargeColor = color || (charge.charge > 0 ? '#ef4444' : charge.charge < 0 ? '#3b82f6' : '#9ca3af');

  // 计算球体大小（基于电荷量的对数）
  const sphereSize = Math.max(0.1, Math.min(0.5, Math.log10(Math.abs(charge.charge) + 1) * 0.1));

  return (
    <group>
      {/* 电荷球体 */}
      <Sphere
        ref={sphereRef}
        args={[sphereSize, 32, 32]}
        position={charge.position}
        castShadow
      >
        <meshStandardMaterial
          color={chargeColor}
          emissive={chargeColor}
          emissiveIntensity={0.5}
          metalness={0.3}
          roughness={0.7}
        />
      </Sphere>

      {/* 电荷标签 */}
      <ChargeLabel position={charge.position} charge={charge.charge} color={chargeColor} />

      {/* 轨迹 */}
      {showTrajectory && charge.trajectory && charge.trajectory.length > 1 && (
        <TrajectoryLine
          points={charge.trajectory.slice(-trajectoryLimit)}
          color={trajectoryColor}
        />
      )}

      {/* 速度向量 */}
      {showVelocity && (
        <VectorArrow
          origin={charge.position}
          vector={charge.velocity}
          color="#10b981"
          label="v"
        />
      )}

      {/* 力向量 */}
      {showForce && force && (
        <VectorArrow
          origin={charge.position}
          vector={force}
          color="#f59e0b"
          label="F"
        />
      )}
    </group>
  );
};

// ============================================================================
// 轨迹线组件
// ============================================================================

interface TrajectoryLineProps {
  points: Array<[number, number, number]>;
  color: string;
  opacity?: number;
}

const TrajectoryLine: React.FC<TrajectoryLineProps> = ({ points, color, opacity = 0.5 }) => {
  const vectorPoints = points.map((p) => new THREE.Vector3(...p));

  return (
    <Line
      points={vectorPoints}
      color={color}
      opacity={opacity}
      transparent
      lineWidth={1}
    />
  );
};

// ============================================================================
// 电荷标签组件
// ============================================================================

interface ChargeLabelProps {
  position: [number, number, number];
  charge: number;
  color: string;
}

const ChargeLabel: React.FC<ChargeLabelProps> = ({ position, charge, color }) => {
  const labelText = charge > 0 ? '+' : charge < 0 ? '-' : '0';

  return (
    <mesh position={[position[0], position[1] + 0.3, position[2]]}>
      <planeGeometry args={[0.3, 0.3]} />
      <meshStandardMaterial color={color} transparent opacity={0.9} />
    </mesh>
  );
};

// ============================================================================
// 向量箭头组件
// ============================================================================

interface VectorArrowProps {
  origin: [number, number, number];
  vector: [number, number, number];
  color: string;
  label?: string;
  scale?: number;
}

const VectorArrow: React.FC<VectorArrowProps> = ({
  origin,
  vector,
  color,
  label,
  scale = 0.1,
}) => {
  const vectorLength = Math.sqrt(vector[0] ** 2 + vector[1] ** 2 + vector[2] ** 2);

  if (vectorLength < 1e-10) return null;

  const direction = new THREE.Vector3(...vector).normalize();
  const arrowLength = Math.min(vectorLength * scale, 2); // 限制最大长度

  return (
    <group position={origin}>
      <arrowHelper
        args={[direction, 0, arrowLength, color]}
        coneLength={arrowLength * 0.2}
        coneWidth={arrowLength * 0.1}
      />

      {/* 标签 */}
      {label && (
        <mesh
          position={[
            direction.x * arrowLength * 0.5,
            direction.y * arrowLength * 0.5 + 0.2,
            direction.z * arrowLength * 0.5,
          ]}
        >
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial color={color} />
        </mesh>
      )}
    </group>
  );
};

export default ChargeRenderer;
