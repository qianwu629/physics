/**
 * useElectromagneticField Hook 单元测试 (P3 扩展功能)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  useElectromagneticField,
  FieldType,
  sineFunction,
  cosineFunction,
  PHYSICS_CONSTANTS,
} from '../useElectromagneticField';

describe('useElectromagneticField', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('应该初始化为空场配置', () => {
    const { result } = renderHook(() => useElectromagneticField());
    
    expect(result.current.electricFieldConfig).toBeNull();
    expect(result.current.magneticFieldConfig).toBeNull();
    expect(result.current.charges).toEqual([]);
    expect(result.current.currentTime).toBe(0);
  });

  it('应该能够设置电场', () => {
    const { result } = renderHook(() => useElectromagneticField());
    
    act(() => {
      result.current.setElectricField({
        type: FieldType.ELECTRIC,
        function: sineFunction(1000, 2 * Math.PI),
        direction: [0, 1, 0] as [number, number, number],
      });
    });
    
    expect(result.current.electricFieldConfig).toBeDefined();
    expect(result.current.electricFieldConfig?.type).toBe(FieldType.ELECTRIC);
  });

  it('应该能够设置磁场', () => {
    const { result } = renderHook(() => useElectromagneticField());
    
    act(() => {
      result.current.setMagneticField({
        type: FieldType.MAGNETIC,
        function: cosineFunction(0.5, Math.PI),
        direction: [0, 0, 1] as [number, number, number],
      });
    });
    
    expect(result.current.magneticFieldConfig).toBeDefined();
    expect(result.current.magneticFieldConfig?.type).toBe(FieldType.MAGNETIC);
  });

  it('应该能够添加电荷', () => {
    const { result } = renderHook(() => useElectromagneticField());

    act(() => {
      result.current.addCharge({
        charge: -1.6e-19,
        mass: 9.11e-31,
        position: [0, 0, 0] as [number, number, number],
        velocity: [1e6, 0, 0] as [number, number, number],
      });
    });

    expect(result.current.charges).toHaveLength(1);
    expect(result.current.charges[0].charge).toBe(-1.6e-19);
    expect(result.current.charges[0].id).toMatch(/^charge_\d+_[a-z0-9]+$/);
  });

  it('应该能够移除电荷', () => {
    const { result } = renderHook(() => useElectromagneticField());

    let chargeId = '';
    act(() => {
      chargeId = result.current.addCharge({
        charge: -1.6e-19,
        mass: 9.11e-31,
        position: [0, 0, 0] as [number, number, number],
        velocity: [0, 0, 0] as [number, number, number],
      });

      result.current.removeCharge(chargeId);
    });

    expect(result.current.charges).toHaveLength(0);
  });

  it('应该能够计算电场', () => {
    const { result } = renderHook(() => useElectromagneticField());
    
    act(() => {
      result.current.setElectricField({
        type: FieldType.ELECTRIC,
        function: sineFunction(1000, 2 * Math.PI),
        direction: [0, 1, 0] as [number, number, number],
      });
      
      result.current.setTime(0); // t = 0, sin(0) = 0
    });
    
    const field = result.current.getElectricFieldAt([0, 0, 0] as [number, number, number]);
    expect(field).toBeDefined();
    expect(field[1]).toBeCloseTo(0, 5); // Y 方向，sin(0) = 0
  });

  it('应该能够计算磁场', () => {
    const { result } = renderHook(() => useElectromagneticField());
    
    act(() => {
      result.current.setMagneticField({
        type: FieldType.MAGNETIC,
        function: cosineFunction(0.5, Math.PI),
        direction: [0, 0, 1] as [number, number, number],
      });
      
      result.current.setTime(0); // t = 0, cos(0) = 1
    });
    
    const field = result.current.getMagneticFieldAt([0, 0, 0] as [number, number, number]);
    expect(field).toBeDefined();
    expect(field[2]).toBeCloseTo(0.5, 5); // Z 方向，cos(0) = 1, B = 0.5
  });

  it('应该能够计算洛伦兹力', () => {
    const { result } = renderHook(() => useElectromagneticField());

    let chargeId = '';
    act(() => {
      result.current.setElectricField({
        type: FieldType.ELECTRIC,
        function: sineFunction(1000, 2 * Math.PI),
        direction: [1, 0, 0] as [number, number, number],
      });

      result.current.setMagneticField({
        type: FieldType.MAGNETIC,
        function: () => 1,
        direction: [0, 0, 1] as [number, number, number],
      });

      chargeId = result.current.addCharge({
        charge: 1.6e-19,
        mass: 1.67e-27,
        position: [0, 0, 0] as [number, number, number],
        velocity: [1e6, 0, 0] as [number, number, number],
      });
    });

    const lorentzForce = result.current.calculateLorentzForceAt(chargeId);
    expect(lorentzForce.force).toBeDefined();
    expect(lorentzForce.electricForce).toBeDefined();
    expect(lorentzForce.magneticForce).toBeDefined();
  });

  it('应该能够计算电磁感应', () => {
    const { result } = renderHook(() => useElectromagneticField());
    
    act(() => {
      result.current.setMagneticField({
        type: FieldType.MAGNETIC,
        function: sineFunction(0.5, Math.PI),
        direction: [0, 0, 1] as [number, number, number],
      });
    });
    
    const induction = result.current.calculateInduction([0, 1, 0] as [number, number, number]);
    expect(induction.flux).toBeDefined();
    expect(induction.emf).toBeDefined();
  });

  it('应该能够设置时间', () => {
    const { result } = renderHook(() => useElectromagneticField());
    
    act(() => {
      result.current.setTime(5.0);
    });
    
    expect(result.current.currentTime).toBe(5.0);
  });

  it('物理常数应该正确', () => {
    expect(PHYSICS_CONSTANTS.COULOMB_CONSTANT).toBeCloseTo(8.99e9, 8);
    expect(PHYSICS_CONSTANTS.VACUUM_PERMEABILITY).toBeCloseTo(4 * Math.PI * 1e-7, 10);
    expect(PHYSICS_CONSTANTS.ELECTRON_CHARGE).toBeCloseTo(-1.6e-19, 20);
    expect(PHYSICS_CONSTANTS.ELECTRON_MASS).toBeCloseTo(9.11e-31, 33);
  });

  it('正弦函数应该正确计算', () => {
    const sinFunc = sineFunction(10, 2 * Math.PI);
    
    expect(sinFunc(0)).toBeCloseTo(0, 10); // sin(0) = 0
    expect(sinFunc(0.25)).toBeCloseTo(10, 10); // sin(π/2) = 1
    expect(sinFunc(0.5)).toBeCloseTo(0, 10); // sin(π) = 0
    expect(sinFunc(0.75)).toBeCloseTo(-10, 10); // sin(3π/2) = -1
  });

  it('余弦函数应该正确计算', () => {
    const cosFunc = cosineFunction(5, Math.PI);
    
    expect(cosFunc(0)).toBeCloseTo(5, 10); // cos(0) = 1
    expect(cosFunc(1)).toBeCloseTo(-5, 10); // cos(π) = -1
    expect(cosFunc(2)).toBeCloseTo(5, 10); // cos(2π) = 1
  });

  it('恒定函数应该返回恒定值', () => {
    const { constantFunction } = require('../useElectromagneticField');
    const constFunc = constantFunction(100);
    
    expect(constFunc(0)).toBe(100);
    expect(constFunc(1000)).toBe(100);
  });
});
