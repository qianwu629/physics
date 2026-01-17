import { useMemo } from 'react';
import { useSimulationStore } from '@/store/useSimulationStore';
import * as THREE from 'three';

interface UseTrajectoryOptions {
  maxTrajectoryPoints?: number;
}

/**
 * useTrajectory - 从 history 数据提取运动轨迹
 *
 * 功能:
 * - 从 history 数据提取每个物体的轨迹点
 * - 限制轨迹长度防止内存溢出
 * - 支持按物体 ID 查询轨迹
 *
 * @example
 * const { trajectories, getTrajectory } = useTrajectory({ maxTrajectoryPoints: 1000 });
 * const sphereTrajectory = getTrajectory('sphere_1');
 */
export function useTrajectory(options: UseTrajectoryOptions = {}) {
  const { maxTrajectoryPoints = 1000 } = options;
  const history = useSimulationStore((state) => state.history);

  // 从 history 提取每个物体的轨迹
  const trajectories = useMemo(() => {
    const result: Record<string, THREE.Vector3[]> = {};

    history.forEach((point) => {
      Object.entries(point.bodies).forEach(([id, body]) => {
        if (!result[id]) result[id] = [];
        result[id].push(new THREE.Vector3(...body.position));
      });
    });

    // 限制每个轨迹的长度
    Object.keys(result).forEach((id) => {
      if (result[id].length > maxTrajectoryPoints) {
        result[id] = result[id].slice(-maxTrajectoryPoints);
      }
    });

    return result;
  }, [history, maxTrajectoryPoints]);

  // 获取单个物体的轨迹
  const getTrajectory = (objectId: string): THREE.Vector3[] => {
    return trajectories[objectId] || [];
  };

  return {
    trajectories,
    getTrajectory,
  };
}
