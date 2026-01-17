import React, { useRef, useEffect, useState, useMemo, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, Line } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore, HistoryDataPoint } from '@/store/useSimulationStore';
import { useThemeStore } from '@/store/useThemeStore';
import { TrajectoryOverlay } from '@/components/trajectory/TrajectoryOverlay';

const THEME_CONFIG = {
  'deep-space': {
    bg: '#020617', // slate-950
    gridCell: '#1e293b', // slate-800
    gridSection: '#334155', // slate-700
  },
  'clean-lab': {
    bg: '#e2e8f0', // slate-200 (Darkened from white to reduce glare)
    gridCell: '#94a3b8', // slate-400
    gridSection: '#64748b', // slate-500
  },
  'cyber-hud': {
    bg: '#020617', // Slate-950
    gridCell: '#172554', // Blue-950
    gridSection: '#0891b2', // Cyan-600
  },
};

const THEME_OBJECT_STYLES = {
  'deep-space': {
    colors: [
      '#3b82f6', // blue-500
      '#8b5cf6', // violet-500
      '#ec4899', // pink-500
      '#f97316', // orange-500
      '#06b6d4', // cyan-500
      '#10b981', // emerald-500
    ],
    material: {
      roughness: 0.7,
      metalness: 0.2,
      emissiveIntensity: 0.1,
    }
  },
  'clean-lab': {
    colors: [
      '#2563eb', // blue-600
      '#dc2626', // red-600
      '#059669', // emerald-600
      '#d97706', // amber-600
      '#7c3aed', // violet-600
      '#db2777', // pink-600
    ],
    material: {
      roughness: 0.2,
      metalness: 0.1, // Plastic look
      emissiveIntensity: 0,
    }
  },
  'ice-protocol': {
    colors: [
      '#00f0ff', // Neon Cyan
      '#ff00ff', // Neon Magenta
      '#ffff00', // Neon Yellow
      '#00ff00', // Neon Lime
      '#ff00aa', // Hot Pink
      '#aa00ff', // Violet
    ],
    material: {
      roughness: 0.1,
      metalness: 0.9,
      emissiveIntensity: 0.6,
    }
  }
};

/**
 * Viewport3D - Three.js 3D 渲染视口
 *
 * 功能:
 * - 3D 场景渲染
 * - 相机控制（轨道、缩放、平移）
 * - 网格辅助线
 * - 物体可视化（从 store 实时更新）
 * - 轨迹线绘制（从历史数据）
 * - 性能监控
 */

interface SceneObject {
  id: string;
  type: 'sphere' | 'box' | 'cylinder';
  position: [number, number, number];
  rotation?: [number, number, number, number]; // quaternion
  color?: string;
  radius?: number;
  size?: [number, number, number];
}

/**
 * 场景组件 - 渲染 3D 场景
 * 从 store 读取物体数据并渲染
 */
function Scene() {
  // 从 store 读取物体状态
  const bodies = useSimulationStore((state) => state.bodies);
  const theme = useThemeStore((state) => state.theme);
  
  const themeConfig = THEME_CONFIG[theme as keyof typeof THEME_CONFIG] || THEME_CONFIG['deep-space'];
  const objectStyle = THEME_OBJECT_STYLES[theme as keyof typeof THEME_OBJECT_STYLES] || THEME_OBJECT_STYLES['deep-space'];

  // 将 bodies 对象转换为数组
  const bodyEntries = useMemo(() => Object.entries(bodies), [bodies]);

  const getThemeColor = (id: string) => {
    const index = parseInt(id.replace(/\D/g, '')) || 0;
    return objectStyle.colors[index % objectStyle.colors.length];
  };

  return (
    <>
      <color attach="background" args={[themeConfig.bg]} />

      {/* 环境光 */}
      <ambientLight intensity={1} />

      {/* 网格辅助线 - 颜色随主题变化 */}
      <Grid 
        args={[20, 20]} 
        cellColor={themeConfig.gridCell} 
        sectionColor={themeConfig.gridSection} 
        fadeDistance={25}
        fadeStrength={1}
      />
      
      {/* 坐标轴辅助线 */}
      <axesHelper args={[5]} />

      {/* 轨道控制 */}
      <OrbitControls enableDamping dampingFactor={0.05} />

      {/* 轨迹叠加层 */}
      <TrajectoryOverlay />

      {/* 渲染所有物体 */}
      {bodyEntries.map(([id, body]) => {
        // 四元数格式: [x, y, z, w]，需要转换成 THREE.Quaternion
        const quaternion = body.rotation
          ? new THREE.Quaternion(
              body.rotation[0], // x
              body.rotation[1], // y
              body.rotation[2], // z
              body.rotation[3]  // w
            )
          : new THREE.Quaternion(0, 0, 0, 1); // 单位四元数（无旋转）
          
        const color = getThemeColor(id);

        return (
          <mesh
            key={id}
            position={body.position as [number, number, number]}
            quaternion={quaternion}
            castShadow
          >
          <sphereGeometry args={[body.radius || 0.5, 32, 32]} />
          <meshStandardMaterial
            color={color}
            roughness={objectStyle.material.roughness}
            metalness={objectStyle.material.metalness}
            emissive={color}
            emissiveIntensity={objectStyle.material.emissiveIntensity}
          />
        </mesh>
        );
      })}
    </>
  );
}

/**
 * 轨迹线组件
 * 导出供其他组件复用（如 TrajectoryOverlay）
 */
export function TrajectoryLine({ points, color }: { points: THREE.Vector3[]; color: string }) {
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
 * 为每个物体生成颜色（基于 ID）
 * 导出供其他组件复用（如 TrajectoryOverlay）
 */
export function getBodyColor(id: string): string {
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
 * LOD (Level of Detail) 球体组件
 * 根据与相机距离自动切换细节级别
 */
interface LODSphereProps {
  position: [number, number, number];
  rotation?: [number, number, number, number];
  color: string;
  radius?: number;
}

function LODSphere({ position, rotation, color, radius = 0.5 }: LODSphereProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  const [detailLevel, setDetailLevel] = useState<'high' | 'medium' | 'low'>('high');

  // 计算与相机的距离并更新细节级别
  useEffect(() => {
    if (!meshRef.current) return;

    const updateDetailLevel = () => {
      const distance = camera.position.distanceTo(
        new THREE.Vector3(...position)
      );

      // 根据距离选择细节级别
      if (distance < 10) {
        setDetailLevel('high');   // 近距离：高细节
      } else if (distance < 20) {
        setDetailLevel('medium'); // 中距离：中等细节
      } else {
        setDetailLevel('low');    // 远距离：低细节
      }
    };

    updateDetailLevel();

    // 监听相机移动
    const handleCameraChange = () => {
      updateDetailLevel();
    };

    camera.addEventListener('change', handleCameraChange);

    return () => {
      camera.removeEventListener('change', handleCameraChange);
    };
  }, [camera, position]);

  // 根据细节级别选择几何体分段数
  const segments = {
    high: 32,
    medium: 16,
    low: 8,
  }[detailLevel];

  return (
    <mesh ref={meshRef} position={position} castShadow>
      <sphereGeometry args={[radius, segments, segments]} />
      <meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
    </mesh>
  );
}

/**
 * LOD InstancedMesh 组件 - 结合实例化渲染和细节层次
 */
interface LODInstancedSpheresProps {
  objects: SceneObject[];
}

function LODInstancedSpheres({ objects }: LODInstancedSpheresProps) {
  const { camera } = useThree();
  const [groupedObjects, setGroupedObjects] = useState<{
    high: SceneObject[];
    medium: SceneObject[];
    low: SceneObject[];
  }>({ high: [], medium: [], low: [] });

  // 根据距离分组物体
  useEffect(() => {
    const high: SceneObject[] = [];
    const medium: SceneObject[] = [];
    const low: SceneObject[] = [];

    objects.forEach((obj) => {
      const distance = camera.position.distanceTo(
        new THREE.Vector3(...obj.position)
      );

      if (distance < 10) {
        high.push(obj);
      } else if (distance < 20) {
        medium.push(obj);
      } else {
        low.push(obj);
      }
    });

    setGroupedObjects({ high, medium, low });
  }, [objects, camera]);

  // 计算要显示的对象：如果分组后有任何对象，使用分组后的；否则使用原始对象
  // 这确保了初始渲染时（useEffect 执行前）物体也能显示
  const displayObjects = useMemo(() => {
    const hasGroupedObjects =
      groupedObjects.high.length > 0 ||
      groupedObjects.medium.length > 0 ||
      groupedObjects.low.length > 0;

    if (hasGroupedObjects) {
      return groupedObjects;
    } else {
      // 初始渲染前，将所有物体放入 medium 组作为默认显示
      return { high: [], medium: objects, low: [] };
    }
  }, [groupedObjects, objects]);

  return (
    <>
      {displayObjects.high.length > 0 && (
        <InstancedSpheres objects={displayObjects.high} segments={32} />
      )}
      {displayObjects.medium.length > 0 && (
        <InstancedSpheres objects={displayObjects.medium} segments={16} />
      )}
      {displayObjects.low.length > 0 && (
        <InstancedSpheres objects={displayObjects.low} segments={8} />
      )}
    </>
  );
}

/**
 * InstancedMesh 组件 - 批量渲染相同类型的物体
 * 使用 LOD 优化渲染性能
 */
interface InstancedObjectsProps {
  objects: SceneObject[];
}

function InstancedObjects({ objects }: InstancedObjectsProps) {
  // 按类型分组
  const spheres = objects.filter(obj => obj.type === 'sphere');
  const boxes = objects.filter(obj => obj.type === 'box');
  const cylinders = objects.filter(obj => obj.type === 'cylinder');

  return (
    <>
      {/* 球体使用 LOD 优化 */}
      {spheres.length > 0 && <LODInstancedSpheres objects={spheres} />}
      {/* 立方体和圆柱体使用标准实例化渲染 */}
      {boxes.length > 0 && <InstancedBoxes objects={boxes} />}
      {cylinders.length > 0 && <InstancedCylinders objects={cylinders} />}
    </>
  );
}

/**
 * 批量渲染球体
 */
interface InstancedSpheresProps {
  objects: SceneObject[];
  segments?: number;
}

function InstancedSpheres({ objects, segments = 16 }: InstancedSpheresProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = objects.length;

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (!meshRef.current) return;

    objects.forEach((obj, i) => {
      // 设置位置
      dummy.position.set(...obj.position);

      // 设置旋转（如果有四元数）
      if (obj.rotation) {
        dummy.quaternion.set(...obj.rotation);
      } else {
        dummy.rotation.set(0, 0, 0);
      }

      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);

      // 设置颜色
      color.set(obj.color || '#6366f1');
      meshRef.current!.setColorAt(i, color);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [objects, dummy, color]);

  if (count === 0) return null;

  const radius = objects[0]?.radius || 0.5;

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      castShadow
    >
      <sphereGeometry args={[radius, segments, segments]} />
      <meshStandardMaterial roughness={0.3} metalness={0.7} />
    </instancedMesh>
  );
}

/**
 * 批量渲染立方体
 */
function InstancedBoxes({ objects }: { objects: SceneObject[] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = objects.length;

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (!meshRef.current) return;

    objects.forEach((obj, i) => {
      dummy.position.set(...obj.position);

      if (obj.rotation) {
        dummy.quaternion.set(...obj.rotation);
      } else {
        dummy.rotation.set(0, 0, 0);
      }

      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);

      color.set(obj.color || '#6366f1');
      meshRef.current!.setColorAt(i, color);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [objects, dummy, color]);

  if (count === 0) return null;

  const size = objects[0]?.size || [1, 1, 1];

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      castShadow
    >
      <boxGeometry args={size} />
      <meshStandardMaterial roughness={0.3} metalness={0.7} />
    </instancedMesh>
  );
}

/**
 * 批量渲染圆柱体
 */
function InstancedCylinders({ objects }: { objects: SceneObject[] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = objects.length;

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (!meshRef.current) return;

    objects.forEach((obj, i) => {
      dummy.position.set(...obj.position);

      if (obj.rotation) {
        dummy.quaternion.set(...obj.rotation);
      } else {
        dummy.rotation.set(0, 0, 0);
      }

      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);

      color.set(obj.color || '#6366f1');
      meshRef.current!.setColorAt(i, color);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [objects, dummy, color]);

  if (count === 0) return null;

  const radius = objects[0]?.radius || 0.5;

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      castShadow
    >
      <cylinderGeometry args={[radius, radius, 1, 16]} />
      <meshStandardMaterial roughness={0.3} metalness={0.7} />
    </instancedMesh>
  );
}

/**
 * 物体组件
 */
function SceneObject({ object }: { object: SceneObject }) {
  const meshRef = useRef<THREE.Mesh>(null);

  // 更新物体位置和旋转
  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.position.set(...object.position);
      if (object.rotation) {
        meshRef.current.quaternion.set(...object.rotation);
      }
    }
  }, [object.position, object.rotation]);

  const color = object.color || '#6366f1';

  if (object.type === 'sphere') {
    return (
      <mesh ref={meshRef} position={object.position} castShadow>
        <sphereGeometry args={[object.radius || 0.5, 32, 32]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
      </mesh>
    );
  }

  if (object.type === 'box') {
    return (
      <mesh ref={meshRef} position={object.position} castShadow>
        <boxGeometry args={object.size || [1, 1, 1]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
      </mesh>
    );
  }

  if (object.type === 'cylinder') {
    return (
      <mesh ref={meshRef} position={object.position} castShadow>
        <cylinderGeometry args={[object.radius || 0.5, object.radius || 0.5, 1, 32]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
      </mesh>
    );
  }

  return null;
}

/**
 * 性能状态接口
 */
interface PerformanceStats {
  fps: number;
  frameTime: number;
  frameCount: number;
  avgFrameTime: number;
}

/**
 * 增强版性能监控组件
 */
function PerformanceMonitor() {
  const [stats, setStats] = useState<PerformanceStats>({
    fps: 0,
    frameTime: 0,
    frameCount: 0,
    avgFrameTime: 0,
  });
  const [isVisible, setIsVisible] = useState(false);

  const frameTimesRef = useRef<number[]>([]);
  const lastFrameTimeRef = useRef<number>(performance.now());
  const frameCountRef = useRef<number>(0);

  useEffect(() => {
    let animationFrameId: number;

    const updateStats = () => {
      const now = performance.now();
      const frameTime = now - lastFrameTimeRef.current;
      lastFrameTimeRef.current = now;

      // 记录最近 60 帧的时间
      frameTimesRef.current.push(frameTime);
      if (frameTimesRef.current.length > 60) {
        frameTimesRef.current.shift();
      }

      frameCountRef.current++;

      // 每秒更新一次显示
      if (frameCountRef.current % 60 === 0) {
        const avgFrameTime =
          frameTimesRef.current.reduce((a, b) => a + b, 0) /
          frameTimesRef.current.length;

        const fps = Math.round(1000 / avgFrameTime);

        setStats({
          fps,
          frameTime: Math.round(frameTime * 100) / 100,
          frameCount: frameCountRef.current,
          avgFrameTime: Math.round(avgFrameTime * 100) / 100,
        });
      }

      animationFrameId = requestAnimationFrame(updateStats);
    };

    animationFrameId = requestAnimationFrame(updateStats);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // 性能状态颜色
  const getStatusColor = () => {
    if (stats.fps >= 55) return '#10B981'; // 绿色 - 良好
    if (stats.fps >= 30) return '#F59E0B'; // 橙色 - 可接受
    return '#EF4444'; // 红色 - 需要优化
  };

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed top-4 left-4 z-50 bg-gray-800 text-white px-3 py-2 rounded-lg hover:bg-gray-700 transition-colors"
        style={{ fontFamily: 'monospace', fontSize: '12px' }}
      >
        📊 FPS
      </button>
    );
  }

  return (
    <div
      className="fixed top-4 left-4 z-50 bg-gray-900/90 text-white px-4 py-3 rounded-lg backdrop-blur-sm border border-gray-700"
      style={{ fontFamily: 'monospace', fontSize: '12px', minWidth: '150px' }}
    >
        <div className="flex items-center justify-between mb-2">
          <span className="font-bold">性能监控</span>
          <button
            onClick={() => setIsVisible(false)}
            className="text-gray-400 hover:text-white ml-4"
          >
            ✕
          </button>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-400">FPS:</span>
            <span style={{ color: getStatusColor(), fontWeight: 'bold' }}>
              {stats.fps}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">帧时间:</span>
            <span>{stats.frameTime} ms</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">平均帧时间:</span>
            <span>{stats.avgFrameTime} ms</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">总帧数:</span>
            <span>{stats.frameCount}</span>
          </div>
        </div>

        {/* 性能条 */}
        <div className="mt-3 h-2 bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${Math.min((stats.fps / 60) * 100, 100)}%`,
              backgroundColor: getStatusColor(),
            }}
          />
        </div>

        <div className="mt-2 text-xs text-gray-500">
          {stats.fps >= 55 ? '✓ 性能良好' : stats.fps >= 30 ? '⚠ 性能可优化' : '✗ 需要优化'}
        </div>
      </div>
  );
}

/**
 * 物体信息面板
 */
function ObjectInfoPanel() {
  const bodies = useSimulationStore((state) => state.bodies);
  const currentTime = useSimulationStore((state) => state.currentTime);
  const bodyCount = Object.keys(bodies).length;

  return (
    <div className="absolute top-4 right-4 px-3 py-2 glass rounded-lg text-xs text-white/70 space-y-1">
      <div>时间: {currentTime.toFixed(2)}s</div>
      <div>物体数: {bodyCount}</div>
      {bodyCount > 0 && (
        <div className="pt-2 border-t border-white/10 space-y-0.5">
          {Object.entries(bodies).slice(0, 5).map(([id, body]) => (
            <div key={id} className="flex justify-between gap-4">
              <span className="text-white/50">{id}:</span>
              <span className="font-mono">
                ({body.position[0].toFixed(1)}, {body.position[1].toFixed(1)}, {body.position[2].toFixed(1)})
              </span>
            </div>
          ))}
          {bodyCount > 5 && (
            <div className="text-white/50 italic">... 还有 {bodyCount - 5} 个物体</div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Viewport3D 主组件 - 使用 R3F（修复版）
 * 关键修复：preserveDrawingBuffer: true
 */
export function Viewport3D() {
  return (
    <div className="w-full h-full relative" data-testid="viewport-3d">
      {/* Three.js Canvas - 关键修复：preserveDrawingBuffer: true */}
      <Canvas
        style={{ width: '100%', height: '100%' }}
        camera={{ position: [10, 10, 10], fov: 60 }}
        shadows
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: 'high-performance',
          stencil: false,
          depth: true,
          preserveDrawingBuffer: true, // 关键修复：保留绘制缓冲区
        }}
        dpr={[1, 1.5]}
        performance={{ min: 0.5 }}
      >
        <Scene />
      </Canvas>

      {/* 性能监控 */}
      <PerformanceMonitor />

      {/* 物体信息面板 */}
      <ObjectInfoPanel />

      {/* 控制提示 */}
      <div className="absolute bottom-4 left-4 px-3 py-2 glass rounded-lg text-xs text-white/70">
        <div>🖱️ 左键拖动旋转</div>
        <div>🖱️ 右键拖动平移</div>
        <div>🖱️ 滚轮缩放</div>
      </div>
    </div>
  );
}
