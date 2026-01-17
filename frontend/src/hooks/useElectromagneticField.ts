/**
 * useElectromagneticField - 电磁场 Hook
 *
 * 提供电磁场计算与可视化功能:
 * - 时变电场和磁场
 * - 电磁感应（法拉第定律、楞次定律）
 * - 电荷在电磁场中的运动（洛伦兹力）
 * - 场线可视化
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 场类型
 */
export enum FieldType {
  ELECTRIC = 'electric',     // 电场
  MAGNETIC = 'magnetic',     // 磁场
}

/**
 * 时变场函数类型
 */
export type TimeVaryingFunction = (t: number) => number;

/**
 * 时变场配置
 */
export interface TimeVaryingFieldConfig {
  /** 场类型 */
  type: FieldType;
  /** 场函数（时间 -> 场强） */
  function: TimeVaryingFunction;
  /** 场方向 */
  direction: [number, number, number];
  /** 相位偏移 */
  phase?: number;
  /** 角频率 */
  angularFrequency?: number;
  /** 振幅 */
  amplitude?: number;
}

/**
 * 电场状态
 */
export interface ElectricField {
  /** 电场强度向量 E = (Ex, Ey, Ez) */
  strength: [number, number, number];
  /** 电势 φ */
  potential?: number;
  /** 电场线密度 */
  lineDensity?: number;
}

/**
 * 磁场状态
 */
export interface MagneticField {
  /** 磁感应强度向量 B = (Bx, By, Bz) */
  strength: [number, number, number];
  /** 磁通量 Φ */
  flux?: number;
  /** 磁场线密度 */
  lineDensity?: number;
}

/**
 * 电荷状态
 */
export interface ChargeState {
  /** 电荷 ID */
  id: string;
  /** 电荷量（库仑） */
  charge: number;
  /** 质量（kg） */
  mass: number;
  /** 位置 */
  position: [number, number, number];
  /** 速度 */
  velocity: [number, number, number];
  /** 加速度 */
  acceleration?: [number, number, number];
  /** 轨迹历史 */
  trajectory?: Array<[number, number, number]>;
}

/**
 * 洛伦兹力
 */
export interface LorentzForce {
  /** 力向量 F = (Fx, Fy, Fz) */
  force: [number, number, number];
  /** 电场力分量 Fe = qE */
  electricForce?: [number, number, number];
  /** 磁场力分量 Fm = q(v × B) */
  magneticForce?: [number, number, number];
}

/**
 * 电磁感应数据
 */
export interface ElectromagneticInduction {
  /** 磁通量 Φ */
  flux: number;
  /** 磁通量变化率 dΦ/dt */
  fluxChangeRate: number;
  /** 感应电动势 ε = -dΦ/dt */
  emf: number;
  /** 感应电流方向 */
  currentDirection?: 'clockwise' | 'counterclockwise';
}

// ============================================================================
// 常用场函数
// ============================================================================

/**
 * 正弦函数: A * sin(ωt + φ)
 */
export const sineFunction = (amplitude: number, angularFrequency: number, phase: number = 0): TimeVaryingFunction => {
  return (t: number) => amplitude * Math.sin(angularFrequency * t + phase);
};

/**
 * 余弦函数: A * cos(ωt + φ)
 */
export const cosineFunction = (amplitude: number, angularFrequency: number, phase: number = 0): TimeVaryingFunction => {
  return (t: number) => amplitude * Math.cos(angularFrequency * t + phase);
};

/**
 * 恒定场: A
 */
export const constantFunction = (amplitude: number): TimeVaryingFunction => {
  return () => amplitude;
};

/**
 * 线性增长场: A * t
 */
export const linearFunction = (slope: number): TimeVaryingFunction => {
  return (t: number) => slope * t;
};

/**
 * 指数衰减场: A * e^(-λt)
 */
export const exponentialDecayFunction = (amplitude: number, decayConstant: number): TimeVaryingFunction => {
  return (t: number) => amplitude * Math.exp(-decayConstant * t);
};

// ============================================================================
// 物理计算函数
// ============================================================================

/**
 * 计算电场强度
 * @param position 空间位置
 * @param charges 电荷列表
 * @param time 时间
 * @returns 电场强度向量
 */
export const calculateElectricField = (
  position: [number, number, number],
  charges: ChargeState[],
  time?: number
): [number, number, number] => {
  const E = [0, 0, 0] as [number, number, number];
  const k = 8.99e9; // 库仑常数 (N·m²/C²)

  charges.forEach((charge) => {
    const r = new THREE.Vector3(
      position[0] - charge.position[0],
      position[1] - charge.position[1],
      position[2] - charge.position[2]
    );
    const distance = r.length();

    if (distance < 1e-6) return; // 避免除零

    // E = k * q / r²
    const magnitude = (k * charge.charge) / (distance * distance);
    r.normalize().multiplyScalar(magnitude);

    E[0] += r.x;
    E[1] += r.y;
    E[2] += r.z;
  });

  return E;
};

/**
 * 计算无限长直导线的磁场
 * @param position 空间位置
 * @param current 电流强度（安培）
 * @param wireDirection 导线方向
 * @returns 磁感应强度向量
 */
export const calculateMagneticFieldWire = (
  position: [number, number, number],
  current: number,
  wireDirection: [number, number, number] = [0, 0, 1]
): [number, number, number] => {
  const μ0 = 4 * Math.PI * 1e-7; // 真空磁导率

  const pos = new THREE.Vector3(...position);
  const wire = new THREE.Vector3(...wireDirection).normalize();

  // 计算到导线的垂直距离
  const projection = pos.clone().projectOnVector(wire);
  const perpendicular = pos.clone().sub(projection);
  const distance = perpendicular.length();

  if (distance < 1e-6) return [0, 0, 0];

  // B = (μ0 * I) / (2π * r)
  const magnitude = (μ0 * current) / (2 * Math.PI * distance);

  // 方向：右手定则
  const direction = new THREE.Vector3()
    .crossVectors(wire, perpendicular)
    .normalize()
    .multiplyScalar(magnitude);

  return [direction.x, direction.y, direction.z];
};

/**
 * 计算洛伦兹力
 * F = q(E + v × B)
 * @param charge 电荷
 * @param velocity 速度
 * @param electricField 电场强度
 * @param magneticField 磁感应强度
 * @returns 洛伦兹力
 */
export const calculateLorentzForce = (
  charge: number,
  velocity: [number, number, number],
  electricField: [number, number, number],
  magneticField: [number, number, number]
): LorentzForce => {
  const v = new THREE.Vector3(...velocity);
  const E = new THREE.Vector3(...electricField);
  const B = new THREE.Vector3(...magneticField);

  // 电场力 Fe = qE
  const Fe = E.clone().multiplyScalar(charge);
  const electricForce = [Fe.x, Fe.y, Fe.z] as [number, number, number];

  // 磁场力 Fm = q(v × B)
  const vCrossB = new THREE.Vector3().crossVectors(v, B);
  const Fm = vCrossB.multiplyScalar(charge);
  const magneticForce = [Fm.x, Fm.y, Fm.z] as [number, number, number];

  // 总力 F = Fe + Fm
  const F = Fe.clone().add(Fm);
  const force = [F.x, F.y, F.z] as [number, number, number];

  return {
    force,
    electricForce,
    magneticForce,
  };
};

/**
 * 计算磁通量
 * Φ = ∫B·dA = B·A·cos(θ)
 * @param magneticField 磁感应强度
 * @param area 面积向量（法向量 * 面积）
 * @returns 磁通量
 */
export const calculateMagneticFlux = (
  magneticField: [number, number, number],
  area: [number, number, number]
): number => {
  const B = new THREE.Vector3(...magneticField);
  const A = new THREE.Vector3(...area);
  return B.dot(A);
};

/**
 * 计算感应电动势
 * ε = -dΦ/dt
 * @param fluxHistory 磁通量历史 [(时间, 磁通量), ...]
 * @param currentTime 当前时间
 * @returns 感应电动势
 */
export const calculateInducedEMF = (
  fluxHistory: Array<[number, number]>,
  currentTime: number
): { emf: number; fluxChangeRate: number } => {
  if (fluxHistory.length < 2) {
    return { emf: 0, fluxChangeRate: 0 };
  }

  // 获取最近的两个点
  const recent = fluxHistory.slice(-2);
  const [t1, Φ1] = recent[0];
  const [t2, Φ2] = recent[1];

  // 计算变化率 dΦ/dt
  const fluxChangeRate = (Φ2 - Φ1) / (t2 - t1);

  // 法拉第定律: ε = -dΦ/dt
  const emf = -fluxChangeRate;

  return { emf, fluxChangeRate };
};

// ============================================================================
// useElectromagneticField Hook
// ============================================================================

/**
 * useElectromagneticField Hook 返回值
 */
export interface UseElectromagneticFieldReturn {
  /** 时变场配置 */
  electricFieldConfig: TimeVaryingFieldConfig | null;
  magneticFieldConfig: TimeVaryingFieldConfig | null;
  /** 当前时间 */
  currentTime: number;
  /** 电荷列表 */
  charges: ChargeState[];
  /** 磁通量历史 */
  fluxHistory: Array<[number, number]>;

  /** 场计算 */
  getElectricFieldAt: (position: [number, number, number], time?: number) => ElectricField;
  getMagneticFieldAt: (position: [number, number, number], time?: number) => MagneticField;
  getTimeVaryingField: (config: TimeVaryingFieldConfig, time: number) => number;

  /** 电荷管理 */
  addCharge: (charge: Omit<ChargeState, 'id' | 'trajectory'>) => string;
  removeCharge: (chargeId: string) => void;
  updateCharge: (chargeId: string, updates: Partial<ChargeState>) => void;
  getChargeState: (chargeId: string) => ChargeState | null;

  /** 电磁感应 */
  calculateInduction: (area: [number, number, number]) => ElectromagneticInduction;

  /** 洛伦兹力 */
  calculateLorentzForceAt: (chargeId: string) => LorentzForce;

  /** 配置管理 */
  setElectricField: (config: TimeVaryingFieldConfig) => void;
  setMagneticField: (config: TimeVaryingFieldConfig) => void;
  clearFields: () => void;
  setTime: (time: number) => void;
}

/**
 * 生成电荷 ID
 */
const generateChargeId = (): string => {
  return `charge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * useElectromagneticField - 电磁场 Hook
 *
 * @returns 电磁场 API
 *
 * @example
 * ```tsx
 * function ElectromagneticSimulation() {
 *   const {
 *     electricFieldConfig,
 *     charges,
 *     getElectricFieldAt,
 *     getMagneticFieldAt,
 *     addCharge,
 *     calculateLorentzForceAt,
 *   } = useElectromagneticField();
 *
 *   // 设置时变电场
 *   useEffect(() => {
 *     setElectricField({
 *       type: FieldType.ELECTRIC,
 *       function: sineFunction(1000, 2 * Math.PI), // 1Hz 正弦场
 *       direction: [0, 1, 0],
 *     });
 *   }, []);
 *
 *   // 添加电荷
 *   const addElectron = () => {
 *     addCharge({
 *       charge: -1.6e-19,
 *       mass: 9.11e-31,
 *       position: [0, 0, 0],
 *       velocity: [1e6, 0, 0],
 *     });
 *   };
 *
 *   return (
 *     <Canvas>
 *       <ElectricFieldLines config={electricFieldConfig} time={currentTime} />
 *       <ChargesRenderer charges={charges} />
 *     </Canvas>
 *   );
 * }
 * ```
 */
export function useElectromagneticField(): UseElectromagneticFieldReturn {
  const [electricFieldConfig, setElectricFieldConfig] = useState<TimeVaryingFieldConfig | null>(null);
  const [magneticFieldConfig, setMagneticFieldConfig] = useState<TimeVaryingFieldConfig | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [charges, setCharges] = useState<ChargeState[]>([]);
  const [fluxHistory, setFluxHistory] = useState<Array<[number, number]>>([]);

  const chargesRef = useRef(charges);
  chargesRef.current = charges;

  // ============================================================================
  // 场计算
  // ============================================================================

  /**
   * 获取时变场的当前值
   */
  const getTimeVaryingField = useCallback((
    config: TimeVaryingFieldConfig,
    time: number
  ): number => {
    return config.function(time);
  }, []);

  /**
   * 获取指定位置的电场
   */
  const getElectricFieldAt = useCallback((
    position: [number, number, number],
    time: number = currentTime
  ): ElectricField => {
    let strength: [number, number, number] = [0, 0, 0];

    // 叠加时变场
    if (electricFieldConfig) {
      const magnitude = getTimeVaryingField(electricFieldConfig, time);
      const direction = new THREE.Vector3(...electricFieldConfig.direction).normalize();
      strength = [
        direction.x * magnitude,
        direction.y * magnitude,
        direction.z * magnitude,
      ] as [number, number, number];
    }

    // 叠加点电荷产生的电场
    const pointChargeField = calculateElectricField(position, chargesRef.current, time);
    strength = [
      strength[0] + pointChargeField[0],
      strength[1] + pointChargeField[1],
      strength[2] + pointChargeField[2],
    ] as [number, number, number];

    return { strength };
  }, [electricFieldConfig, currentTime, getTimeVaryingField]);

  /**
   * 获取指定位置的磁场
   */
  const getMagneticFieldAt = useCallback((
    position: [number, number, number],
    time: number = currentTime
  ): MagneticField => {
    let strength: [number, number, number] = [0, 0, 0];

    // 叠加时变场
    if (magneticFieldConfig) {
      const magnitude = getTimeVaryingField(magneticFieldConfig, time);
      const direction = new THREE.Vector3(...magneticFieldConfig.direction).normalize();
      strength = [
        direction.x * magnitude,
        direction.y * magnitude,
        direction.z * magnitude,
      ] as [number, number, number];
    }

    return { strength };
  }, [magneticFieldConfig, currentTime, getTimeVaryingField]);

  // ============================================================================
  // 电荷管理
  // ============================================================================

  /**
   * 添加电荷
   */
  const addCharge = useCallback((
    charge: Omit<ChargeState, 'id' | 'trajectory'>
  ): string => {
    const chargeId = generateChargeId();
    const newCharge: ChargeState = {
      ...charge,
      id: chargeId,
      trajectory: [charge.position],
    };

    setCharges((prev) => [...prev, newCharge]);
    return chargeId;
  }, []);

  /**
   * 移除电荷
   */
  const removeCharge = useCallback((chargeId: string) => {
    setCharges((prev) => prev.filter((c) => c.id !== chargeId));
  }, []);

  /**
   * 更新电荷
   */
  const updateCharge = useCallback((chargeId: string, updates: Partial<ChargeState>) => {
    setCharges((prev) => prev.map((c) => {
      if (c.id === chargeId) {
        const updated = { ...c, ...updates };
        // 更新轨迹
        if (updates.position) {
          updated.trajectory = [...(c.trajectory || []), updates.position];
          // 限制轨迹长度
          if (updated.trajectory.length > 1000) {
            updated.trajectory = updated.trajectory.slice(-1000);
          }
        }
        return updated;
      }
      return c;
    }));
  }, []);

  /**
   * 获取电荷状态
   */
  const getChargeState = useCallback((chargeId: string): ChargeState | null => {
    return chargesRef.current.find((c) => c.id === chargeId) || null;
  }, []);

  // ============================================================================
  // 电磁感应
  // ============================================================================

  /**
   * 计算电磁感应
   */
  const calculateInduction = useCallback((
    area: [number, number, number]
  ): ElectromagneticInduction => {
    const magneticField = getMagneticFieldAt([0, 0, 0], currentTime);
    const flux = calculateMagneticFlux(magneticField.strength, area);

    // 更新磁通量历史
    setFluxHistory((prev) => {
      const newHistory = [...prev, [currentTime, flux]];
      // 限制历史长度
      if (newHistory.length > 100) {
        return newHistory.slice(-100);
      }
      return newHistory;
    });

    // 计算感应电动势
    const { emf, fluxChangeRate } = calculateInducedEMF(fluxHistory, currentTime);

    // 判断电流方向（楞次定律）
    let currentDirection: 'clockwise' | 'counterclockwise' | undefined;
    if (Math.abs(fluxChangeRate) > 1e-10) {
      currentDirection = fluxChangeRate > 0 ? 'counterclockwise' : 'clockwise';
    }

    return {
      flux,
      fluxChangeRate,
      emf,
      currentDirection,
    };
  }, [getMagneticFieldAt, currentTime, fluxHistory]);

  // ============================================================================
  // 洛伦兹力
  // ============================================================================

  /**
   * 计算洛伦兹力
   */
  const calculateLorentzForceAt = useCallback((chargeId: string): LorentzForce => {
    const charge = getChargeState(chargeId);
    if (!charge) {
      return { force: [0, 0, 0] };
    }

    const electricField = getElectricFieldAt(charge.position, currentTime);
    const magneticField = getMagneticFieldAt(charge.position, currentTime);

    return calculateLorentzForce(
      charge.charge,
      charge.velocity,
      electricField.strength,
      magneticField.strength
    );
  }, [getChargeState, getElectricFieldAt, getMagneticFieldAt, currentTime]);

  // ============================================================================
  // 配置管理
  // ============================================================================

  /**
   * 设置电场
   */
  const setElectricField = useCallback((config: TimeVaryingFieldConfig) => {
    setElectricFieldConfig(config);
  }, []);

  /**
   * 设置磁场
   */
  const setMagneticField = useCallback((config: TimeVaryingFieldConfig) => {
    setMagneticFieldConfig(config);
  }, []);

  /**
   * 清空所有场
   */
  const clearFields = useCallback(() => {
    setElectricFieldConfig(null);
    setMagneticFieldConfig(null);
    setFluxHistory([]);
  }, []);

  /**
   * 设置时间
   */
  const setTime = useCallback((time: number) => {
    setCurrentTime(time);
  }, []);

  return {
    electricFieldConfig,
    magneticFieldConfig,
    currentTime,
    charges,
    fluxHistory,
    getElectricFieldAt,
    getMagneticFieldAt,
    getTimeVaryingField,
    addCharge,
    removeCharge,
    updateCharge,
    getChargeState,
    calculateInduction,
    calculateLorentzForceAt,
    setElectricField,
    setMagneticField,
    clearFields,
    setTime,
  };
}

// 导出物理常数
export const PHYSICS_CONSTANTS = {
  COULOMB_CONSTANT: 8.99e9,      // k (N·m²/C²)
  VACUUM_PERMEABILITY: 4 * Math.PI * 1e-7,  // μ0 (T·m/A)
  ELECTRON_CHARGE: -1.6e-19,     // e (C)
  ELECTRON_MASS: 9.11e-31,       // me (kg)
  PROTON_CHARGE: 1.6e-19,        // e (C)
  PROTON_MASS: 1.67e-27,         // mp (kg)
};
