/**
 * EnhancedDataChart - 增强版数据图表组件
 *
 * 功能增强:
 * - 加速度图表
 * - 能量图表（动能、势能、总能量）
 * - 多物体选择
 * - 图表导出（PNG、CSV）
 * - 数据统计信息
 */

import React, { useState, useMemo } from 'react';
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
  AreaChart,
  Area,
} from 'recharts';
import { useSimulationStore, HistoryDataPoint } from '@/store/useSimulationStore';
import { Button } from '@/components/ui/button';
import { Switch, SwitchGroup } from '@/components/ui/switch';

// 图表类型
type ChartType = 'position' | 'velocity' | 'acceleration' | 'energy';

// 能量数据接口
interface EnergyData {
  time: string;
  kinetic: string;      // 动能 (KE = 0.5 * m * v²)
  potential: string;    // 势能 (PE = m * g * h)
  total: string;        // 总能量 (E = KE + PE)
}

// 统计信息接口
interface Statistics {
  min: number;
  max: number;
  avg: number;
  current: number;
}

/**
 * EnhancedDataChart 组件
 */
export function EnhancedDataChart() {
  const [chartType, setChartType] = useState<ChartType>('position');
  const [selectedBodyId, setSelectedBodyId] = useState<string>('');
  const [showStatistics, setShowStatistics] = useState(false);

  const { currentTime, bodies, history } = useSimulationStore();

  // 获取所有物体 ID 列表
  const bodyIds = useMemo(() => Object.keys(bodies), [bodies]);

  // 默认选择第一个物体
  React.useEffect(() => {
    if (bodyIds.length > 0 && !selectedBodyId) {
      setSelectedBodyId(bodyIds[0]);
    }
  }, [bodyIds, selectedBodyId]);

  // 计算图表数据
  const chartData = useMemo(() => {
    if (history.length === 0 || !selectedBodyId) return [];

    const maxDataPoints = 200;
    const step = Math.max(1, Math.floor(history.length / maxDataPoints));

    return history
      .filter((_, index) => index % step === 0 || index === history.length - 1)
      .map((point) => {
        const body = point.bodies[selectedBodyId];
        if (!body) return null;

        const position = body.position;
        const velocity = body.velocity;
        const mass = body.mass || 1.0;

        // 计算速度大小
        const v = Math.sqrt(
          velocity[0] ** 2 + velocity[1] ** 2 + velocity[2] ** 2
        );

        // 计算高度（Y 轴位置）
        const h = position[1];

        // 计算加速度（从速度变化率）
        // 注意：这里需要相邻两个数据点来计算
        const index = history.indexOf(point);
        let ax = 0, ay = 0, az = 0;
        if (index > 0) {
          const prevPoint = history[index - 1];
          const prevBody = prevPoint.bodies[selectedBodyId];
          if (prevBody) {
            const dt = point.time - prevPoint.time;
            if (dt > 0) {
              ax = (velocity[0] - prevBody.velocity[0]) / dt;
              ay = (velocity[1] - prevBody.velocity[1]) / dt;
              az = (velocity[2] - prevBody.velocity[2]) / dt;
            }
          }
        }

        // 计算能量
        const g = 9.81;
        const kineticEnergy = 0.5 * mass * v ** 2;  // 动能
        const potentialEnergy = mass * g * h;       // 势能
        const totalEnergy = kineticEnergy + potentialEnergy; // 总能量

        return {
          time: point.time.toFixed(2),
          x: position[0].toFixed(2),
          y: position[1].toFixed(2),
          z: position[2].toFixed(2),
          vx: velocity[0].toFixed(2),
          vy: velocity[1].toFixed(2),
          vz: velocity[2].toFixed(2),
          v: v.toFixed(2),
          ax: ax.toFixed(2),
          ay: ay.toFixed(2),
          az: az.toFixed(2),
          kinetic: kineticEnergy.toFixed(2),
          potential: potentialEnergy.toFixed(2),
          total: totalEnergy.toFixed(2),
        };
      })
      .filter((data): data is NonNullable<typeof data> => data !== null);
  }, [history, selectedBodyId]);

  // 计算统计信息
  const statistics = useMemo((): Record<string, Statistics> => {
    if (chartData.length === 0) return {};

    const getStats = (key: string): Statistics => {
      const values = chartData.map((d) => parseFloat(d[key as keyof typeof d] as string));
      const min = Math.min(...values);
      const max = Math.max(...values);
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      const current = values[values.length - 1];

      return { min, max, avg, current };
    };

    switch (chartType) {
      case 'position':
        return {
          x: getStats('x'),
          y: getStats('y'),
          z: getStats('z'),
        };
      case 'velocity':
        return {
          v: getStats('v'),
        };
      case 'acceleration':
        return {
          ax: getStats('ax'),
          ay: getStats('ay'),
          az: getStats('az'),
        };
      case 'energy':
        return {
          kinetic: getStats('kinetic'),
          potential: getStats('potential'),
          total: getStats('total'),
        };
      default:
        return {};
    }
  }, [chartData, chartType]);

  // 导出图表为 CSV
  const exportCSV = () => {
    if (chartData.length === 0) return;

    const headers = Object.keys(chartData[0]).join(',');
    const rows = chartData.map((row) => Object.values(row).join(','));
    const csv = [headers, ...rows].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${chartType}-${selectedBodyId}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-gray-900/50 rounded-lg">
      {/* 标题栏 */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">数据图表</h2>
            <p className="text-sm text-white/50 mt-1">实时显示仿真数据</p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={exportCSV}
              disabled={chartData.length === 0}
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
              }
            >
              导出
            </Button>
          </div>
        </div>
      </div>

      {/* 控制面板 */}
      <div className="p-4 border-b border-white/10 space-y-3">
        {/* 图表类型选择 */}
        <div>
          <label className="text-xs text-white/60 block mb-2">图表类型</label>
          <div className="grid grid-cols-4 gap-2">
            {(['position', 'velocity', 'acceleration', 'energy'] as ChartType[]).map((type) => (
              <button
                key={type}
                onClick={() => setChartType(type)}
                className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                  chartType === type
                    ? 'bg-primary-500 text-white'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                {type === 'position' && '位置'}
                {type === 'velocity' && '速度'}
                {type === 'acceleration' && '加速度'}
                {type === 'energy' && '能量'}
              </button>
            ))}
          </div>
        </div>

        {/* 物体选择 */}
        {bodyIds.length > 1 && (
          <div>
            <label className="text-xs text-white/60 block mb-2">选择物体</label>
            <div className="flex gap-2 flex-wrap">
              {bodyIds.map((id) => (
                <button
                  key={id}
                  onClick={() => setSelectedBodyId(id)}
                  className={`py-1 px-3 rounded-lg text-xs font-medium transition-colors ${
                    selectedBodyId === id
                      ? 'bg-primary-500 text-white'
                      : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  {id}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 统计信息开关 */}
        <Switch
          label="显示统计信息"
          checked={showStatistics}
          onChange={setShowStatistics}
          size="sm"
        />
      </div>

      {/* 统计信息面板 */}
      {showStatistics && Object.keys(statistics).length > 0 && (
        <div className="px-4 py-2 border-b border-white/10">
          <StatisticsPanel statistics={statistics} chartType={chartType} />
        </div>
      )}

      {/* 图表区域 */}
      <div className="flex-1 p-4 min-h-0">
        {chartData.length === 0 ? (
          <div className="flex items-center justify-center h-full text-white/50">
            <p>暂无数据，请启动仿真</p>
          </div>
        ) : (
          <ChartDisplay
            data={chartData}
            chartType={chartType}
            currentPosition={currentTime}
          />
        )}
      </div>

      {/* 图例说明 */}
      <div className="p-4 border-t border-white/10">
        <ChartLegend chartType={chartType} />
      </div>
    </div>
  );
}

/**
 * 图表显示组件
 */
function ChartDisplay({
  data,
  chartType,
  currentPosition,
}: {
  data: any[];
  chartType: ChartType;
  currentPosition: number;
}) {
  switch (chartType) {
    case 'position':
      return <PositionChart data={data} currentPosition={currentPosition} />;
    case 'velocity':
      return <VelocityChart data={data} currentPosition={currentPosition} />;
    case 'acceleration':
      return <AccelerationChart data={data} currentPosition={currentPosition} />;
    case 'energy':
      return <EnergyChart data={data} currentPosition={currentPosition} />;
    default:
      return null;
  }
}

/**
 * 位置图表
 */
function PositionChart({
  data,
  currentPosition,
}: {
  data: Array<{ time: string; x: string; y: string; z: string }>;
  currentPosition: number;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
        <XAxis
          dataKey="time"
          stroke="#ffffff70"
          tick={{ fill: '#ffffff70', fontSize: 12 }}
          label={{ value: '时间 (s)', position: 'insideBottom', offset: -5, fill: '#ffffff70' }}
        />
        <YAxis
          stroke="#ffffff70"
          tick={{ fill: '#ffffff70', fontSize: 12 }}
          label={{ value: '位置 (m)', angle: -90, position: 'insideLeft', fill: '#ffffff70' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(17, 24, 39, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
          }}
          labelStyle={{ color: '#fff' }}
        />
        <Legend wrapperStyle={{ color: '#fff' }} />
        <ReferenceLine
          x={currentPosition.toFixed(2)}
          stroke="#ef4444"
          strokeWidth={2}
          strokeDasharray="5 5"
          label={{ value: '当前', fill: '#ef4444', fontSize: 12 }}
        />
        <Line type="monotone" dataKey="x" stroke="#6366f1" strokeWidth={2} dot={false} name="X 轴" />
        <Line type="monotone" dataKey="y" stroke="#10b981" strokeWidth={2} dot={false} name="Y 轴" />
        <Line type="monotone" dataKey="z" stroke="#f59e0b" strokeWidth={2} dot={false} name="Z 轴" />
      </LineChart>
    </ResponsiveContainer>
  );
}

/**
 * 速度图表
 */
function VelocityChart({
  data,
  currentPosition,
}: {
  data: Array<{ time: string; v: string }>;
  currentPosition: number;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
        <XAxis
          dataKey="time"
          stroke="#ffffff70"
          tick={{ fill: '#ffffff70', fontSize: 12 }}
          label={{ value: '时间 (s)', position: 'insideBottom', offset: -5, fill: '#ffffff70' }}
        />
        <YAxis
          stroke="#ffffff70"
          tick={{ fill: '#ffffff70', fontSize: 12 }}
          label={{ value: '速度 (m/s)', angle: -90, position: 'insideLeft', fill: '#ffffff70' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(17, 24, 39, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
          }}
          labelStyle={{ color: '#fff' }}
        />
        <Legend wrapperStyle={{ color: '#fff' }} />
        <ReferenceLine
          x={currentPosition.toFixed(2)}
          stroke="#ef4444"
          strokeWidth={2}
          strokeDasharray="5 5"
          label={{ value: '当前', fill: '#ef4444', fontSize: 12 }}
        />
        <Line type="monotone" dataKey="v" stroke="#10b981" strokeWidth={2} dot={false} name="速度" />
      </LineChart>
    </ResponsiveContainer>
  );
}

/**
 * 加速度图表
 */
function AccelerationChart({
  data,
  currentPosition,
}: {
  data: Array<{ time: string; ax: string; ay: string; az: string }>;
  currentPosition: number;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
        <XAxis
          dataKey="time"
          stroke="#ffffff70"
          tick={{ fill: '#ffffff70', fontSize: 12 }}
          label={{ value: '时间 (s)', position: 'insideBottom', offset: -5, fill: '#ffffff70' }}
        />
        <YAxis
          stroke="#ffffff70"
          tick={{ fill: '#ffffff70', fontSize: 12 }}
          label={{ value: '加速度 (m/s²)', angle: -90, position: 'insideLeft', fill: '#ffffff70' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(17, 24, 39, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
          }}
          labelStyle={{ color: '#fff' }}
        />
        <Legend wrapperStyle={{ color: '#fff' }} />
        <ReferenceLine
          x={currentPosition.toFixed(2)}
          stroke="#ef4444"
          strokeWidth={2}
          strokeDasharray="5 5"
          label={{ value: '当前', fill: '#ef4444', fontSize: 12 }}
        />
        <Line type="monotone" dataKey="ax" stroke="#6366f1" strokeWidth={2} dot={false} name="ax" />
        <Line type="monotone" dataKey="ay" stroke="#10b981" strokeWidth={2} dot={false} name="ay" />
        <Line type="monotone" dataKey="az" stroke="#f59e0b" strokeWidth={2} dot={false} name="az" />
      </LineChart>
    </ResponsiveContainer>
  );
}

/**
 * 能量图表
 */
function EnergyChart({
  data,
  currentPosition,
}: {
  data: EnergyData[];
  currentPosition: number;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
        <XAxis
          dataKey="time"
          stroke="#ffffff70"
          tick={{ fill: '#ffffff70', fontSize: 12 }}
          label={{ value: '时间 (s)', position: 'insideBottom', offset: -5, fill: '#ffffff70' }}
        />
        <YAxis
          stroke="#ffffff70"
          tick={{ fill: '#ffffff70', fontSize: 12 }}
          label={{ value: '能量 (J)', angle: -90, position: 'insideLeft', fill: '#ffffff70' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(17, 24, 39, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
          }}
          labelStyle={{ color: '#fff' }}
        />
        <Legend wrapperStyle={{ color: '#fff' }} />
        <ReferenceLine
          x={currentPosition.toFixed(2)}
          stroke="#ef4444"
          strokeWidth={2}
          strokeDasharray="5 5"
          label={{ value: '当前', fill: '#ef4444', fontSize: 12 }}
        />
        <Area
          type="monotone"
          dataKey="kinetic"
          stroke="#6366f1"
          fill="#6366f1"
          fillOpacity={0.3}
          name="动能"
        />
        <Area
          type="monotone"
          dataKey="potential"
          stroke="#10b981"
          fill="#10b981"
          fillOpacity={0.3}
          name="势能"
        />
        <Area
          type="monotone"
          dataKey="total"
          stroke="#f59e0b"
          fill="#f59e0b"
          fillOpacity={0.3}
          name="总能量"
          strokeWidth={3}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/**
 * 统计信息面板
 */
function StatisticsPanel({
  statistics,
  chartType,
}: {
  statistics: Record<string, Statistics>;
  chartType: ChartType;
}) {
  const formatValue = (value: number) => value.toFixed(3);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {Object.entries(statistics).map(([key, stats]) => (
        <div key={key} className="bg-white/5 rounded-lg p-2">
          <div className="text-xs text-white/60 mb-1">{key.toUpperCase()}</div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-white/50">最小:</span>
              <span className="text-white">{formatValue(stats.min)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/50">最大:</span>
              <span className="text-white">{formatValue(stats.max)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/50">平均:</span>
              <span className="text-white">{formatValue(stats.avg)}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span className="text-primary-400">当前:</span>
              <span className="text-primary-400">{formatValue(stats.current)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * 图例说明
 */
function ChartLegend({ chartType }: { chartType: ChartType }) {
  const items = useMemo(() => {
    switch (chartType) {
      case 'position':
        return [
          { color: '#6366f1', label: 'X 轴' },
          { color: '#10b981', label: 'Y 轴' },
          { color: '#f59e0b', label: 'Z 轴' },
        ];
      case 'velocity':
        return [{ color: '#10b981', label: '速度' }];
      case 'acceleration':
        return [
          { color: '#6366f1', label: 'ax' },
          { color: '#10b981', label: 'ay' },
          { color: '#f59e0b', label: 'az' },
        ];
      case 'energy':
        return [
          { color: '#6366f1', label: '动能 (KE)' },
          { color: '#10b981', label: '势能 (PE)' },
          { color: '#f59e0b', label: '总能量 (E)' },
        ];
      default:
        return [];
    }
  }, [chartType]);

  return (
    <div className="flex items-center justify-center gap-4 flex-wrap">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          <span className="text-xs text-white/70">{item.label}</span>
        </div>
      ))}
    </div>
  );
}
