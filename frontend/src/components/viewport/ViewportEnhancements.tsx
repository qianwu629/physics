/**
 * ViewportEnhancements - 3D 视口增强组件
 *
 * 提供 3D 场景的增强功能:
 * - 增强坐标轴
 * - 网格辅助
 * - 后处理效果
 * - 场景配置面板
 */

import React, { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Grid, AxesIndicator, Environment, OrbitControls, PerspectiveCamera, Line } from '@react-three/drei';
import * as THREE from 'three';
import { Switch, SliderGroup } from '@/components/ui';
import { FloatPanel } from '@/components/ui/panel';

/**
 * EnhancedAxes - 增强版坐标轴
 *
 * 显示带有标签的 X/Y/Z 坐标轴
 */
export interface EnhancedAxesProps {
  /** 坐标轴长度 */
  size?: number;
  /** 是否显示标签 */
  showLabels?: boolean;
  /** 坐标轴颜色 */
  colors?: {
    x: string;
    y: string;
    z: string;
  };
}

export function EnhancedAxes({
  size = 5,
  showLabels = true,
  colors = { x: '#ef4444', y: '#10b981', z: '#3b82f6' },
}: EnhancedAxesProps) {
  return (
    <group>
      <AxesHelper args={[size, colors.x, colors.y, colors.z]} />
      {showLabels && (
        <>
          <AxisLabel position={[size + 0.2, 0, 0]} color={colors.x}>
            X
          </AxisLabel>
          <AxisLabel position={[0, size + 0.2, 0]} color={colors.y}>
            Y
          </AxisLabel>
          <AxisLabel position={[0, 0, size + 0.2]} color={colors.z}>
            Z
          </AxisLabel>
        </>
      )}
    </group>
  );
}

/**
 * 坐标轴标签组件
 */
function AxisLabel({
  position,
  color,
  children,
}: {
  position: [number, number, number];
  color: string;
  children: React.ReactNode;
}) {
  return (
    <Html position={position} center distanceFactor={10}>
      <div
        className="px-2 py-1 rounded text-sm font-bold shadow-lg"
        style={{
          backgroundColor: color,
          color: 'white',
        }}
      >
        {children}
      </div>
    </Html>
  );
}

/**
 * AxesHelper - 坐标轴辅助器
 * 使用 Three.js 原生 AxesHelper
 */
function AxesHelper({
  args = [1, '#ef4444', '#10b981', '#3b82f6'],
}: {
  args?: [number, string, string, string];
}) {
  const axesRef = useRef<THREE.AxesHelper>(null);

  return (
    <primitive
      ref={axesRef}
      object={new THREE.AxesHelper(...args)}
    />
  );
}

/**
 * Html - HTML 覆盖层组件
 * 用于在 3D 场景中显示 HTML 元素
 */
function Html({
  children,
  position,
  center,
  distanceFactor = 10,
}: {
  children: React.ReactNode;
  position: [number, number, number];
  center?: boolean;
  distanceFactor?: number;
}) {
  const { camera, size } = useThree();
  const [projectedPosition, setProjectedPosition] = useState<{ x: number; y: number } | null>(null);

  useFrame(() => {
    const vector = new THREE.Vector3(...position);
    vector.project(camera);

    const x = (vector.x * 0.5 + 0.5) * size.width;
    const y = (-(vector.y * 0.5) + 0.5) * size.height;

    setProjectedPosition({ x, y });
  });

  if (!projectedPosition) return null;

  const style: React.CSSProperties = {
    position: 'absolute',
    left: projectedPosition.x,
    top: projectedPosition.y,
    transform: center ? 'translate(-50%, -50%)' : undefined,
    pointerEvents: 'none',
  };

  return <div style={style}>{children}</div>;
}

/**
 * EnhancedGrid - 增强版网格
 *
 * 提供多种网格样式和配置
 */
export interface EnhancedGridProps {
  /** 网格大小 */
  size?: number;
  /** 网格分段数 */
  divisions?: number;
  /** 网格颜色 */
  color?: string;
  /** 是否显示中心线 */
  showCenterLines?: boolean;
  /** 是否透明（ fades into distance） */
  fadeDistance?: number;
  /** 网格类型 */
  type?: 'plane' | 'box' | 'polar';
}

export function EnhancedGrid({
  size = 20,
  divisions = 20,
  color = '#ffffff20',
  showCenterLines = true,
  type = 'plane',
}: EnhancedGridProps) {
  const gridProps = {
    args: [size, divisions] as [number, number],
    cellColor: color,
    sectionColor: color,
    fadeDistance: size,
    fadeStrength: 1,
  };

  switch (type) {
    case 'plane':
      return (
        <group>
          {/* CenterLines temporarily disabled */}
          <Grid {...gridProps} />
        </group>
      );
    case 'box':
      return (
        <group>
          <Grid {...gridProps} rotation={[0, 0, 0]} />
          <Grid {...gridProps} rotation={[0, 0, Math.PI / 2]} />
          <Grid {...gridProps} rotation={[0, 0, Math.PI / 4]} />
        </group>
      );
    default:
      return <Grid {...gridProps} />;
  }
}

/**
 * 中心线组件
 */
function CenterLines({ size }: { size: number }) {
  const halfSize = size / 2;

  return (
    <group>
      {/* X axis center line - red */}
      <Line
        points={[
          [-halfSize, 0, 0],
          [halfSize, 0, 0]
        ]}
        color="#ef4444"
        lineWidth={2}
      />

      {/* Z axis center line - blue */}
      <Line
        points={[
          [0, 0, -halfSize],
          [0, 0, halfSize]
        ]}
        color="#3b82f6"
        lineWidth={2}
      />
    </group>
  );
}

/**
 * SceneEnhancements - 场景增强套件
 *
 * 组合所有增强功能的组件
 */
export interface SceneEnhancementsProps {
  /** 是否显示坐标轴 */
  showAxes?: boolean;
  /** 是否显示网格 */
  showGrid?: boolean;
  /** 是否显示环境光照 */
  showEnvironment?: boolean;
  /** 网格配置 */
  gridConfig?: EnhancedGridProps;
  /** 坐标轴配置 */
  axesConfig?: EnhancedAxesProps;
}

export function SceneEnhancements({
  showAxes = true,
  showGrid = true,
  showEnvironment = true,
  gridConfig = {},
  axesConfig = {},
}: SceneEnhancementsProps) {
  return (
    <>
      {/* 环境光照 */}
      {showEnvironment && (
        <Environment
          preset="city"
          background={false}
          blur={0.8}
        />
      )}

      {/* 坐标轴 */}
      {showAxes && <EnhancedAxes {...axesConfig} />}

      {/* 网格 */}
      {showGrid && <EnhancedGrid {...gridConfig} />}

      {/* 轨道控制 */}
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        makeDefault
      />

      {/* 相机 */}
      <PerspectiveCamera
        makeDefault
        position={[5, 5, 5]}
        fov={50}
      />
    </>
  );
}

/**
 * ViewportSettingsPanel - 视口设置面板
 *
 * 用于控制 3D 视口的各种设置
 */
export interface ViewportSettings {
  showAxes: boolean;
  showGrid: boolean;
  showEnvironment: boolean;
  gridSize: number;
  gridDivisions: number;
  axesSize: number;
}

export function ViewportSettingsPanel({
  settings,
  onChange,
}: {
  settings: ViewportSettings;
  onChange: (settings: ViewportSettings) => void;
}) {
  return (
    <FloatPanel title="视口设置" width={320} defaultPosition={[20, 20]}>
      <div className="space-y-4">
        {/* 显示选项 */}
        <SwitchGroup
          switches={[
            {
              key: 'showAxes',
              label: '显示坐标轴',
              checked: settings.showAxes,
              checkedText: '显示',
              uncheckedText: '隐藏',
            },
            {
              key: 'showGrid',
              label: '显示网格',
              checked: settings.showGrid,
              checkedText: '显示',
              uncheckedText: '隐藏',
            },
            {
              key: 'showEnvironment',
              label: '环境光照',
              checked: settings.showEnvironment,
              checkedText: '开启',
              uncheckedText: '关闭',
            },
          ]}
          onChange={(key, checked) => {
            onChange({ ...settings, [key]: checked });
          }}
        />

        {/* 网格设置 */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-white">网格设置</h3>

          <SliderGroup
            sliders={[
              {
                key: 'gridSize',
                label: '网格大小',
                value: settings.gridSize,
                min: 5,
                max: 50,
                step: 5,
                unit: 'm',
              },
              {
                key: 'gridDivisions',
                label: '网格分段',
                value: settings.gridDivisions,
                min: 10,
                max: 50,
                step: 5,
              },
            ]}
            onChange={(key, value) => {
              onChange({ ...settings, [key]: value });
            }}
          />
        </div>

        {/* 坐标轴设置 */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-white">坐标轴设置</h3>

          <SliderGroup
            sliders={[
              {
                key: 'axesSize',
                label: '坐标轴长度',
                value: settings.axesSize,
                min: 1,
                max: 10,
                step: 0.5,
                unit: 'm',
              },
            ]}
            onChange={(key, value) => {
              onChange({ ...settings, [key]: value });
            }}
          />
        </div>
      </div>
    </FloatPanel>
  );
}
