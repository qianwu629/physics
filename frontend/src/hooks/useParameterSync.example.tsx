/**
 * useParameterSync 使用示例
 *
 * 展示如何在实际组件中使用参数联动更新功能
 */

import React, { useState } from 'react';
import { FloatPanel } from '@/components/ui/panel';
import { useParameterSync, useParameterSyncForBody, ParameterConfig } from './useParameterSync';
import { useSimulationStore } from '@/store/useSimulationStore';

/**
 * 示例 1: 基础参数控制面板
 * 使用 useParameterSync Hook 实现参数联动更新
 */
export function ParameterControlPanelExample() {
  const [params, setParams] = useState({
    mass: 1.0,
    velocity: 5.0,
    gravity: 9.8,
  });

  const { connected, updateParameter, immediateSendUpdate } = useParameterSync(true, 100);

  const handleParamChange = (name: string, value: number, type: ParameterConfig['type']) => {
    // 更新本地状态
    setParams(prev => ({ ...prev, [name]: value }));

    // 发送到后端（防抖）
    updateParameter({ name, value, type });
  };

  const handleApply = () => {
    // 立即发送所有参数（不使用防抖）
    const allParams: ParameterConfig[] = [
      { name: 'mass', value: params.mass, type: 'mass' },
      { name: 'velocity', value: params.velocity, type: 'velocity' },
      { name: 'gravity', value: params.gravity, type: 'custom' },
    ];
    immediateSendUpdate(allParams);
  };

  return (
    <FloatPanel title="参数控制" width={320} storageKey="param-panel">
      <div className="space-y-4">
        {/* 连接状态 */}
        <div className="flex items-center justify-between py-2 border-b border-white/10">
          <span className="text-sm text-white/70">连接状态</span>
          <span className={`text-sm font-medium ${connected ? 'text-green-400' : 'text-red-400'}`}>
            {connected ? '已连接' : '未连接'}
          </span>
        </div>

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
              onChange={(e) => handleParamChange('mass', parseFloat(e.target.value), 'mass')}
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
              onChange={(e) => handleParamChange('velocity', parseFloat(e.target.value), 'velocity')}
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
              onChange={(e) => handleParamChange('gravity', parseFloat(e.target.value), 'custom')}
              className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-sm font-mono text-white/90 w-12 text-right">
              {params.gravity.toFixed(1)}
            </span>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={handleApply}
            className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
          >
            应用
          </button>
          <button
            onClick={() => setParams({ mass: 1.0, velocity: 5.0, gravity: 9.8 })}
            className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
          >
            重置
          </button>
        </div>
      </div>
    </FloatPanel>
  );
}

/**
 * 示例 2: 多物体参数控制
 * 使用 useParameterSyncForBody Hook 管理多个物体的参数
 */
export function MultiBodyParameterPanelExample() {
  const bodies = useSimulationStore((state) => state.bodies);
  const bodyIds = Object.keys(bodies);

  return (
    <FloatPanel title="多物体参数" width={360} storageKey="multi-body-panel">
      <div className="space-y-4">
        {bodyIds.map((bodyId) => (
          <SingleBodyControl key={bodyId} bodyId={bodyId} />
        ))}

        {bodyIds.length === 0 && (
          <div className="text-center text-white/50 py-4">
            暂无物体
          </div>
        )}
      </div>
    </FloatPanel>
  );
}

/**
 * 单个物体控制组件
 */
function SingleBodyControl({ bodyId }: { bodyId: string }) {
  const { updateBodyParameter } = useParameterSyncForBody(bodyId, true);
  const body = useSimulationStore((state) => state.bodies[bodyId]);

  if (!body) return null;

  // 从速度向量计算速率
  const speed = Math.sqrt(
    body.velocity[0] ** 2 +
    body.velocity[1] ** 2 +
    body.velocity[2] ** 2
  );

  return (
    <div className="bg-white/5 rounded-lg p-3 space-y-2">
      {/* 物体 ID */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-white/90">{bodyId}</span>
        <span className="text-xs text-white/50">速率: {speed.toFixed(2)} m/s</span>
      </div>

      {/* 质量控制 */}
      <div>
        <label className="block text-xs text-white/60 mb-1">质量</label>
        <input
          type="range"
          min="0.1"
          max="10"
          step="0.1"
          defaultValue={1.0}
          onChange={(e) => updateBodyParameter('mass', parseFloat(e.target.value), 'mass')}
          className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
        />
      </div>

      {/* 力控制 */}
      <div>
        <label className="block text-xs text-white/60 mb-1">外力 (N)</label>
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          defaultValue={0}
          onChange={(e) => updateBodyParameter('force', parseFloat(e.target.value), 'force')}
          className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
        />
      </div>
    </div>
  );
}

/**
 * 示例 3: 参数变化监听器
 * 使用 useParameterChangeListener 监听后端状态更新
 */
export function ParameterMonitorExample() {
  const [paramChanges, setParamChanges] = useState<ParameterConfig[]>([]);

  useParameterChangeListener((params) => {
    console.log('参数已更新:', params);
    setParamChanges(params);
  }, true);

  return (
    <FloatPanel title="参数监听" width={320} storageKey="param-monitor">
      <div className="space-y-2">
        <div className="text-sm text-white/70">
          最近参数变化:
        </div>

        {paramChanges.length === 0 ? (
          <div className="text-center text-white/50 py-4">
            等待参数更新...
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-auto">
            {paramChanges.map((param, index) => (
              <div key={index} className="bg-white/5 rounded px-3 py-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-white/80">{param.name}</span>
                  <span className="text-xs text-indigo-400">{param.type}</span>
                </div>
                <div className="text-xs text-white/60 font-mono mt-1">
                  {typeof param.value === 'object'
                    ? JSON.stringify(param.value)
                    : String(param.value)}
                </div>
                {param.bodyId && (
                  <div className="text-xs text-white/50 mt-1">
                    物体: {param.bodyId}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </FloatPanel>
  );
}

/**
 * 示例 4: 完整的参数控制界面
 * 组合多个面板展示完整的参数联动功能
 */
export function FullParameterControlExample() {
  return (
    <>
      <ParameterControlPanelExample />
      <MultiBodyParameterPanelExample />
      <ParameterMonitorExample />
    </>
  );
}
