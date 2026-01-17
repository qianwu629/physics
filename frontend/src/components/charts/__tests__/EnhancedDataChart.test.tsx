/**
 * EnhancedDataChart 组件单元测试
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EnhancedDataChart } from '../EnhancedDataChart';

// Mock Recharts
vi.mock('recharts', () => ({
  LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
  Line: ({ dataKey, stroke }: any) => (
    <div data-testid={`line-${dataKey}`} data-stroke={stroke} />
  ),
  XAxis: ({ dataKey }: any) => <div data-testid="x-axis" data-key={dataKey} />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
  AreaChart: ({ children }: any) => <div data-testid="area-chart">{children}</div>,
  Area: ({ dataKey }: any) => <div data-testid={`area-${dataKey}`} />,
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  Bar: ({ dataKey }: any) => <div data-testid={`bar-${dataKey}`} />,
}));

describe('EnhancedDataChart', () => {
  const mockData = [
    { time: 0, x: 0, y: 0, z: 0 },
    { time: 1, x: 1, y: 1, z: 1 },
    { time: 2, x: 2, y: 4, z: 8 },
    { time: 3, x: 3, y: 9, z: 27 },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('应该渲染图表', () => {
    render(<EnhancedDataChart data={mockData} />);

    expect(screen.getByTestId('line-chart')).toBeDefined();
  });

  it('应该显示位置数据', () => {
    render(<EnhancedDataChart data={mockData} dataType="position" />);

    expect(screen.getByTestId('line-x')).toBeDefined();
    expect(screen.getByTestId('line-y')).toBeDefined();
    expect(screen.getByTestId('line-z')).toBeDefined();
  });

  it('应该显示速度数据', () => {
    const velocityData = [
      { time: 0, vx: 1, vy: 0, vz: 0 },
      { time: 1, vx: 1, vy: 2, vz: 0 },
      { time: 2, vx: 1, vy: 4, vz: 6 },
    ];

    render(<EnhancedDataChart data={velocityData} dataType="velocity" />);

    expect(screen.getByTestId('line-vx')).toBeDefined();
    expect(screen.getByTestId('line-vy')).toBeDefined();
    expect(screen.getByTestId('line-vz')).toBeDefined();
  });

  it('应该显示加速度数据', () => {
    const accelerationData = [
      { time: 0, ax: 0, ay: 0, az: 9.8 },
      { time: 1, ax: 0, ay: 0, az: 9.8 },
      { time: 2, ax: 0, ay: 0, az: 9.8 },
    ];

    render(<EnhancedDataChart data={accelerationData} dataType="acceleration" />);

    expect(screen.getByTestId('line-ax')).toBeDefined();
    expect(screen.getByTestId('line-ay')).toBeDefined();
    expect(screen.getByTestId('line-az')).toBeDefined();
  });

  it('应该显示能量数据', () => {
    const energyData = [
      { time: 0, kinetic: 0, potential: 100, total: 100 },
      { time: 1, kinetic: 50, potential: 50, total: 100 },
      { time: 2, kinetic: 100, potential: 0, total: 100 },
    ];

    render(<EnhancedDataChart data={energyData} dataType="energy" />);

    expect(screen.getByTestId('area-kinetic')).toBeDefined();
    expect(screen.getByTestId('area-potential')).toBeDefined();
    expect(screen.getByTestId('area-total')).toBeDefined();
  });

  it('应该支持物体选择', () => {
    const multiBodyData = {
      body1: [
        { time: 0, x: 0, y: 0, z: 0 },
        { time: 1, x: 1, y: 1, z: 1 },
      ],
      body2: [
        { time: 0, x: 2, y: 2, z: 2 },
        { time: 1, x: 3, y: 3, z: 3 },
      ],
    };

    render(
      <EnhancedDataChart
        data={multiBodyData.body1}
        availableBodies={['body1', 'body2']}
        selectedBodies={['body1']}
        onBodySelect={vi.fn()}
      />
    );

    expect(screen.getByTestId('line-chart')).toBeDefined();
  });

  it('应该支持切换图表类型', () => {
    const { container } = render(
      <EnhancedDataChart data={mockData} chartType="bar" />
    );

    expect(screen.getByTestId('bar-chart')).toBeDefined();
  });

  it('应该支持导出数据为 CSV', () => {
    const mockExport = vi.fn();
    render(
      <EnhancedDataChart
        data={mockData}
        onExport={mockExport}
        showExportButton
      />
    );

    const exportButton = screen.getByText('导出 CSV');
    expect(exportButton).toBeDefined();

    fireEvent.click(exportButton);
    expect(mockExport).toHaveBeenCalledWith('csv');
  });

  it('应该支持导出数据为 JSON', () => {
    const mockExport = vi.fn();
    render(
      <EnhancedDataChart
        data={mockData}
        onExport={mockExport}
        showExportButton
        exportFormat="json"
      />
    );

    const exportButton = screen.getByText('导出 JSON');
    expect(exportButton).toBeDefined();

    fireEvent.click(exportButton);
    expect(mockExport).toHaveBeenCalledWith('json');
  });

  it('应该显示统计信息', () => {
    render(
      <EnhancedDataChart
        data={mockData}
        showStatistics
      />
    );

    // 验证统计信息显示
    expect(screen.getByText(/平均值/)).toBeDefined();
    expect(screen.getByText(/最大值/)).toBeDefined();
    expect(screen.getByText(/最小值/)).toBeDefined();
  });

  it('应该支持自定义颜色', () => {
    const customColors = {
      x: '#ff0000',
      y: '#00ff00',
      z: '#0000ff',
    };

    const { container } = render(
      <EnhancedDataChart
        data={mockData}
        dataType="position"
        customColors={customColors}
      />
    );

    expect(screen.getByTestId('line-x')).toHaveAttribute('data-stroke', '#ff0000');
    expect(screen.getByTestId('line-y')).toHaveAttribute('data-stroke', '#00ff00');
    expect(screen.getByTestId('line-z')).toHaveAttribute('data-stroke', '#0000ff');
  });

  it('应该支持显示/隐藏数据系列', () => {
    const { container } = render(
      <EnhancedDataChart
        data={mockData}
        dataType="position"
        visibleSeries={['x', 'y']}
      />
    );

    expect(screen.getByTestId('line-x')).toBeDefined();
    expect(screen.getByTestId('line-y')).toBeDefined();
    expect(screen.queryByTestId('line-z')).toBeNull();
  });

  it('应该支持时间范围缩放', () => {
    const onTimeRangeChange = vi.fn();

    render(
      <EnhancedDataChart
        data={mockData}
        timeRange={[0, 2]}
        onTimeRangeChange={onTimeRangeChange}
        showTimeRangeSelector
      />
    );

    // 验证时间范围选择器存在
    expect(screen.getByText(/时间范围/)).toBeDefined();
  });

  it('应该支持实时更新模式', () => {
    render(
      <EnhancedDataChart
        data={mockData}
        realTime
        maxDataPoints={100}
      />
    );

    expect(screen.getByTestId('line-chart')).toBeDefined();
  });

  it('应该显示空状态', () => {
    render(<EnhancedDataChart data={[]} />);

    expect(screen.getByText(/暂无数据/)).toBeDefined();
  });

  it('应该支持自定义标题', () => {
    render(
      <EnhancedDataChart
        data={mockData}
        title="位置-时间图表"
      />
    );

    expect(screen.getByText('位置-时间图表')).toBeDefined();
  });

  it('应该支持自定义尺寸', () => {
    const { container } = render(
      <EnhancedDataChart
        data={mockData}
        width={800}
        height={400}
      />
    );

    const chart = container.querySelector('.chart-container');
    expect(chart).toHaveStyle({ width: '800px', height: '400px' });
  });

  it('应该响应窗口大小变化', () => {
    const { container } = render(
      <EnhancedDataChart
        data={mockData}
        responsive
      />
    );

    const chart = container.querySelector('.chart-container');
    expect(chart).toHaveClass('responsive');
  });
});
