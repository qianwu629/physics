/**
 * MeasurementOverlay - 测量结果可视化组件
 *
 * 在 3D 场景中显示测量标记、线条和标签
 */

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, Line } from '@react-three/drei';
import * as THREE from 'three';
import {
  Measurement,
  MeasurementType,
  DistanceMeasurement,
  AngleMeasurement,
  VelocityMeasurement,
} from '@/hooks/useMeasurementTool';

/**
 * 测量标记组件
 */
interface MeasurementMarkerProps {
  position: THREE.Vector3;
  label?: string;
  color?: string;
  index?: number;
}

function MeasurementMarker({ position, label, color = '#6366f1', index }: MeasurementMarkerProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  return (
    <group position={position}>
      {/* 标记球 */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
      </mesh>

      {/* 标签 */}
      {label && (
        <Text
          position={[0.15, 0.15, 0]}
          fontSize={0.2}
          color={color}
          anchorX="left"
          anchorY="middle"
        >
          {label}
        </Text>
      )}

      {/* 序号 */}
      {index !== undefined && (
        <Text
          position={[0, 0.15, 0]}
          fontSize={0.15}
          color="white"
          anchorX="center"
          anchorY="bottom"
        >
          {index + 1}
        </Text>
      )}
    </group>
  );
}

/**
 * 距离测量可视化组件
 */
interface DistanceMeasurementVisualizationProps {
  measurement: DistanceMeasurement;
}

function DistanceMeasurementVisualization({ measurement }: DistanceMeasurementVisualizationProps) {
  const { point1, point2, distance } = measurement;

  // 创建线条
  const points = [point1.position, point2.position];
  const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);

  // 计算中点
  const midPoint = new THREE.Vector3().addVectors(point1.position, point2.position).multiplyScalar(0.5);

  return (
    <group>
      {/* 标记点 */}
      <MeasurementMarker position={point1.position} index={0} color="#6366f1" />
      <MeasurementMarker position={point2.position} index={1} color="#6366f1" />

      {/* 连接线 */}
      <Line points={[point1.position, point2.position]} color="#6366f1" lineWidth={2} opacity={0.8} transparent />
      

      {/* 距离标签 */}
      <Text
        position={[midPoint.x, midPoint.y + 0.3, midPoint.z]}
        fontSize={0.25}
        color="#6366f1"
        anchorX="center"
        anchorY="bottom"
      >
        {distance.toFixed(2)} m
      </Text>
    </group>
  );
}

/**
 * 角度测量可视化组件
 */
interface AngleMeasurementVisualizationProps {
  measurement: AngleMeasurement;
}

function AngleMeasurementVisualization({ measurement }: AngleMeasurementVisualizationProps) {
  const { point1, point2, point3, angleDegrees } = measurement;

  // 创建线条
  const points = [
    point1.position,
    point2.position,
    point1.position,
    point3.position,
  ];
  const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);

  return (
    <group>
      {/* 标记点 */}
      <MeasurementMarker position={point1.position} label="顶点" color="#f59e0b" />
      <MeasurementMarker position={point2.position} index={0} color="#f59e0b" />
      <MeasurementMarker position={point3.position} index={1} color="#f59e0b" />

      {/* 连接线 */}
      <Line points={[point1.position, point2.position]} color="#f59e0b" lineWidth={2} opacity={0.8} transparent />
      

      {/* 角度标签 */}
      <Text
        position={[point1.position.x, point1.position.y + 0.5, point1.position.z]}
        fontSize={0.25}
        color="#f59e0b"
        anchorX="center"
        anchorY="bottom"
      >
        {angleDegrees.toFixed(1)}°
      </Text>
    </group>
  );
}

/**
 * 速度测量可视化组件
 */
interface VelocityMeasurementVisualizationProps {
  measurement: VelocityMeasurement;
}

function VelocityMeasurementVisualization({ measurement }: VelocityMeasurementVisualizationProps) {
  const { point1, point2, velocity, velocityVector } = measurement;

  // 计算中点
  const midPoint = new THREE.Vector3().addVectors(point1.position, point2.position).multiplyScalar(0.5);

  // 创建线条
  const points = [point1.position, point2.position];
  const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);

  // 创建箭头（表示速度方向）
  const arrowLength = velocityVector.length() > 0 ? velocityVector.clone().normalize().multiplyScalar(0.5) : new THREE.Vector3(0.5, 0, 0);

  return (
    <group>
      {/* 标记点 */}
      <MeasurementMarker position={point1.position} label="起点" color="#10b981" />
      <MeasurementMarker position={point2.position} label="终点" color="#10b981" />

      {/* 路径线 */}
      <Line points={[point1.position, point2.position]} color="#10b981" lineWidth={2} opacity={0.8} transparent />
      

      {/* 速度箭头 */}
      <arrowHelper
        args={[
          arrowLength,
          new THREE.Vector3(0, 1, 0),
          0.3,
          0x10b981,
          0x10b981,
        ]}
        position={midPoint}
      />

      {/* 速度标签 */}
      <Text
        position={[midPoint.x, midPoint.y + 0.5, midPoint.z]}
        fontSize={0.25}
        color="#10b981"
        anchorX="center"
        anchorY="bottom"
      >
        {velocity.toFixed(2)} m/s
      </Text>
    </group>
  );
}

/**
 * 测量结果叠加层组件
 */
interface MeasurementOverlayProps {
  measurements: Measurement[];
}

export function MeasurementOverlay({ measurements }: MeasurementOverlayProps) {
  return (
    <group>
      {measurements.map((measurement) => {
        switch (measurement.type) {
          case MeasurementType.DISTANCE:
            return (
              <DistanceMeasurementVisualization
                key={measurement.id}
                measurement={measurement as DistanceMeasurement}
              />
            );

          case MeasurementType.ANGLE:
            return (
              <AngleMeasurementVisualization
                key={measurement.id}
                measurement={measurement as AngleMeasurement}
              />
            );

          case MeasurementType.VELOCITY:
            return (
              <VelocityMeasurementVisualization
                key={measurement.id}
                measurement={measurement as VelocityMeasurement}
              />
            );

          default:
            return null;
        }
      })}
    </group>
  );
}

/**
 * 测量点标记组件（测量过程中显示）
 */
interface MeasurementPointsProps {
  points: Array<{
    id: string;
    position: THREE.Vector3;
  }>;
  activeType: MeasurementType | null;
}

export function MeasurementPoints({ points, activeType }: MeasurementPointsProps) {
  const colors = {
    [MeasurementType.DISTANCE]: '#6366f1',
    [MeasurementType.ANGLE]: '#f59e0b',
    [MeasurementType.VELOCITY]: '#10b981',
  };

  return (
    <>
      {points.map((point, index) => (
        <MeasurementMarker
          key={point.id}
          position={point.position}
          index={index}
          color={activeType ? colors[activeType] : '#6366f1'}
        />
      ))}
    </>
  );
}
