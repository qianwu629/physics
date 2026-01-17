/**
 * useMeasurementTool - 测量工具 Hook
 *
 * 功能:
 * - 距离测量（两点之间）
 * - 角度测量（三点之间）
 * - 速度测量（物体移动速度）
 * - 支持多次测量
 * - 可视化测量结果
 */

import { useState, useCallback, useRef } from 'react';
import * as THREE from 'three';

/**
 * 测量类型
 */
export enum MeasurementType {
  DISTANCE = 'distance',
  ANGLE = 'angle',
  VELOCITY = 'velocity',
}

/**
 * 测量点
 */
export interface MeasurementPoint {
  id: string;
  position: THREE.Vector3;
  timestamp: number;
}

/**
 * 距离测量结果
 */
export interface DistanceMeasurement {
  id: string;
  type: MeasurementType.DISTANCE;
  point1: MeasurementPoint;
  point2: MeasurementPoint;
  distance: number;
}

/**
 * 角度测量结果
 */
export interface AngleMeasurement {
  id: string;
  type: MeasurementType.ANGLE;
  point1: MeasurementPoint; // 顶点
  point2: MeasurementPoint; // 边1
  point3: MeasurementPoint; // 边2
  angle: number; // 弧度
  angleDegrees: number; // 度数
}

/**
 * 速度测量结果
 */
export interface VelocityMeasurement {
  id: string;
  type: MeasurementType.VELOCITY;
  bodyId: string;
  point1: MeasurementPoint;
  point2: MeasurementPoint;
  timeDelta: number; // 秒
  velocity: number; // m/s
  velocityVector: THREE.Vector3;
}

export type Measurement = DistanceMeasurement | AngleMeasurement | VelocityMeasurement;

/**
 * 测量工具配置
 */
export interface MeasurementToolConfig {
  /** 是否启用 */
  enabled?: boolean;
  /** 最大测量点数（0 表示无限制） */
  maxPoints?: number;
  /** 是否自动清除旧测量 */
  autoClear?: boolean;
}

/**
 * useMeasurementTool Hook
 *
 * @param config 工具配置
 * @returns 测量工具对象
 */
export function useMeasurementTool(config: MeasurementToolConfig = {}) {
  const {
    enabled = true,
    maxPoints = 0,
    autoClear = false,
  } = config;

  const [activeType, setActiveType] = useState<MeasurementType | null>(null);
  const [points, setPoints] = useState<MeasurementPoint[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [isMeasuring, setIsMeasuring] = useState(false);

  const measurementIdRef = useRef(0);

  /**
   * 开始测量
   */
  const startMeasurement = useCallback((type: MeasurementType) => {
    if (!enabled) return;

    setActiveType(type);
    setPoints([]);
    setIsMeasuring(true);
  }, [enabled]);

  /**
   * 添加测量点
   */
  const addPoint = useCallback((position: THREE.Vector3) => {
    if (!enabled || !activeType) return null;

    const newPoint: MeasurementPoint = {
      id: `point-${Date.now()}-${Math.random()}`,
      position: position.clone(),
      timestamp: Date.now(),
    };

    const newPoints = [...points, newPoint];

    // 检查是否达到点数限制
    if (maxPoints > 0 && newPoints.length >= maxPoints) {
      setIsMeasuring(false);
    }

    setPoints(newPoints);

    // 根据测量类型和点数创建测量结果
    let newMeasurement: Measurement | null = null;

    switch (activeType) {
      case MeasurementType.DISTANCE:
        if (newPoints.length === 2) {
          newMeasurement = createDistanceMeasurement(newPoints[0], newPoints[1]);
          setIsMeasuring(false);
          setPoints([]);
        }
        break;

      case MeasurementType.ANGLE:
        if (newPoints.length === 3) {
          newMeasurement = createAngleMeasurement(newPoints[0], newPoints[1], newPoints[2]);
          setIsMeasuring(false);
          setPoints([]);
        }
        break;

      case MeasurementType.VELOCITY:
        // 速度测量需要 bodyId，在另一个方法中处理
        break;
    }

    if (newMeasurement) {
      if (autoClear) {
        setMeasurements([newMeasurement]);
      } else {
        setMeasurements(prev => [...prev, newMeasurement]);
      }
    }

    return newPoint;
  }, [enabled, activeType, points, maxPoints, autoClear]);

  /**
   * 创建距离测量
   */
  const createDistanceMeasurement = useCallback((
    point1: MeasurementPoint,
    point2: MeasurementPoint
  ): DistanceMeasurement => {
    const distance = point1.position.distanceTo(point2.position);

    return {
      id: `measurement-${measurementIdRef.current++}`,
      type: MeasurementType.DISTANCE,
      point1,
      point2,
      distance,
    };
  }, []);

  /**
   * 创建角度测量
   */
  const createAngleMeasurement = useCallback((
    point1: MeasurementPoint,
    point2: MeasurementPoint,
    point3: MeasurementPoint
  ): AngleMeasurement => {
    // point1 是顶点
    // point2 和 point3 定义两条边
    const vertex = point1.position;
    const edge1 = new THREE.Vector3().subVectors(point2.position, vertex);
    const edge2 = new THREE.Vector3().subVectors(point3.position, vertex);

    // 计算角度（使用点积公式）
    const dot = edge1.dot(edge2);
    const len1 = edge1.length();
    const len2 = edge2.length();
    const angleRad = Math.acos(dot / (len1 * len2));
    const angleDeg = (angleRad * 180) / Math.PI;

    return {
      id: `measurement-${measurementIdRef.current++}`,
      type: MeasurementType.ANGLE,
      point1,
      point2,
      point3,
      angle: angleRad,
      angleDegrees: angleDeg,
    };
  }, []);

  /**
   * 创建速度测量
   */
  const createVelocityMeasurement = useCallback((
    bodyId: string,
    point1: MeasurementPoint,
    point2: MeasurementPoint
  ): VelocityMeasurement => {
    const timeDelta = (point2.timestamp - point1.timestamp) / 1000; // 转换为秒
    const positionDelta = new THREE.Vector3().subVectors(point2.position, point1.position);
    const velocityVector = positionDelta.clone().divideScalar(timeDelta);
    const velocity = velocityVector.length();

    return {
      id: `measurement-${measurementIdRef.current++}`,
      type: MeasurementType.VELOCITY,
      bodyId,
      point1,
      point2,
      timeDelta,
      velocity,
      velocityVector,
    };
  }, []);

  /**
   * 测量物体速度
   */
  const measureVelocity = useCallback((
    bodyId: string,
    position1: THREE.Vector3,
    position2: THREE.Vector3,
    timeDelta: number
  ) => {
    if (!enabled) return null;

    const point1: MeasurementPoint = {
      id: `point-${Date.now()}-1`,
      position: position1.clone(),
      timestamp: Date.now() - timeDelta * 1000,
    };

    const point2: MeasurementPoint = {
      id: `point-${Date.now()}-2`,
      position: position2.clone(),
      timestamp: Date.now(),
    };

    const newMeasurement = createVelocityMeasurement(bodyId, point1, point2);

    if (autoClear) {
      setMeasurements([newMeasurement]);
    } else {
      setMeasurements(prev => [...prev, newMeasurement]);
    }

    return newMeasurement;
  }, [enabled, autoClear, createVelocityMeasurement]);

  /**
   * 取消当前测量
   */
  const cancelMeasurement = useCallback(() => {
    setIsMeasuring(false);
    setPoints([]);
    setActiveType(null);
  }, []);

  /**
   * 清除所有测量
   */
  const clearMeasurements = useCallback(() => {
    setMeasurements([]);
    setPoints([]);
    setIsMeasuring(false);
    setActiveType(null);
  }, []);

  /**
   * 删除指定测量
   */
  const deleteMeasurement = useCallback((id: string) => {
    setMeasurements(prev => prev.filter(m => m.id !== id));
  }, []);

  return {
    /** 当前激活的测量类型 */
    activeType,
    /** 是否正在测量 */
    isMeasuring,
    /** 当前测量点 */
    points,
    /** 所有测量结果 */
    measurements,
    /** 开始测量 */
    startMeasurement,
    /** 添加测量点 */
    addPoint,
    /** 测量物体速度 */
    measureVelocity,
    /** 取消测量 */
    cancelMeasurement,
    /** 清除所有测量 */
    clearMeasurements,
    /** 删除指定测量 */
    deleteMeasurement,
  };
}
