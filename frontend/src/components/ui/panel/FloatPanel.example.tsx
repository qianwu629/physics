/**
 * FloatPanel 使用示例
 *
 * 展示如何在实际项目中使用 FloatPanel 组件
 */

import React, { useState } from 'react';
import { FloatPanel, FloatPanelGroup } from './FloatPanel';

/**
 * 示例 1: 基础参数控制面板
 */
export function ParameterControlPanelExample() {
  const [params, setParams] = useState({
    mass: 1.0,
    velocity: 5.0,
    gravity: 9.8,
  });

  return (
    <FloatPanel
      title="参数控制"
      defaultPosition={[20, 20]}
      width={320}
      storageKey="param-panel"
    >
      <div className="space-y-4">
        {/* 质量参数 */}
        <div>
          <label className="block text-sm font-medium text-white/70 mb-2">
            质量 (kg)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="0.1"
              max="10"
              step="0.1"
              value={params.mass}
              onChange={(e) => setParams({ ...params, mass: parseFloat(e.target.value) })}
              className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-sm font-mono text-white/90 w-12 text-right">
              {params.mass.toFixed(1)}
            </span>
          </div>
        </div>

        {/* 速度参数 */}
        <div>
          <label className="block text-sm font-medium text-white/70 mb-2">
            初速度 (m/s)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="0"
              max="20"
              step="0.5"
              value={params.velocity}
              onChange={(e) => setParams({ ...params, velocity: parseFloat(e.target.value) })}
              className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-sm font-mono text-white/90 w-12 text-right">
              {params.velocity.toFixed(1)}
            </span>
          </div>
        </div>

        {/* 重力参数 */}
        <div>
          <label className="block text-sm font-medium text-white/70 mb-2">
            重力加速度 (m/s²)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="0"
              max="20"
              step="0.1"
              value={params.gravity}
              onChange={(e) => setParams({ ...params, gravity: parseFloat(e.target.value) })}
              className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-sm font-mono text-white/90 w-12 text-right">
              {params.gravity.toFixed(1)}
            </span>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-2 pt-2">
          <button className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
            应用
          </button>
          <button className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors">
            重置
          </button>
        </div>
      </div>
    </FloatPanel>
  );
}

/**
 * 示例 2: 数据显示面板
 */
export function DataDisplayPanelExample() {
  const [data, setData] = useState({
    position: { x: 1.5, y: 2.3, z: 0.5 },
    velocity: { x: 3.2, y: 1.1, z: 0 },
    time: 5.23,
  });

  return (
    <FloatPanel
      title="实时数据"
      defaultPosition={[360, 20]}
      width={280}
      height={250}
      storageKey="data-panel"
    >
      <div className="space-y-3">
        {/* 时间 */}
        <div className="flex justify-between items-center py-2 border-b border-white/10">
          <span className="text-sm text-white/70">仿真时间</span>
          <span className="text-sm font-mono text-indigo-400">{data.time.toFixed(2)} s</span>
        </div>

        {/* 位置 */}
        <div>
          <span className="text-sm text-white/70 block mb-2">位置 (m)</span>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white/5 rounded px-2 py-1 text-center">
              <div className="text-xs text-white/50">X</div>
              <div className="text-sm font-mono text-white/90">{data.position.x.toFixed(2)}</div>
            </div>
            <div className="bg-white/5 rounded px-2 py-1 text-center">
              <div className="text-xs text-white/50">Y</div>
              <div className="text-sm font-mono text-white/90">{data.position.y.toFixed(2)}</div>
            </div>
            <div className="bg-white/5 rounded px-2 py-1 text-center">
              <div className="text-xs text-white/50">Z</div>
              <div className="text-sm font-mono text-white/90">{data.position.z.toFixed(2)}</div>
            </div>
          </div>
        </div>

        {/* 速度 */}
        <div>
          <span className="text-sm text-white/70 block mb-2">速度 (m/s)</span>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white/5 rounded px-2 py-1 text-center">
              <div className="text-xs text-white/50">Vx</div>
              <div className="text-sm font-mono text-white/90">{data.velocity.x.toFixed(2)}</div>
            </div>
            <div className="bg-white/5 rounded px-2 py-1 text-center">
              <div className="text-xs text-white/50">Vy</div>
              <div className="text-sm font-mono text-white/90">{data.velocity.y.toFixed(2)}</div>
            </div>
            <div className="bg-white/5 rounded px-2 py-1 text-center">
              <div className="text-xs text-white/50">Vz</div>
              <div className="text-sm font-mono text-white/90">{data.velocity.z.toFixed(2)}</div>
            </div>
          </div>
        </div>
      </div>
    </FloatPanel>
  );
}

/**
 * 示例 3: 使用 FloatPanelGroup 管理多个面板
 */
export function MultiplePanelsExample() {
  return (
    <FloatPanelGroup spacing={15} startPosition={[20, 20]}>
      <FloatPanel title="参数控制" width={300}>
        <div className="text-white/70">参数控制内容...</div>
      </FloatPanel>

      <FloatPanel title="实时数据" width={300}>
        <div className="text-white/70">实时数据显示...</div>
      </FloatPanel>

      <FloatPanel title="图表" width={300}>
        <div className="text-white/70">图表内容...</div>
      </FloatPanel>
    </FloatPanelGroup>
  );
}

/**
 * 示例 4: 不可折叠、不可拖动的固定面板
 */
export function FixedPanelExample() {
  return (
    <FloatPanel
      title="固定面板"
      defaultPosition={[20, 20]}
      collapsible={false}
      draggable={false}
      width={280}
    >
      <div className="text-white/70">
        这个面板既不能折叠也不能拖动，适合显示固定的信息。
      </div>
    </FloatPanel>
  );
}

/**
 * 示例 5: 自定义样式的面板
 */
export function CustomStyledPanelExample() {
  return (
    <FloatPanel
      title="自定义样式"
      defaultPosition={[20, 20]}
      width={320}
      height={200}
      className="border-2 border-indigo-500"
    >
      <div className="text-white/70">
        带有自定义边框样式的面板。
      </div>
    </FloatPanel>
  );
}

/**
 * 完整示例：多面板仿真控制界面
 */
export function SimulationControlExample() {
  return (
    <>
      <ParameterControlPanelExample />
      <DataDisplayPanelExample />
    </>
  );
}
