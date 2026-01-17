/**
 * MeasurementPanel - 测量工具面板组件
 *
 * 提供测量工具的控制界面和测量结果列表
 */

import React from 'react';
import { FloatPanel } from '@/components/ui/panel';
import { MeasurementType, Measurement, DistanceMeasurement, AngleMeasurement, VelocityMeasurement } from '@/hooks/useMeasurementTool';

export interface MeasurementPanelProps {
  /** 是否激活 */
  active?: boolean;
  /** 当前测量类型 */
  activeType?: MeasurementType | null;
  /** 所有测量结果 */
  measurements?: Measurement[];
  /** 是否正在测量 */
  isMeasuring?: boolean;
  /** 开始测量回调 */
  onStartMeasurement?: (type: MeasurementType) => void;
  /** 取消测量回调 */
  onCancelMeasurement?: () => void;
  /** 清除所有测量回调 */
  onClearMeasurements?: () => void;
  /** 删除指定测量回调 */
  onDeleteMeasurement?: (id: string) => void;
}

export function MeasurementPanel({
  active = true,
  activeType = null,
  measurements = [],
  isMeasuring = false,
  onStartMeasurement,
  onCancelMeasurement,
  onClearMeasurements,
  onDeleteMeasurement,
}: MeasurementPanelProps) {
  /**
   * 渲染测量按钮
   */
  function renderMeasurementButton(type: MeasurementType, label: string, icon: string, color: string) {
    const isActive = activeType === type;

    return (
      <button
        onClick={() => onStartMeasurement?.(type)}
        disabled={!active || isMeasuring}
        className={`flex items-center gap-2 w-full px-4 py-2 rounded-lg transition-all ${
          isActive
            ? `${color} text-white shadow-lg`
            : 'bg-gray-700 hover:bg-gray-600 text-white/80'
        } ${!active || isMeasuring ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className="text-lg">{icon}</span>
        <span className="text-sm font-medium">{label}</span>
      </button>
    );
  }

  /**
   * 渲染单个测量结果
   */
  function renderMeasurement(measurement: Measurement) {
    switch (measurement.type) {
      case MeasurementType.DISTANCE: {
        const dist = measurement as DistanceMeasurement;
        return (
          <div key={dist.id} className="bg-white/5 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">📏</span>
                <span className="text-sm font-medium text-white/80">距离</span>
              </div>
              <button
                onClick={() => onDeleteMeasurement?.(dist.id)}
                className="text-white/40 hover:text-red-400 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="text-xl font-mono text-indigo-400">
              {dist.distance.toFixed(2)} m
            </div>
            <div className="text-xs text-white/50">
              两点之间的直线距离
            </div>
          </div>
        );
      }

      case MeasurementType.ANGLE: {
        const ang = measurement as AngleMeasurement;
        return (
          <div key={ang.id} className="bg-white/5 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">📐</span>
                <span className="text-sm font-medium text-white/80">角度</span>
              </div>
              <button
                onClick={() => onDeleteMeasurement?.(ang.id)}
                className="text-white/40 hover:text-red-400 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="text-xl font-mono text-orange-400">
              {ang.angleDegrees.toFixed(1)}°
            </div>
            <div className="text-xs text-white/50">
              {ang.angle.toFixed(2)} rad
            </div>
          </div>
        );
      }

      case MeasurementType.VELOCITY: {
        const vel = measurement as VelocityMeasurement;
        return (
          <div key={vel.id} className="bg-white/5 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">⚡</span>
                <span className="text-sm font-medium text-white/80">速度</span>
              </div>
              <button
                onClick={() => onDeleteMeasurement?.(vel.id)}
                className="text-white/40 hover:text-red-400 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="text-xl font-mono text-emerald-400">
              {vel.velocity.toFixed(2)} m/s
            </div>
            <div className="text-xs text-white/50">
              时间间隔: {vel.timeDelta.toFixed(3)} s
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  }

  return (
    <FloatPanel
      title="测量工具"
      width={320}
      defaultPosition={[20, 20]}
      storageKey="measurement-panel"
    >
      <div className="space-y-4">
        {/* 测量类型选择 */}
        <div className="space-y-2">
          <div className="text-sm font-medium text-white/70">测量类型</div>
          {renderMeasurementButton(
            MeasurementType.DISTANCE,
            '距离',
            '📏',
            'bg-indigo-600 hover:bg-indigo-700'
          )}
          {renderMeasurementButton(
            MeasurementType.ANGLE,
            '角度',
            '📐',
            'bg-orange-600 hover:bg-orange-700'
          )}
          {renderMeasurementButton(
            MeasurementType.VELOCITY,
            '速度',
            '⚡',
            'bg-emerald-600 hover:bg-emerald-700'
          )}
        </div>

        {/* 测量状态提示 */}
        {isMeasuring && (
          <div className="bg-indigo-600/20 border border-indigo-500/30 rounded-lg p-3">
            <div className="flex items-center gap-2 text-sm text-indigo-300">
              <div className="animate-pulse">●</div>
              <span>正在测量...点击场景添加点</span>
            </div>
            <button
              onClick={onCancelMeasurement}
              className="mt-2 w-full px-3 py-1.5 bg-red-600/30 hover:bg-red-600/50 text-red-300 rounded text-sm transition-colors"
            >
              取消测量
            </button>
          </div>
        )}

        {/* 测量结果列表 */}
        {measurements.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white/70">
                测量结果 ({measurements.length})
              </span>
              <button
                onClick={onClearMeasurements}
                className="text-xs text-white/50 hover:text-red-400 transition-colors"
              >
                清除全部
              </button>
            </div>
            <div className="space-y-2 max-h-60 overflow-auto pr-1">
              {measurements.map(renderMeasurement)}
            </div>
          </div>
        )}

        {/* 空状态提示 */}
        {measurements.length === 0 && !isMeasuring && (
          <div className="text-center text-white/50 py-8">
            <div className="text-4xl mb-2">📏</div>
            <div className="text-sm">选择测量类型开始测量</div>
          </div>
        )}

        {/* 使用说明 */}
        <div className="border-t border-white/10 pt-3">
          <div className="text-xs text-white/40 space-y-1">
            <div>• 距离测量: 点击 2 个点</div>
            <div>• 角度测量: 点击 3 个点（第1个为顶点）</div>
            <div>• 速度测量: 自动计算物体速度</div>
          </div>
        </div>
      </div>
    </FloatPanel>
  );
}
