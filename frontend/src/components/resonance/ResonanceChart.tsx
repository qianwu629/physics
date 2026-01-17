/**
 * ResonanceChart - 共振现象幅频特性曲线可视化
 *
 * 功能:
 * - 显示振幅-频率响应曲线
 * - 标记共振点
 * - 支持预设场景切换
 * - 参数实时调节
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Dot,
} from 'recharts';
import {
  ResonanceService,
  AmplitudeFrequencyRequest,
  AmplitudeFrequencyResponse,
  ResonancePreset,
} from '@/services/ResonanceService';

// 默认参数
const DEFAULT_PARAMS: AmplitudeFrequencyRequest = {
  mass: 1.0,
  spring_constant: 50.0,
  damping: 0.5,
  driving_amplitude: 10.0,
  freq_min: 0.1,
  freq_max: 15.0,
  num_points: 100,
};

// 图表数据点类型
interface DataPoint {
  frequency: number;
  amplitude: number;
  phase: number;
}

/**
 * ResonanceChart 组件
 */
export function ResonanceChart() {
  // 状态管理
  const [params, setParams] = useState<AmplitudeFrequencyRequest>(DEFAULT_PARAMS);
  const [response, setResponse] = useState<AmplitudeFrequencyResponse | null>(null);
  const [presets, setPresets] = useState<ResonancePreset[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 加载预设场景
  useEffect(() => {
    const loadPresets = async () => {
      try {
        const result = await ResonanceService.getPresets();
        if (result.success) {
          setPresets(result.data.presets);
        }
      } catch (err) {
        console.error('加载预设失败:', err);
      }
    };
    loadPresets();
  }, []);

  // 计算幅频特性曲线
  const calculateCurve = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await ResonanceService.calculateCurve(params);
      if (result.success) {
        setResponse(result.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '计算失败');
    } finally {
      setLoading(false);
    }
  }, [params]);

  // 初始计算
  useEffect(() => {
    calculateCurve();
  }, []);

  // 加载预设场景
  const loadPreset = async (presetId: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await ResonanceService.calculateFromPreset(presetId);
      if (result.success) {
        setResponse(result.data.response);
        setParams(result.data.preset.params);
        setSelectedPreset(presetId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载预设失败');
    } finally {
      setLoading(false);
    }
  };

  // 更新参数
  const updateParam = <K extends keyof AmplitudeFrequencyRequest>(
    key: K,
    value: AmplitudeFrequencyRequest[K]
  ) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  // 准备图表数据
  const chartData: DataPoint[] = React.useMemo(() => {
    if (!response) return [];
    return response.frequencies.map((freq, i) => ({
      frequency: parseFloat(freq.toFixed(2)),
      amplitude: parseFloat(response.amplitudes[i].toFixed(4)),
      phase: parseFloat(response.phases[i].toFixed(2)),
    }));
  }, [response]);

  // 阻尼状态颜色
  const getDampingStatusColor = () => {
    if (!response) return '#6366f1';
    const zeta = response.damping_ratio;
    if (zeta < 1) return '#10b981'; // 欠阻尼 - 绿色
    if (zeta === 1) return '#f59e0b'; // 临界阻尼 - 橙色
    return '#ef4444'; // 过阻尼 - 红色
  };

  const getDampingStatusText = () => {
    if (!response) return '未知';
    const zeta = response.damping_ratio;
    if (zeta < 1) return `欠阻尼 (ζ = ${zeta.toFixed(3)})`;
    if (zeta === 1) return `临界阻尼 (ζ = ${zeta.toFixed(3)})`;
    return `过阻尼 (ζ = ${zeta.toFixed(3)})`;
  };

  return (
    <div className="flex flex-col gap-4 p-4 bg-white/10 dark:bg-black/20 rounded-lg backdrop-blur-sm">
      {/* 标题和理论说明 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">
            共振现象 - 幅频特性曲线
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            A(ω) = F₀ / (m√((ω₀² - ω²)² + (2ζω₀ω)²))
          </p>
        </div>
        <div
          className="px-3 py-1 rounded-full text-sm font-medium"
          style={{ backgroundColor: getDampingStatusColor() + '20', color: getDampingStatusColor() }}
        >
          {getDampingStatusText()}
        </div>
      </div>

      {/* 预设场景选择器 */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          预设场景:
        </label>
        <select
          value={selectedPreset}
          onChange={(e) => loadPreset(e.target.value)}
          className="px-3 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded-md text-sm"
        >
          <option value="">-- 选择预设 --</option>
          {presets.map((preset) => (
            <option key={preset.preset_id} value={preset.preset_id}>
              {preset.name}
            </option>
          ))}
        </select>
      </div>

      {/* 参数控制面板 */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* 质量 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            质量 m (kg)
          </label>
          <input
            type="number"
            step="0.1"
            min="0.1"
            max="100"
            value={params.mass}
            onChange={(e) => updateParam('mass', parseFloat(e.target.value) || 1.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 弹簧系数 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            弹簧系数 k (N/m)
          </label>
          <input
            type="number"
            step="1"
            min="1"
            max="1000"
            value={params.spring_constant}
            onChange={(e) => updateParam('spring_constant', parseFloat(e.target.value) || 50.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 阻尼系数 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            阻尼系数 c (N·s/m)
          </label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="50"
            value={params.damping}
            onChange={(e) => updateParam('damping', parseFloat(e.target.value) || 0.5)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 驱动力幅值 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            驱动力 F₀ (N)
          </label>
          <input
            type="number"
            step="1"
            min="0.1"
            max="100"
            value={params.driving_amplitude}
            onChange={(e) => updateParam('driving_amplitude', parseFloat(e.target.value) || 10.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 最小频率 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            最小频率 (rad/s)
          </label>
          <input
            type="number"
            step="0.1"
            min="0.01"
            max="10"
            value={params.freq_min}
            onChange={(e) => updateParam('freq_min', parseFloat(e.target.value) || 0.1)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>

        {/* 最大频率 */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
            最大频率 (rad/s)
          </label>
          <input
            type="number"
            step="1"
            min="1"
            max="100"
            value={params.freq_max}
            onChange={(e) => updateParam('freq_max', parseFloat(e.target.value) || 15.0)}
            className="px-2 py-1 bg-white/50 dark:bg-black/30 border border-gray-300 dark:border-gray-600 rounded text-sm"
          />
        </div>
      </div>

      {/* 计算按钮 */}
      <button
        onClick={calculateCurve}
        disabled={loading}
        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white rounded-md font-medium transition-colors"
      >
        {loading ? '计算中...' : '计算幅频特性'}
      </button>

      {/* 错误提示 */}
      {error && (
        <div className="px-4 py-2 bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-600 rounded-md text-red-800 dark:text-red-200 text-sm">
          {error}
        </div>
      )}

      {/* 理论参数显示 */}
      {response && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-md">
          <div className="flex flex-col">
            <span className="text-xs text-gray-600 dark:text-gray-400">固有频率 ω₀</span>
            <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
              {response.natural_frequency.toFixed(2)} rad/s
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-600 dark:text-gray-400">阻尼比 ζ</span>
            <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
              {response.damping_ratio.toFixed(3)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-600 dark:text-gray-400">共振频率 ωᵣ</span>
            <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
              {response.resonance_frequency > 0
                ? `${response.resonance_frequency.toFixed(2)} rad/s`
                : '无共振峰'}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-600 dark:text-gray-400">最大振幅</span>
            <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-300">
              {response.max_amplitude.toFixed(4)} m
            </span>
          </div>
        </div>
      )}

      {/* 幅频特性曲线图 */}
      {chartData.length > 0 && (
        <div className="w-full h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 116, 139, 0.3)" />
              <XAxis
                dataKey="frequency"
                label={{ value: '驱动频率 ω (rad/s)', position: 'insideBottom', offset: -10 }}
                stroke="#64748b"
              />
              <YAxis
                label={{ value: '振幅 A (m)', angle: -90, position: 'insideLeft' }}
                stroke="#64748b"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
                formatter={(value: number, name: string) => [value.toFixed(4), name === 'amplitude' ? '振幅 (m)' : '相位 (rad)']}
              />
              <Legend />

              {/* 固有频率参考线 */}
              {response && (
                <ReferenceLine
                  x={response.natural_frequency}
                  stroke="#6366f1"
                  strokeDasharray="5 5"
                  label={{ value: `ω₀ = ${response.natural_frequency.toFixed(2)}`, fill: '#6366f1' }}
                />
              )}

              {/* 共振频率参考线 */}
              {response && response.resonance_frequency > 0 && (
                <ReferenceLine
                  x={response.resonance_frequency}
                  stroke="#10b981"
                  strokeDasharray="3 3"
                  label={{ value: `ωᵣ = ${response.resonance_frequency.toFixed(2)}`, fill: '#10b981' }}
                />
              )}

              {/* 振幅曲线 */}
              <Line
                type="monotone"
                dataKey="amplitude"
                stroke="#6366f1"
                strokeWidth={2}
                dot={false}
                name="振幅"
                activeDot={{ r: 6 }}
              />

              {/* 共振点标记 */}
              {response && response.resonance_point && (
                <Dot
                  cx={0}
                  cy={0}
                  r={6}
                  fill="#10b981"
                  stroke="#fff"
                  strokeWidth={2}
                  // 位置需要通过 transform 设置
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* 物理说明 */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50 rounded-md text-sm text-gray-700 dark:text-gray-300">
        <h4 className="font-semibold mb-2">物理原理说明:</h4>
        <ul className="list-disc list-inside space-y-1">
          <li><strong>固有频率</strong> ω₀ = √(k/m): 系统无阻尼时的自然振动频率</li>
          <li><strong>阻尼比</strong> ζ = c/(2√(mk)): 描述阻尼强度
            <ul className="list-disc list-inside ml-4 text-xs">
              <li>ζ &lt; 1: 欠阻尼，有共振峰</li>
              <li>ζ = 1: 临界阻尼，最快回到平衡位置</li>
              <li>ζ &gt; 1: 过阻尼，无共振峰</li>
            </ul>
          </li>
          <li><strong>共振频率</strong> ωᵣ = ω₀√(1 - 2ζ²): 振幅最大时的驱动频率</li>
          <li><strong>共振现象</strong>: 当驱动频率接近固有频率时，振幅显著增大</li>
        </ul>
      </div>
    </div>
  );
}
