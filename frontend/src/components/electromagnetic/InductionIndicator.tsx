/**
 * InductionIndicator - 电磁感应指示器组件
 *
 * 可视化电磁感应现象（法拉第定律、楞次定律）
 */

import React from 'react';
import { ElectromagneticInduction } from '@/hooks/useElectromagneticField';

// ============================================================================
// 类型定义
// ============================================================================

export interface InductionIndicatorProps {
  /** 电磁感应数据 */
  induction: ElectromagneticInduction;
  /** 线圈面积向量 */
  area?: [number, number, number];
  /** 是否显示磁通量 */
  showFlux?: boolean;
  /** 是否显示感应电动势 */
  showEMF?: boolean;
  /** 是否显示电流方向 */
  showCurrentDirection?: boolean;
  /** 样式类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

// ============================================================================
// IndicationIndicator 组件
// ============================================================================

export const InductionIndicator: React.FC<InductionIndicatorProps> = ({
  induction,
  area,
  showFlux = true,
  showEMF = true,
  showCurrentDirection = true,
  className = '',
  style,
}) => {
  const { flux, fluxChangeRate, emf, currentDirection } = induction;

  // 格式化数值显示
  const formatValue = (value: number): string => {
    if (Math.abs(value) < 1e-10) return '0';
    if (Math.abs(value) >= 1e3) return `${(value / 1e3).toFixed(2)} k`;
    if (Math.abs(value) >= 1) return value.toFixed(2);
    if (Math.abs(value) >= 1e-3) return `${(value * 1e3).toFixed(2)} m`;
    return `${(value * 1e6).toFixed(2)} μ`;
  };

  // 获取电流方向图标
  const getCurrentDirectionIcon = (): string => {
    if (!currentDirection) return '⏺';
    return currentDirection === 'clockwise' ? '🔃' : '🔄';
  };

  // 获取电流方向文本
  const getCurrentDirectionText = (): string => {
    if (!currentDirection) return '无电流';
    return currentDirection === 'clockwise' ? '顺时针' : '逆时针';
  };

  // 判断电动势极性
  const getEMFPolarity = (): string => {
    if (Math.abs(emf) < 1e-10) return '0';
    return emf > 0 ? '+' : '-';
  };

  return (
    <div
      className={`induction-indicator ${className}`}
      style={style}
    >
      {/* 磁通量 */}
      {showFlux && (
        <div className="flex items-center gap-3 mb-3">
          <div className="text-sm text-gray-400">磁通量 Φ</div>
          <div className="text-lg font-mono text-white">
            {formatValue(flux)} Wb
          </div>
          {fluxChangeRate !== 0 && (
            <div className={`text-xs px-2 py-0.5 rounded ${
              fluxChangeRate > 0 ? 'bg-success-500/20 text-success-400' : 'bg-error-500/20 text-error-400'
            }`}>
              {fluxChangeRate > 0 ? '↑' : '↓'} {formatValue(Math.abs(fluxChangeRate))} Wb/s
            </div>
          )}
        </div>
      )}

      {/* 感应电动势 */}
      {showEMF && (
        <div className="flex items-center gap-3 mb-3">
          <div className="text-sm text-gray-400">感应电动势 ε</div>
          <div className="text-lg font-mono text-white">
            {getEMFPolarity()} {formatValue(Math.abs(emf))} V
          </div>
          <div className="text-xs text-gray-500">
            = -dΦ/dt
          </div>
        </div>
      )}

      {/* 电流方向 */}
      {showCurrentDirection && currentDirection && (
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-400">感应电流</div>
          <div className="text-2xl">
            {getCurrentDirectionIcon()}
          </div>
          <div className="text-sm text-white">
            {getCurrentDirectionText()}
          </div>
          <div className="text-xs text-gray-500">
            (楞次定律)
          </div>
        </div>
      )}

      {/* 法拉第定律说明 */}
      <div className="mt-4 p-3 bg-white/5 rounded-lg">
        <div className="text-xs text-gray-400 mb-2">法拉第电磁感应定律</div>
        <div className="text-sm text-white font-mono">
          ε = -dΦ/dt
        </div>
        <div className="text-xs text-gray-500 mt-1">
          感应电动势等于磁通量变化率的负值
        </div>
      </div>
    </div>
  );
};

/**
 * 3D 线圈组件
 */
export const InductionCoil: React.FC<{
  radius: number;
  turns: number;
  area: [number, number, number];
  induction: ElectromagneticInduction;
  showCurrent?: boolean;
}> = ({ radius, turns, area, induction, showCurrent = true }) => {
  const coilColor = '#f59e0b';
  const currentColor = induction.currentDirection === 'clockwise' ? '#ef4444' : '#3b82f6';

  return (
    <group>
      {/* 线圈 */}
      {Array.from({ length: turns }).map((_, i) => (
        <mesh
          key={i}
          position={[0, i * 0.2, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[radius, 0.02, 16, 100]} />
          <meshStandardMaterial
            color={coilColor}
            metalness={0.8}
            roughness={0.2}
            emissive={showCurrent ? currentColor : '#000000'}
            emissiveIntensity={showCurrent ? 0.3 : 0}
          />
        </mesh>
      ))}

      {/* 电流方向指示器 */}
      {showCurrent && induction.currentDirection && (
        <group position={[0, (turns * 0.2) / 2, 0]}>
          <mesh>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshStandardMaterial
              color={induction.currentDirection === 'clockwise' ? '#ef4444' : '#3b82f6'}
            />
          </mesh>
          {induction.currentDirection === 'clockwise' ? (
            <arrowHelper args={[new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0), radius * 0.5, '#ef4444']} />
          ) : (
            <arrowHelper args={[new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 0), radius * 0.5, '#3b82f6']} />
          )}
        </group>
      )}
    </group>
  );
};

export default InductionIndicator;
