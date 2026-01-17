import React, { useMemo } from 'react';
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
} from 'recharts';
import { useSimulationStore, HistoryDataPoint } from '@/store/useSimulationStore';

/**
 * DataChart - 实时数据图表
 *
 * 功能:
 * - 位置-时间曲线
 * - 速度-时间曲线
 * - 实时数据更新（使用真实历史数据）
 */

// 图表类型
type ChartType = 'position' | 'velocity';

/**
 * DataChart 组件
 */
export function DataChart() {
  const [chartType, setChartType] = React.useState<ChartType>('position');
  const { currentTime, bodies, history } = useSimulationStore();

  // 转换历史数据为图表数据格式
  const chartData = useMemo(() => {
    if (history.length === 0) return [];

    const bodyId = Object.keys(bodies)[0]; // 使用第一个物体的数据
    // 如果没有物体，尝试从历史记录中找第一个物体 ID
    const effectiveBodyId = bodyId || (history[0] && history[0].bodies && Object.keys(history[0].bodies)[0]);

    if (!effectiveBodyId) return [];

    // 降采样：如果数据点太多，进行降采样以提高性能
    const maxDataPoints = 100; // Reduced for performance in small widget
    const step = Math.max(1, Math.floor(history.length / maxDataPoints));

    return history
      .filter((_, index) => index % step === 0 || index === history.length - 1)
      .map((point) => {
        const body = point.bodies[effectiveBodyId];
        if (!body) return null;

        return {
          time: point.time.toFixed(2),
          x: body.position[0],
          y: body.position[1],
          z: body.position[2],
          vx: body.velocity[0],
          vy: body.velocity[1],
          vz: body.velocity[2],
        };
      })
      .filter((data): data is NonNullable<typeof data> => data !== null);
  }, [history, bodies]);

  return (
    <div className="flex flex-col h-full w-full" data-testid="data-chart">
      {/* 图表类型切换 - Floating on top right */}
      <div className="absolute top-2 right-2 z-10 flex gap-1 bg-skin-base/40 rounded-lg p-0.5 backdrop-blur-sm border border-skin-border/10">
        <ChartTypeButton
          type="position"
          label="位置"
          selected={chartType === 'position'}
          onClick={() => setChartType('position')}
        />
        <ChartTypeButton
          type="velocity"
          label="速度"
          selected={chartType === 'velocity'}
          onClick={() => setChartType('velocity')}
        />
      </div>

      {/* 图表区域 */}
      <div className="flex-1 w-full h-full" data-testid="chart-display-area">
        {chartData.length === 0 ? (
          <div className="flex items-center justify-center h-full text-skin-muted/30 text-xs">
            <p>等待数据...</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--color-border) / 0.1)" vertical={false} />
              <XAxis 
                dataKey="time" 
                stroke="rgb(var(--color-text-muted) / 0.5)" 
                fontSize={9} 
                tickLine={false}
                axisLine={false}
                minTickGap={30}
              />
              <YAxis 
                stroke="rgb(var(--color-text-muted) / 0.5)" 
                fontSize={9} 
                tickLine={false}
                axisLine={false}
                width={30}
              />
              <Tooltip
                contentStyle={{ 
                  backgroundColor: 'rgb(var(--color-bg-panel))', 
                  borderColor: 'rgb(var(--color-border))', 
                  borderRadius: '8px',
                  fontSize: '10px',
                  padding: '4px 8px',
                  color: 'rgb(var(--color-text-base))'
                }}
                itemStyle={{ padding: 0 }}
                labelStyle={{ color: 'rgb(var(--color-text-muted))', marginBottom: '2px' }}
              />
              {chartType === 'position' ? (
                <>
                  <Line type="monotone" dataKey="x" stroke="#0ea5e9" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="y" stroke="#10b981" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="z" stroke="#f59e0b" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                </>
              ) : (
                <>
                  <Line type="monotone" dataKey="vx" stroke="#0ea5e9" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="vy" stroke="#10b981" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="vz" stroke="#f59e0b" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      
      {/* Legend - Absolute bottom left */}
      {chartData.length > 0 && (
         <div className="absolute bottom-2 left-2 flex gap-2 text-[9px] font-mono pointer-events-none text-skin-muted">
            <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-[#0ea5e9]"></div>X</div>
            <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-[#10b981]"></div>Y</div>
            <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]"></div>Z</div>
         </div>
      )}
    </div>
  );
}

function ChartTypeButton({
  type,
  label,
  selected,
  onClick,
}: {
  type: ChartType;
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
        selected
          ? 'bg-skin-primary/20 text-skin-primary'
          : 'text-skin-muted/50 hover:text-skin-muted'
      }`}
    >
      {label}
    </button>
  );
}
