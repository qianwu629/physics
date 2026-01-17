/**
 * 测量工具使用示例
 *
 * 展示如何在实际项目中使用测量工具功能
 */

import React, { useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { useMeasurementTool, MeasurementType } from '@/hooks/useMeasurementTool';
import { MeasurementOverlay, MeasurementPoints, MeasurementPanel } from '@/components/measurement';
import { useSimulationStore } from '@/store/useSimulationStore';

/**
 * 示例 1: 基础测量工具集成
 * 展示如何在 3D 场景中集成测量工具
 */
export function MeasurementToolExample() {
  const measurementTool = useMeasurementTool({
    enabled: true,
    autoClear: false,
  });

  // 处理场景点击事件
  const handleSceneClick = useCallback((event: any) => {
    if (!measurementTool.isMeasuring) return;

    // 获取点击位置的 3D 坐标
    const point = event.point;
    if (point) {
      measurementTool.addPoint(point);
    }
  }, [measurementTool]);

  return (
    <div className="w-full h-screen relative">
      {/* 3D 场景 */}
      <Canvas
        shadows
        camera={{ position: [5, 5, 5], fov: 50 }}
        onClick={handleSceneClick}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
        <Grid args={[20, 20]} />
        <OrbitControls enableDamping dampingFactor={0.05} />

        {/* 测量点标记 */}
        {measurementTool.isMeasuring && (
          <MeasurementPoints
            points={measurementTool.points}
            activeType={measurementTool.activeType}
          />
        )}

        {/* 测量结果可视化 */}
        <MeasurementOverlay measurements={measurementTool.measurements} />

        {/* 示例物体 */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="indigo" />
        </mesh>
      </Canvas>

      {/* 测量工具面板 */}
      <MeasurementPanel
        active={true}
        activeType={measurementTool.activeType}
        measurements={measurementTool.measurements}
        isMeasuring={measurementTool.isMeasuring}
        onStartMeasurement={measurementTool.startMeasurement}
        onCancelMeasurement={measurementTool.cancelMeasurement}
        onClearMeasurements={measurementTool.clearMeasurements}
        onDeleteMeasurement={measurementTool.deleteMeasurement}
      />
    </div>
  );
}

/**
 * 示例 2: 自动速度测量
 * 自动跟踪物体的移动并计算速度
 */
export function AutoVelocityMeasurementExample() {
  const measurementTool = useMeasurementTool();
  const bodies = useSimulationStore((state) => state.bodies);
  const bodyPositionsRef = useRef<Record<string, { position: THREE.Vector3; timestamp: number }>>({});

  // 定期测量物体速度
  useFrame(() => {
    const now = Date.now();
    const measurementInterval = 1000; // 每秒测量一次

    Object.entries(bodies).forEach(([bodyId, body]) => {
      const lastRecord = bodyPositionsRef.current[bodyId];
      const currentPosition = new THREE.Vector3(...body.position);

      if (lastRecord) {
        const timeDelta = (now - lastRecord.timestamp) / 1000;

        // 只有当时间间隔足够时才测量
        if (timeDelta >= measurementInterval / 1000) {
          measurementTool.measureVelocity(
            bodyId,
            lastRecord.position,
            currentPosition,
            timeDelta
          );

          // 更新记录
          bodyPositionsRef.current[bodyId] = {
            position: currentPosition,
            timestamp: now,
          };
        }
      } else {
        // 初始化记录
        bodyPositionsRef.current[bodyId] = {
          position: currentPosition,
          timestamp: now,
        };
      }
    });
  });

  return (
    <div className="w-full h-screen relative">
      <Canvas>
        <MeasurementOverlay measurements={measurementTool.measurements} />
      </Canvas>

      <MeasurementPanel
        measurements={measurementTool.measurements}
        onClearMeasurements={measurementTool.clearMeasurements}
        onDeleteMeasurement={measurementTool.deleteMeasurement}
      />
    </div>
  );
}

/**
 * 示例 3: 快捷键支持
 * 使用键盘快捷键快速切换测量模式
 */
export function ShortcutMeasurementExample() {
  const measurementTool = useMeasurementTool();

  // 键盘快捷键处理
  React.useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      // D: 距离测量
      if (event.key === 'd' || event.key === 'D') {
        measurementTool.startMeasurement(MeasurementType.DISTANCE);
      }
      // A: 角度测量
      else if (event.key === 'a' || event.key === 'A') {
        measurementTool.startMeasurement(MeasurementType.ANGLE);
      }
      // V: 速度测量
      else if (event.key === 'v' || event.key === 'V') {
        measurementTool.startMeasurement(MeasurementType.VELOCITY);
      }
      // ESC: 取消测量
      else if (event.key === 'Escape') {
        measurementTool.cancelMeasurement();
      }
      // C: 清除所有测量
      else if (event.key === 'c' || event.key === 'C') {
        measurementTool.clearMeasurements();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [measurementTool]);

  return <MeasurementToolExample />;
}

/**
 * 示例 4: 测量结果导出
 * 将测量结果导出为 CSV 或 JSON 格式
 */
export function MeasurementExportExample() {
  const measurementTool = useMeasurementTool();
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json');

  const exportMeasurements = () => {
    const data = measurementTool.measurements;

    if (exportFormat === 'json') {
      // 导出为 JSON
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `measurements-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      // 导出为 CSV
      const headers = ['ID', 'Type', 'Value', 'Unit'];
      const rows = data.map(m => {
        switch (m.type) {
          case MeasurementType.DISTANCE:
            return [m.id, 'Distance', (m as DistanceMeasurement).distance.toFixed(2), 'm'];
          case MeasurementType.ANGLE:
            return [m.id, 'Angle', (m as AngleMeasurement).angleDegrees.toFixed(1), 'deg'];
          case MeasurementType.VELOCITY:
            return [m.id, 'Velocity', (m as VelocityMeasurement).velocity.toFixed(2), 'm/s'];
          default:
            return [m.id, 'Unknown', 'N/A', ''];
        }
      });

      const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `measurements-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div>
      <MeasurementToolExample />

      {/* 导出控制面板 */}
      <FloatPanel title="导出测量" width={300} defaultPosition={[360, 20]}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">
              导出格式
            </label>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'json' | 'csv')}
              className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg"
            >
              <option value="json">JSON</option>
              <option value="csv">CSV</option>
            </select>
          </div>

          <button
            onClick={exportMeasurements}
            disabled={measurementTool.measurements.length === 0}
            className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            导出测量结果 ({measurementTool.measurements.length})
          </button>
        </div>
      </FloatPanel>
    </div>
  );
}

// 引用 FloatPanel（如果尚未导入）
import { FloatPanel } from '@/components/ui/panel';
