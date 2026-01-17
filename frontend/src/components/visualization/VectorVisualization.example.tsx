/**
 * VectorVisualization 使用示例
 *
 * 展示如何使用向量可视化组件
 */

import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Sphere, Box } from '@react-three/drei';
import {
  VectorArrow,
  VectorVisualization,
  ForceVector,
  VelocityVector,
  AccelerationVector,
} from '@/components/visualization';

/**
 * 示例 1: 基础向量箭头
 */
export function BasicVectorExample() {
  const vectors = [
    {
      origin: [0, 1, 0] as [number, number, number],
      direction: [1, 0, 0] as [number, number, number],
      color: '#ef4444',
      label: 'X 轴方向',
    },
    {
      origin: [0, 1, 0] as [number, number, number],
      direction: [0, 1, 0] as [number, number, number],
      color: '#10b981',
      label: 'Y 轴方向',
    },
    {
      origin: [0, 1, 0] as [number, number, number],
      direction: [0, 0, 1] as [number, number, number],
      color: '#6366f1',
      label: 'Z 轴方向',
    },
  ];

  return (
    <div className="w-full h-screen">
      <Canvas camera={{ position: [5, 5, 5] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <OrbitControls />
        <Grid args={[10, 10]} />

        {/* 物体 */}
        <Sphere args={[0.5, 32, 32]} position={[0, 1, 0]}>
          <meshStandardMaterial color="#6366f1" />
        </Sphere>

        {/* 向量 */}
        <VectorVisualization vectors={vectors} />
      </Canvas>
    </div>
  );
}

/**
 * 示例 2: 力、速度、加速度向量
 */
export function PhysicsVectorsExample() {
  const [params, setParams] = useState({
    force: 10,
    velocity: 5,
    acceleration: 2,
  });

  return (
    <div className="w-full h-screen relative">
      <Canvas camera={{ position: [5, 5, 5] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <OrbitControls />
        <Grid args={[10, 10]} />

        {/* 物体 */}
        <Box args={[1, 1, 1]} position={[0, 0.5, 0]}>
          <meshStandardMaterial color="#10b981" />
        </Box>

        {/* 力向量（红色） */}
        <ForceVector
          magnitude={params.force}
          origin={[0, 0.5, 0]}
          direction={[1, 0, 0]}
          label={`F = ${params.force} N`}
        />

        {/* 速度向量（绿色） */}
        <VelocityVector
          magnitude={params.velocity}
          origin={[0, 0.5, 0]}
          direction={[0, 1, 0]}
          label={`v = ${params.velocity} m/s`}
        />

        {/* 加速度向量（橙色） */}
        <AccelerationVector
          magnitude={params.acceleration}
          origin={[0, 0.5, 0]}
          direction={[0, 0, 1]}
          label={`a = ${params.acceleration} m/s²`}
        />
      </Canvas>

      {/* 控制面板 */}
      <div className="absolute top-4 right-4 w-64 p-4 bg-gray-900/90 backdrop-blur rounded-lg shadow-xl space-y-4">
        <h3 className="text-white font-semibold">向量控制</h3>

        <div>
          <label className="text-sm text-white/70 block mb-1">力 (N)</label>
          <input
            type="range"
            min="0"
            max="50"
            step="1"
            value={params.force}
            onChange={(e) => setParams({ ...params, force: parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>

        <div>
          <label className="text-sm text-white/70 block mb-1">速度 (m/s)</label>
          <input
            type="range"
            min="0"
            max="20"
            step="0.5"
            value={params.velocity}
            onChange={(e) => setParams({ ...params, velocity: parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>

        <div>
          <label className="text-sm text-white/70 block mb-1">加速度 (m/s²)</label>
          <input
            type="range"
            min="0"
            max="10"
            step="0.1"
            value={params.acceleration}
            onChange={(e) =>
              setParams({ ...params, acceleration: parseFloat(e.target.value) })
            }
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * 示例 3: 抛体运动向量
 */
export function ProjectileVectorsExample() {
  const [time, setTime] = useState(0);

  // 抛体运动参数
  const v0 = 10; // 初速度
  const angle = 45; // 发射角度（度）
  const g = 9.81; // 重力加速度

  // 计算当前位置和速度
  const angleRad = (angle * Math.PI) / 180;
  const vx = v0 * Math.cos(angleRad);
  const vy0 = v0 * Math.sin(angleRad);
  const x = vx * time;
  const y = vy0 * time - 0.5 * g * time * time;
  const vy = vy0 - g * time;

  // 计算速度大小
  const velocity = Math.sqrt(vx * vx + vy * vy);

  return (
    <div className="w-full h-screen relative">
      <Canvas camera={{ position: [10, 5, 10] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <OrbitControls />
        <Grid args={[20, 20]} />

        {/* 物体 */}
        <Sphere args={[0.3, 32, 32]} position={[x, Math.max(y, 0.3), 0]}>
          <meshStandardMaterial color="#6366f1" />
        </Sphere>

        {/* 速度向量 */}
        {y > 0 && (
          <VelocityVector
            magnitude={velocity}
            origin={[x, Math.max(y, 0.3), 0]}
            direction={[vx, vy, 0]}
            label={`v = ${velocity.toFixed(2)} m/s`}
          />
        )}

        {/* 重力加速度向量 */}
        {y > 0 && (
          <AccelerationVector
            magnitude={g}
            origin={[x, Math.max(y, 0.3), 0]}
            direction={[0, -1, 0]}
            label="g"
          />
        )}
      </Canvas>

      {/* 控制面板 */}
      <div className="absolute top-4 right-4 w-64 p-4 bg-gray-900/90 backdrop-blur rounded-lg shadow-xl space-y-4">
        <h3 className="text-white font-semibold">抛体运动</h3>

        <div>
          <label className="text-sm text-white/70 block mb-1">
            时间: {time.toFixed(2)} s
          </label>
          <input
            type="range"
            min="0"
            max="2"
            step="0.01"
            value={time}
            onChange={(e) => setTime(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="text-xs text-white/60 space-y-1">
          <div>位置: ({x.toFixed(2)}, {Math.max(y, 0).toFixed(2)}) m</div>
          <div>速度: {velocity.toFixed(2)} m/s</div>
        </div>
      </div>
    </div>
  );
}
