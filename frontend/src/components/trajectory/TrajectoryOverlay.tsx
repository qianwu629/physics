import React from 'react';
import { useTrajectory } from '@/hooks/useTrajectory';
import { useSimulationStore } from '@/store/useSimulationStore';
import { Line } from '@react-three/drei';

/**
 * TrajectoryLine - 轨迹线组件
 * 从 Viewport3D.tsx 复用，渲染单条轨迹线
 */
function TrajectoryLine({ points, color }: { points: THREE.Vector3[]; color: string }) {
  if (points.length < 2) return null;

  return (
    <Line
      points={points}
      color={color}
      opacity={0.6}
      transparent
      lineWidth={2}
    />
  );
}

/**
 * 颜色映射函数（从 Viewport3D.tsx 复用）
 * 为每个物体生成一致的基于 ID 的颜色
 */
function getBodyColor(id: string): string {
  const colors = [
    '#6366f1', // Indigo
    '#f472b6', // Pink
    '#34d399', // Emerald
    '#fbbf24', // Amber
    '#60a5fa', // Blue
    '#a78bfa', // Violet
    '#f87171', // Red
    '#2dd4bf', // Teal
  ];
  const index = parseInt(id.replace(/\D/g, '')) || 0;
  return colors[index % colors.length];
}

/**
 * TrajectoryOverlay - 轨迹叠加层组件
 *
 * 功能:
 * - 自动从 history 提取轨迹数据
 * - 为每个物体渲染独立的轨迹线
 * - 颜色与物体颜色一致
 * - 只渲染有效轨迹（>= 2 个点）
 *
 * @example
 * <Canvas>
 *   <TrajectoryOverlay />
 * </Canvas>
 */
export function TrajectoryOverlay() {
  const { trajectories } = useTrajectory();
  const bodies = useSimulationStore((state) => state.bodies);

  return (
    <group>
      {Object.entries(trajectories).map(([id, points]) => {
        // 只渲染有效的轨迹（>= 2 个点）
        if (points.length < 2) return null;

        const color = getBodyColor(id);
        return <TrajectoryLine key={id} points={points} color={color} />;
      })}
    </group>
  );
}
