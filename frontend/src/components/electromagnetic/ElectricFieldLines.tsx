/**
 * ElectricFieldLines - 电场线可视化组件
 *
 * 可视化电场线和电场强度
 */

import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { ElectricField, TimeVaryingFieldConfig } from '@/hooks/useElectromagneticField';

// ============================================================================
// 类型定义
// ============================================================================

export interface ElectricFieldLinesProps {
  /** 电场配置 */
  config: TimeVaryingFieldConfig;
  /** 当前时间 */
  time: number;
  /** 电场获取函数 */
  getElectricFieldAt: (position: [number, number, number], time?: number) => ElectricField;
  /** 线条数量 */
  lineCount?: number;
  /** 线条长度 */
  lineLength?: number;
  /** 线条分段数 */
  segments?: number;
  /** 颜色 */
  color?: string;
  /** 不透明度 */
  opacity?: number;
  /** 是否显示箭头 */
  showArrows?: boolean;
  /** 空间范围 */
  bounds?: {
    min: [number, number, number];
    max: [number, number, number];
  };
}

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 生成电场线路径
 */
const generateFieldLine = (
  startPos: [number, number, number],
  getElectricFieldAt: (position: [number, number, number], time?: number) => ElectricField,
  time: number,
  lineLength: number,
  segments: number
): [number, number, number][] => {
  const points: [number, number, number][] = [startPos];
  const stepSize = lineLength / segments;
  let currentPos = new THREE.Vector3(...startPos);

  for (let i = 0; i < segments; i++) {
    const field = getElectricFieldAt(
      [currentPos.x, currentPos.y, currentPos.z],
      time
    );

    const fieldVector = new THREE.Vector3(...field.strength);
    if (fieldVector.length() < 1e-10) break;

    fieldVector.normalize().multiplyScalar(stepSize);
    currentPos = currentPos.clone().add(fieldVector);

    points.push([currentPos.x, currentPos.y, currentPos.z]);

    // 检查是否超出边界
    if (
      Math.abs(currentPos.x) > 10 ||
      Math.abs(currentPos.y) > 10 ||
      Math.abs(currentPos.z) > 10
    ) {
      break;
    }
  }

  return points;
};

/**
 * 生成网格起点
 */
const generateGridPoints = (
  bounds: { min: [number, number, number]; max: [number, number, number] },
  count: number
): [number, number, number][] => {
  const points: [number, number, number][] = [];
  const { min, max } = bounds;

  const gridSize = Math.ceil(Math.sqrt(count));
  const xStep = (max[0] - min[0]) / gridSize;
  const zStep = (max[2] - min[2]) / gridSize;

  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      points.push([
        min[0] + i * xStep + xStep / 2,
        0,
        min[2] + j * zStep + zStep / 2,
      ]);
    }
  }

  return points;
};

// ============================================================================
// ElectricFieldLines 组件
// ============================================================================

export const ElectricFieldLines: React.FC<ElectricFieldLinesProps> = ({
  config,
  time,
  getElectricFieldAt,
  lineCount = 16,
  lineLength = 5,
  segments = 20,
  color = '#6366f1',
  opacity = 0.6,
  showArrows = true,
  bounds = { min: [-10, 0, -10], max: [10, 0, 10] },
}) => {
  // 生成电场线
  const fieldLines = useMemo(() => {
    const startPoints = generateGridPoints(bounds, lineCount);

    return startPoints.map((startPos) => ({
      points: generateFieldLine(startPos, getElectricFieldAt, time, lineLength, segments),
      startPos,
    }));
  }, [bounds, lineCount, getElectricFieldAt, time, lineLength, segments]);

  return (
    <group>
      {fieldLines.map((line, index) => {
        if (line.points.length < 2) return null;

        // 将点转换为 Vector3 数组
        const vectorPoints = line.points.map((p) => new THREE.Vector3(...p));

        return (
          <group key={index}>
            {/* 电场线 */}
            <Line
              points={vectorPoints}
              color={color}
              opacity={opacity}
              transparent
              lineWidth={1}
            />

            {/* 箭头 */}
            {showArrows && line.points.length >= 4 && (
              <ArrowHead
                position={line.points[Math.floor(line.points.length / 2)]}
                direction={line.points[Math.floor(line.points.length / 2) + 1]}
                color={color}
              />
            )}
          </group>
        );
      })}
    </group>
  );
};

// ============================================================================
// 箭头组件
// ============================================================================

interface ArrowHeadProps {
  position: [number, number, number];
  direction: [number, number, number];
  color: string;
  size?: number;
}

const ArrowHead: React.FC<ArrowHeadProps> = ({
  position,
  direction,
  color,
  size = 0.3,
}) => {
  const directionVec = useMemo(() => {
    const dir = new THREE.Vector3(...direction);
    dir.normalize();
    return dir;
  }, [direction]);

  return (
    <mesh position={position} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), directionVec)}>
      <coneGeometry args={[size / 2, size, 8]} />
      <meshStandardMaterial color={color} transparent opacity={0.8} />
    </mesh>
  );
};

export default ElectricFieldLines;
