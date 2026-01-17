/**
 * VectorVisualization - 向量可视化组件
 *
 * 用于在 3D 场景中可视化向量（力、速度等），支持：
 * - 自定义颜色
 * - 自定义箭头样式
 * - 标签显示
 * - 多向量显示
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ArrowHelper, Vector3, Group } from 'three';
import { Text } from '@react-three/drei';

export interface VectorData {
  /** 向量起点 */
  origin: [number, number, number];
  /** 向量方向和大小 */
  direction: [number, number, number];
  /** 向量颜色 */
  color?: string;
  /** 向量标签 */
  label?: string;
  /** 箭头长度 */
  length?: number;
  /** 箭头颜色 */
  arrowColor?: string;
}

export interface VectorArrowProps extends VectorData {
  /** 是否显示标签 */
  showLabel?: boolean;
  /** 标签偏移 */
  labelOffset?: [number, number, number];
}

/**
 * VectorArrow - 单个向量箭头组件
 */
export function VectorArrow({
  origin,
  direction,
  color = '#ef4444',
  label,
  length,
  arrowColor,
  showLabel = true,
  labelOffset = [0, 0.5, 0],
}: VectorArrowProps) {
  const groupRef = useRef<Group>(null);
  const arrowRef = useRef<ArrowHelper>(null);

  // 计算实际长度
  const actualLength = length ?? new Vector3(...direction).length();

  // 标准化方向
  const normalizedDirection = new Vector3(...direction).normalize();

  // 创建箭头
  const arrow = new ArrowHelper(
    normalizedDirection,
    new Vector3(...origin),
    actualLength,
    color,
    actualLength * 0.2, // 箭头头部长度
    actualLength * 0.1 // 箭头头部宽度
  );

  // 更新箭头颜色（如果需要）
  if (arrowColor) {
    arrow.setColor(new Vector3(...origin), color);
  }

  return (
    <group ref={groupRef}>
      <primitive object={arrow} />

      {/* 标签 */}
      {showLabel && label && (
        <Text
          position={[
            origin[0] + direction[0] * 0.5 + labelOffset[0],
            origin[1] + direction[1] * 0.5 + labelOffset[1],
            origin[2] + direction[2] * 0.5 + labelOffset[2],
          ]}
          fontSize={0.2}
          color={color}
          anchorX="center"
          anchorY="bottom"
        >
          {label}
        </Text>
      )}
    </group>
  );
}

export interface VectorVisualizationProps {
  /** 向量数组 */
  vectors: VectorData[];
  /** 是否显示标签 */
  showLabels?: boolean;
  /** 全局标签偏移 */
  labelOffset?: [number, number, number];
}

/**
 * VectorVisualization - 向量可视化组件
 */
export function VectorVisualization({
  vectors,
  showLabels = true,
  labelOffset = [0, 0.5, 0],
}: VectorVisualizationProps) {
  return (
    <group>
      {vectors.map((vector, index) => (
        <VectorArrow
          key={index}
          {...vector}
          showLabel={showLabels}
          labelOffset={labelOffset}
        />
      ))}
    </group>
  );
}

/**
 * ForceVector - 力向量组件
 */
export interface ForceVectorProps extends Omit<VectorArrowProps, 'color'> {
  /** 力的大小（N） */
  magnitude: number;
}

export function ForceVector({
  magnitude,
  origin,
  direction,
  label,
  showLabel = true,
  labelOffset,
}: ForceVectorProps) {
  // 力向量默认使用红色
  const forceColor = '#ef4444';

  // 计算显示的长度（按比例缩放）
  const displayLength = Math.min(magnitude * 0.1, 5); // 限制最大长度

  // 标准化方向并应用缩放
  const normalizedDirection = new Vector3(...direction).normalize();
  const scaledDirection = normalizedDirection.multiplyScalar(displayLength);
  const displayDirection = scaledDirection.toArray() as [number, number, number];

  return (
    <VectorArrow
      origin={origin}
      direction={displayDirection}
      color={forceColor}
      label={label ?? `F = ${magnitude.toFixed(2)} N`}
      showLabel={showLabel}
      labelOffset={labelOffset}
    />
  );
}

/**
 * VelocityVector - 速度向量组件
 */
export interface VelocityVectorProps extends Omit<VectorArrowProps, 'color'> {
  /** 速度的大小（m/s） */
  magnitude: number;
}

export function VelocityVector({
  magnitude,
  origin,
  direction,
  label,
  showLabel = true,
  labelOffset,
}: VelocityVectorProps) {
  // 速度向量默认使用绿色
  const velocityColor = '#10b981';

  // 计算显示的长度（按比例缩放）
  const displayLength = Math.min(magnitude * 0.2, 5); // 限制最大长度

  // 标准化方向并应用缩放
  const normalizedDirection = new Vector3(...direction).normalize();
  const scaledDirection = normalizedDirection.multiplyScalar(displayLength);
  const displayDirection = scaledDirection.toArray() as [number, number, number];

  return (
    <VectorArrow
      origin={origin}
      direction={displayDirection}
      color={velocityColor}
      label={label ?? `v = ${magnitude.toFixed(2)} m/s`}
      showLabel={showLabel}
      labelOffset={labelOffset}
    />
  );
}

/**
 * AccelerationVector - 加速度向量组件
 */
export interface AccelerationVectorProps extends Omit<VectorArrowProps, 'color'> {
  /** 加速度的大小（m/s²） */
  magnitude: number;
}

export function AccelerationVector({
  magnitude,
  origin,
  direction,
  label,
  showLabel = true,
  labelOffset,
}: AccelerationVectorProps) {
  // 加速度向量默认使用橙色
  const accelerationColor = '#f59e0b';

  // 计算显示的长度（按比例缩放）
  const displayLength = Math.min(magnitude * 0.3, 5); // 限制最大长度

  // 标准化方向并应用缩放
  const normalizedDirection = new Vector3(...direction).normalize();
  const scaledDirection = normalizedDirection.multiplyScalar(displayLength);
  const displayDirection = scaledDirection.toArray() as [number, number, number];

  return (
    <VectorArrow
      origin={origin}
      direction={displayDirection}
      color={accelerationColor}
      label={label ?? `a = ${magnitude.toFixed(2)} m/s²`}
      showLabel={showLabel}
      labelOffset={labelOffset}
    />
  );
}
