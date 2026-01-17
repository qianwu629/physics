/**
 * MagneticFieldLines - 磁场线可视化组件
 *
 * 可视化磁场线和磁感应强度
 */

import React, { useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { MagneticField, TimeVaryingFieldConfig } from '@/hooks/useElectromagneticField';

// ============================================================================
// 类型定义
// ============================================================================

export interface MagneticFieldLinesProps {
  /** 磁场配置 */
  config: TimeVaryingFieldConfig;
  /** 当前时间 */
  time: number;
  /** 磁场获取函数 */
  getMagneticFieldAt: (position: [number, number, number], time?: number) => MagneticField;
  /** 线圈半径（用于环形磁场） */
  coilRadius?: number;
  /** 导线位置（用于直导线磁场） */
  wirePosition?: [number, number, number];
  /** 导线方向 */
  wireDirection?: [number, number, number];
  /** 电流强度 */
  current?: number;
  /** 线条数量 */
  lineCount?: number;
  /** 颜色 */
  color?: string;
  /** 不透明度 */
  opacity?: number;
}

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 生成环形磁场线（螺线管）
 */
const generateCircularFieldLines = (
  center: [number, number, number],
  radius: number,
  lineCount: number
): Array<[number, number, number][]> => {
  const lines: Array<[number, number, number][]> = [];

  for (let i = 0; i < lineCount; i++) {
    const angle = (i / lineCount) * Math.PI * 2;
    const line: [number, number, number][] = [];

    // 生成环形路径
    for (let t = 0; t <= Math.PI * 2; t += 0.1) {
      const x = center[0] + radius * Math.cos(t);
      const y = center[1];
      const z = center[2] + radius * Math.sin(t);
      line.push([x, y, z]);
    }

    lines.push(line);
  }

  return lines;
};

/**
 * 生成直导线磁场线
 */
const generateWireFieldLines = (
  wirePosition: [number, number, number],
  wireDirection: [number, number, number],
  lineCount: number,
  radius: number
): Array<[number, number, number][]> => {
  const lines: Array<[number, number, number][]> = [];
  const wire = new THREE.Vector3(...wireDirection).normalize();

  for (let i = 0; i < lineCount; i++) {
    const angle = (i / lineCount) * Math.PI * 2;
    const line: [number, number, number][] = [];

    // 生成圆形磁场线
    for (let t = 0; t <= Math.PI * 2; t += 0.1) {
      const offset = new THREE.Vector3(
        radius * Math.cos(angle) * Math.cos(t),
        radius * Math.sin(t),
        radius * Math.cos(angle) * Math.sin(t)
      );

      // 旋转到垂直于导线的平面
      const perp1 = new THREE.Vector3(1, 0, 0).cross(wire).normalize();
      const perp2 = new THREE.Vector3().crossVectors(wire, perp1).normalize();

      const pos = new THREE.Vector3(...wirePosition)
        .add(perp1.clone().multiplyScalar(radius * Math.cos(t)))
        .add(perp2.clone().multiplyScalar(radius * Math.sin(t)));

      line.push([pos.x, pos.y, pos.z]);
    }

    lines.push(line);
  }

  return lines;
};

// ============================================================================
// MagneticFieldLines 组件
// ============================================================================

export const MagneticFieldLines: React.FC<MagneticFieldLinesProps> = ({
  config,
  time,
  getMagneticFieldAt,
  coilRadius = 2,
  wirePosition = [0, 0, 0],
  wireDirection = [0, 1, 0],
  current = 1,
  lineCount = 8,
  color = '#10b981',
  opacity = 0.6,
}) => {
  // 生成磁场线
  const fieldLines = useMemo(() => {
    // 根据配置类型生成不同的磁场线
    if (wireDirection) {
      return generateWireFieldLines(wirePosition, wireDirection, lineCount, coilRadius);
    } else {
      return generateCircularFieldLines([0, 0, 0], coilRadius, lineCount);
    }
  }, [coilRadius, wirePosition, wireDirection, lineCount]);

  return (
    <group>
      {fieldLines.map((line, index) => {
        if (line.length < 2) return null;

        const vectorPoints = line.map((p) => new THREE.Vector3(...p));

        return (
          <group key={index}>
            {/* 磁场线 */}
            <Line
              points={vectorPoints}
              color={color}
              opacity={opacity}
              transparent
              lineWidth={1}
            />

            {/* 方向箭头 */}
            <ArrowHead
              position={line[Math.floor(line.length / 2)]}
              tangent={[
                line[Math.floor(line.length / 2) + 1][0] - line[Math.floor(line.length / 2)][0],
                line[Math.floor(line.length / 2) + 1][1] - line[Math.floor(line.length / 2)][1],
                line[Math.floor(line.length / 2) + 1][2] - line[Math.floor(line.length / 2)][2],
              ]}
              color={color}
            />
          </group>
        );
      })}

      {/* 导线 */}
      {wireDirection && (
        <mesh position={wirePosition}>
          <cylinderGeometry args={[0.05, 0.05, 10, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
        </mesh>
      )}
    </group>
  );
};

// ============================================================================
// 箭头组件
// ============================================================================

interface ArrowHeadProps {
  position: [number, number, number];
  tangent: [number, number, number];
  color: string;
  size?: number;
}

const ArrowHead: React.FC<ArrowHeadProps> = ({
  position,
  tangent,
  color,
  size = 0.3,
}) => {
  const tangentVec = useMemo(() => {
    const tan = new THREE.Vector3(...tangent);
    tan.normalize();
    return tan;
  }, [tangent]);

  return (
    <mesh
      position={position}
      quaternion={new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        tangentVec
      )}
    >
      <coneGeometry args={[size / 2, size, 8]} />
      <meshStandardMaterial color={color} transparent opacity={0.8} />
    </mesh>
  );
};

export default MagneticFieldLines;
