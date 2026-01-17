/**
 * Slider 滑块组件使用示例
 *
 * 展示 Slider 组件的各种使用方式
 */

import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Slider, SliderGroup, SliderWithReset } from '@/components/ui/slider';

/**
 * 示例 1: 基础滑块
 * 展示滑块的基本用法
 */
export function BasicSliderExample() {
  const [mass, setMass] = useState(1.0);
  const [velocity, setVelocity] = useState(5.0);
  const [gravity, setGravity] = useState(9.81);

  return (
    <div className="w-full max-w-md p-6 space-y-6 bg-gray-900/50 rounded-lg">
      <h2 className="text-xl font-bold text-white mb-4">基础滑块示例</h2>

      {/* 质量滑块 */}
      <Slider
        label="质量"
        value={mass}
        min={0.1}
        max={100}
        step={0.1}
        unit="kg"
        onChange={setMass}
      />

      {/* 速度滑块 */}
      <Slider
        label="X 轴速度"
        value={velocity}
        min={-50}
        max={50}
        step={0.5}
        unit="m/s"
        onChange={setVelocity}
      />

      {/* 重力加速度滑块 */}
      <Slider
        label="重力加速度"
        value={gravity}
        min={0}
        max={20}
        step={0.1}
        unit="m/s²"
        displayValue={(v) => v.toFixed(2)}
        onChange={setGravity}
      />

      {/* 当前值显示 */}
      <div className="p-4 bg-white/5 rounded-lg space-y-2 text-sm text-white/80">
        <div>质量: {mass.toFixed(1)} kg</div>
        <div>速度: {velocity.toFixed(1)} m/s</div>
        <div>重力: {gravity.toFixed(2)} m/s²</div>
      </div>
    </div>
  );
}

/**
 * 示例 2: 滑块组
 * 展示如何使用 SliderGroup 组织多个相关滑块
 */
export function SliderGroupExample() {
  const [parameters, setParameters] = useState({
    mass: 1.0,
    velocity_x: 5.0,
    velocity_y: 0.0,
    gravity: 9.81,
  });

  const handleChange = (key: string, value: number) => {
    setParameters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  return (
    <div className="w-full max-w-md p-6 bg-gray-900/50 rounded-lg">
      <h2 className="text-xl font-bold text-white mb-4">滑块组示例</h2>

      <SliderGroup
        title="物理参数"
        sliders={[
          {
            key: 'mass',
            label: '质量',
            value: parameters.mass,
            min: 0.1,
            max: 100,
            step: 0.1,
            unit: 'kg',
          },
          {
            key: 'velocity_x',
            label: 'X 轴速度',
            value: parameters.velocity_x,
            min: -50,
            max: 50,
            step: 0.5,
            unit: 'm/s',
          },
          {
            key: 'velocity_y',
            label: 'Y 轴速度',
            value: parameters.velocity_y,
            min: -50,
            max: 50,
            step: 0.5,
            unit: 'm/s',
          },
          {
            key: 'gravity',
            label: '重力加速度',
            value: parameters.gravity,
            min: 0,
            max: 20,
            step: 0.1,
            unit: 'm/s²',
            displayValue: (v) => v.toFixed(2),
          },
        ]}
        onChange={handleChange}
      />
    </div>
  );
}

/**
 * 示例 3: 带重置的滑块
 * 展示带重置按钮的滑块用法
 */
export function SliderWithResetExample() {
  const defaultParams = {
    mass: 1.0,
    velocity: 5.0,
    gravity: 9.81,
  };

  const [params, setParams] = useState(defaultParams);

  const handleReset = () => {
    setParams(defaultParams);
  };

  return (
    <div className="w-full max-w-md p-6 bg-gray-900/50 rounded-lg space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">带重置的滑块</h2>
        <button
          onClick={handleReset}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
        >
          全部重置
        </button>
      </div>

      <SliderWithReset
        label="质量"
        value={params.mass}
        defaultValue={defaultParams.mass}
        min={0.1}
        max={100}
        step={0.1}
        unit="kg"
        onChange={(value) => setParams((prev) => ({ ...prev, mass: value }))}
      />

      <SliderWithReset
        label="速度"
        value={params.velocity}
        defaultValue={defaultParams.velocity}
        min={-50}
        max={50}
        step={0.5}
        unit="m/s"
        onChange={(value) => setParams((prev) => ({ ...prev, velocity: value }))}
      />

      <SliderWithReset
        label="重力"
        value={params.gravity}
        defaultValue={defaultParams.gravity}
        min={0}
        max={20}
        step={0.1}
        unit="m/s²"
        displayValue={(v) => v.toFixed(2)}
        onChange={(value) => setParams((prev) => ({ ...prev, gravity: value }))}
      />
    </div>
  );
}

/**
 * 示例 4: 禁用状态
 * 展示禁用状态的滑块
 */
export function DisabledSliderExample() {
  const [enabled, setEnabled] = useState(true);
  const [value, setValue] = useState(5.0);

  return (
    <div className="w-full max-w-md p-6 bg-gray-900/50 rounded-lg space-y-6">
      <h2 className="text-xl font-bold text-white mb-4">禁用状态示例</h2>

      {/* 开关 */}
      <div className="flex items-center justify-between">
        <label className="text-sm text-white/70">启用滑块</label>
        <button
          onClick={() => setEnabled(!enabled)}
          className={`w-12 h-6 rounded-full transition-colors ${enabled ? 'bg-primary-500' : 'bg-gray-600'}`}
        >
          <div
            className={`w-5 h-5 bg-white rounded-full transition-transform ${enabled ? 'translate-x-6' : 'translate-x-0.5'}`}
          />
        </button>
      </div>

      {/* 滑块 */}
      <Slider
        label="参数值"
        value={value}
        min={0}
        max={10}
        step={0.1}
        unit="units"
        disabled={!enabled}
        onChange={setValue}
      />

      <div className="text-sm text-white/60">
        状态: {enabled ? '启用' : '禁用'}
      </div>
    </div>
  );
}

/**
 * 示例 5: 与 3D 场景集成
 * 展示如何在 3D 仿真场景中使用滑块控制参数
 */
export function Slider3DIntegrationExample() {
  const [sphereRadius, setSphereRadius] = useState(1.0);
  const [boxSize, setBoxSize] = useState(1.0);
  const [rotationSpeed, setRotationSpeed] = useState(1.0);

  return (
    <div className="w-full h-screen relative">
      {/* 3D 场景 */}
      <Canvas camera={{ position: [5, 5, 5] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />

        {/* 球体 */}
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[sphereRadius, 32, 32]} />
          <meshStandardMaterial color="#6366f1" />
        </mesh>

        {/* 立方体 */}
        <mesh position={[3, 0, 0]}>
          <boxGeometry args={[boxSize, boxSize, boxSize]} />
          <meshStandardMaterial color="#10b981" />
        </mesh>
      </Canvas>

      {/* 控制面板 */}
      <div className="absolute top-4 right-4 w-80 p-6 bg-gray-900/90 backdrop-blur rounded-lg shadow-xl">
        <h2 className="text-lg font-bold text-white mb-4">场景控制</h2>

        <SliderGroup
          sliders={[
            {
              key: 'sphereRadius',
              label: '球体半径',
              value: sphereRadius,
              min: 0.5,
              max: 2,
              step: 0.1,
              unit: 'm',
            },
            {
              key: 'boxSize',
              label: '立方体尺寸',
              value: boxSize,
              min: 0.5,
              max: 2,
              step: 0.1,
              unit: 'm',
            },
            {
              key: 'rotationSpeed',
              label: '旋转速度',
              value: rotationSpeed,
              min: 0,
              max: 5,
              step: 0.1,
              unit: 'x',
            },
          ]}
          onChange={(key, value) => {
            switch (key) {
              case 'sphereRadius':
                setSphereRadius(value);
                break;
              case 'boxSize':
                setBoxSize(value);
                break;
              case 'rotationSpeed':
                setRotationSpeed(value);
                break;
            }
          }}
        />
      </div>
    </div>
  );
}
