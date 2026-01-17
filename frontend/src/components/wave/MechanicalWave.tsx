/**
 * MechanicalWave - 机械波传播可视化
 *
 * 功能:
 * - 显示波的传播动画
 * - 参数实时调节
 * - 显示波长、频率、波速等物理量
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
} from 'recharts';
import {
  WaveService,
  MechanicalWaveRequest,
  MechanicalWaveResponse,
} from '@/services/WaveService';

// 默认参数
const DEFAULT_PARAMS: MechanicalWaveRequest = {
  amplitude: 1.0,
  frequency: 1.0,
  wave_speed: 5.0,
  num_points: 100,
  length: 20.0,
  duration: 5.0,
};

// 图表数据点类型
interface DataPoint {
  x: number;
  y: number;
}

/**
 * MechanicalWave 组件
 */
export function MechanicalWave() {
  // 状态管理
  const [params, setParams] = useState<MechanicalWaveRequest>(DEFAULT_PARAMS);
  const [response, setResponse] = useState<MechanicalWaveResponse | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const animationRef = useRef<number | null>(null);

  // 计算波形
  const calculateWave = useCallback(async (time: number) => {
    try {
      const result = await WaveService.simulateMechanicalWave(params, time);
      if (result.success) {
        setResponse(result.data);
        setCurrentTime(time);
      }
    } catch (err) {
      console.error('计算波形失败:', err);
    }
  }, [params]);

  // 动画循环
  useEffect(() => {
    if (!isPlaying) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    let startTime: number | null = null;
    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = (timestamp - startTime) / 1000; // 转换为秒

      const time = elapsed % params.duration; // 循环播放
      calculateWave(time);

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, params.duration, calculateWave]);

  // 初始计算
  useEffect(() => {
    calculateWave(0);
  }, []);

  // 更新参数
  const updateParam = <K extends keyof MechanicalWaveRequest>(
    key: K,
    value: MechanicalWaveRequest[K]
  ) => {
    setParams((prev) => ({ ...prev, [key]: value }));
    // 参数变化时立即重新计算
    if (!isPlaying) {
      calculateWave(currentTime);
    }
  };

  // 准备图表数据
  const chartData: DataPoint[] = React.useMemo(() => {
    if (!response) return [];
    return response.x.map((x, i) => ({
      x: parseFloat(x.toFixed(2)),
      y: parseFloat(response.y[i].toFixed(4)),
    }));
  }, [response]);

  return (
    <div className="flex flex-col gap-4 p-4 bg-white/10 dark:bg-black/20 rounded-lg backdrop-blur-sm">
      {/* 标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">
            机械波传播
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            y = A·cos(ωt - kx)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-medium transition-colors"
          >
            {isPlaying ? '⏸ 暂停' : '▶ 播放'}
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              calculateWave(0);
            }}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-md font-medium transition-colors"
          >
            ↺ 重置
          </button>
        </div>
      </div>

      {/* 参数控制面板 */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* 振幅 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            振幅 A (m)
          </label>
          <input
            type="number"
            step="0.1"
            min="0.1"
            max="10"
            value={params.amplitude}
            onChange={(e) => updateParam('amplitude', parseFloat(e.target.value) || 1.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 频率 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            频率 f (Hz)
          </label>
          <input
            type="number"
            step="0.1"
            min="0.1"
            max="10"
            value={params.frequency}
            onChange={(e) => updateParam('frequency', parseFloat(e.target.value) || 1.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 波速 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            波速 v (m/s)
          </label>
          <input
            type="number"
            step="1"
            min="1"
            max="50"
            value={params.wave_speed}
            onChange={(e) => updateParam('wave_speed', parseFloat(e.target.value) || 5.0)}
            className="px-2 py-1 bg-white/50 dark:bg/black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 采样点数 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            采样点数
          </label>
          <input
            type="number"
            step="10"
            min="10"
            max="500"
            value={params.num_points}
            onChange={(e) => updateParam('num_points', parseInt(e.target.value) || 100)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 介质长度 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            介质长度 (m)
          </label>
          <input
            type="number"
            step="5"
            min="5"
            max="100"
            value={params.length}
            onChange={(e) => updateParam('length', parseFloat(e.target.value) || 20.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 仿真时长 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            仿真时长 (s)
          </label>
          <input
            type="number"
            step="1"
            min="1"
            max="20"
            value={params.duration}
            onChange={(e) => updateParam('duration', parseFloat(e.target.value) || 5.0)}
            className="px-2 py-1 bg-white/50 dark:bg/black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>
      </div>

      {/* 物理参数显示 */}
      {response && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-md">
          <div className="flex flex-col">
            <span className="text-xs text-gray-600 dark:text-gray-400">角频率 ω</span>
            <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
              {response.angular_frequency.toFixed(2)} rad/s
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-600 dark:text-gray-400">波数 k</span>
            <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
              {response.wave_number.toFixed(2)} rad/m
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-600 dark:text-gray-400">波长 λ</span>
            <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
              {response.wavelength.toFixed(2)} m
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-600 dark:text-gray-400">当前时间 t</span>
            <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
              {currentTime.toFixed(2)} s
            </span>
          </div>
        </div>
      )}

      {/* 波形图 */}
      {chartData.length > 0 && (
        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 116, 139, 0.3)" />
              <XAxis
                dataKey="x"
                label={{ value: '位置 x (m)', position: 'insideBottom', offset: -10 }}
                stroke="#64748b"
              />
              <YAxis
                label={{ value: '位移 y (m)', angle: -90, position: 'insideLeft' }}
                stroke="#64748b"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => value.toFixed(4)}
              />
              <Line
                type="monotone"
                dataKey="y"
                stroke="#6366f1"
                strokeWidth={2}
                dot={false}
                name="位移"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* 物理说明 */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50 rounded-md text-sm text-gray-700 dark:text-gray-300">
        <h4 className="font-semibold mb-2">物理原理说明:</h4>
        <ul className="list-disc list-inside space-y-1">
          <li><strong>简谐波方程</strong>: y = A·cos(ωt - kx)</li>
          <li><strong>角频率</strong>: ω = 2πf</li>
          <li><strong>波数</strong>: k = 2π/λ = 2πf/v</li>
          <li><strong>波长</strong>: λ = v/f (相邻同相点距离)</li>
          <li><strong>波速</strong>: v = λf (波形传播速度)</li>
        </ul>
      </div>
    </div>
  );
}
