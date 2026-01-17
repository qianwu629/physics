/**
 * MinimalEditor - 最小化场景编辑器
 *
 * 完全不使用 @react-three/drei，只使用 @react-three/fiber 的核心功能
 * 用于排除版本兼容性问题
 */

import React, { useState, useCallback, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// ============================================================================
// 类型定义
// ============================================================================

type ObjectType = 'sphere' | 'box' | 'cylinder';

interface SceneObjectData {
  id: string;
  type: ObjectType;
  position: [number, number, number];
  color: string;
}

// ============================================================================
// 辅助组件
// ============================================================================

// 简单的相机控制（不使用 OrbitControls）
function SimpleCameraControls() {
  const { camera, gl } = useThree();
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e: MouseEvent) => {
    isDragging.current = true;
    previousMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging.current) return;

    const deltaMove = {
      x: e.clientX - previousMousePosition.current.x,
      y: e.clientY - previousMousePosition.current.y
    };

    // 围绕原点旋转相机
    const rotationSpeed = 0.005;
    const spherical = new THREE.Spherical();
    spherical.setFromVector3(camera.position);

    spherical.theta -= deltaMove.x * rotationSpeed;
    spherical.phi -= deltaMove.y * rotationSpeed;

    spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi));

    camera.position.setFromSpherical(spherical);
    camera.lookAt(0, 0, 0);

    previousMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  React.useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [camera, gl]);

  return null;
}

// 网格辅助线
function GridHelper() {
  const gridRef = useRef<THREE.LineSegments | null>(null);

  React.useEffect(() => {
    if (!gridRef.current) return;

    const size = 20;
    const divisions = 20;
    const color1 = 0x8b5cf6;
    const color2 = 0x6366f1;

    const geometry = new THREE.BufferGeometry();
    const vertices = [];

    for (let i = 0; i <= divisions; i++) {
      const position = (i / divisions) * size - size / 2;

      // 平行于 Z 轴的线
      vertices.push(-size / 2, 0, position);
      vertices.push(size / 2, 0, position);

      // 平行于 X 轴的线
      vertices.push(position, 0, -size / 2);
      vertices.push(position, 0, size / 2);
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.5
    });

    const colors = [];
    for (let i = 0; i <= divisions; i++) {
      for (let j = 0; j < 4; j++) {
        if (j < 2) {
          colors.push(((color1 >> 16) & 255) / 255, ((color1 >> 8) & 255) / 255, (color1 & 255) / 255);
        } else {
          colors.push(((color2 >> 16) & 255) / 255, ((color2 >> 8) & 255) / 255, (color2 & 255) / 255);
        }
      }
    }

    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const line = new THREE.LineSegments(geometry, material);
    gridRef.current = line;
  }, []);

  return gridRef.current ? <primitive object={gridRef.current} /> : null;
}

// ============================================================================
// 主组件
// ============================================================================

export const MinimalEditor: React.FC = () => {
  const [objects, setObjects] = useState<SceneObjectData[]>([]);
  const [objectType, setObjectType] = useState<ObjectType>('sphere');
  const [logs, setLogs] = useState<string[]>([]);

  // 日志函数
  const addLog = useCallback((msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
    console.log('[MinimalEditor]', msg);
  }, []);

  // 创建物体
  const createObject = useCallback((x: number, z: number) => {
    const id = `${objectType}_${Date.now()}`;
    const colorMap: Record<ObjectType, string> = {
      sphere: '#3b82f6',
      box: '#ef4444',
      cylinder: '#10b981',
    };

    const newObj: SceneObjectData = {
      id,
      type: objectType,
      position: [x, 0.5, z],
      color: colorMap[objectType],
    };

    setObjects(prev => [...prev, newObj]);
    addLog(`✅ 创建 ${objectType} at [${x.toFixed(1)}, 0.5, ${z.toFixed(1)}]`);
  }, [objectType, addLog]);

  // 直接创建（随机位置）
  const handleDirectCreate = useCallback(() => {
    const x = (Math.random() - 0.5) * 8;
    const z = (Math.random() - 0.5) * 8;
    createObject(x, z);
  }, [createObject]);

  // 清空所有物体
  const clearAll = useCallback(() => {
    setObjects([]);
    addLog('🧹 已清空所有物体');
  }, [addLog]);

  // 渲染物体 - 使用纯 JSX 方式
  const renderObject = (obj: SceneObjectData) => {
    const { type, position, color, id } = obj;

    return (
      <mesh key={id} position={position} castShadow receiveShadow>
        {type === 'sphere' && <sphereGeometry args={[0.5, 16, 16]} />}
        {type === 'box' && <boxGeometry args={[1, 1, 1]} />}
        {type === 'cylinder' && <cylinderGeometry args={[0.5, 0.5, 1, 16]} />}
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.2}
        />
      </mesh>
    );
  };

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#0f172a',
      color: 'white',
      fontFamily: 'system-ui, sans-serif'
    }}>
      {/* 控制面板 */}
      <div style={{
        padding: '12px 16px',
        background: '#1e293b',
        borderBottom: '1px solid #334155',
        display: 'flex',
        gap: '12px',
        alignItems: 'center'
      }}>
        <h1 style={{ margin: 0, fontSize: '16px', color: '#6366f1' }}>
          🔧 最小化编辑器
        </h1>

        <select
          value={objectType}
          onChange={(e) => setObjectType(e.target.value as ObjectType)}
          style={{
            padding: '8px',
            background: '#374151',
            color: 'white',
            border: '1px solid #475569',
            borderRadius: '6px'
          }}
        >
          <option value="sphere">⚪ 球体</option>
          <option value="box">⬜ 立方体</option>
          <option value="cylinder">🔷 圆柱体</option>
        </select>

        <button
          onClick={handleDirectCreate}
          style={{
            padding: '8px 16px',
            background: '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px'
          }}
        >
          ⚡ 创建物体
        </button>

        <button
          onClick={clearAll}
          style={{
            padding: '8px 16px',
            background: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px'
          }}
        >
          🗑️ 清空
        </button>

        <div style={{ marginLeft: 'auto', fontSize: '12px', color: '#94a3b8' }}>
          物体: <strong style={{ color: 'white' }}>{objects.length}</strong>
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 3D 视口 */}
        <div style={{ flex: 1 }}>
          <Canvas
            camera={{ position: [8, 6, 8], fov: 50 }}
            style={{ width: '100%', height: '100%' }}
            gl={{ antialias: false }}
          >
            <color attach="background" args={['#0f172a']} />
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 10, 5]} intensity={0.8} />

            <SimpleCameraControls />
            <GridHelper />

            {/* 地面 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial color="#1e293b" opacity={0.8} transparent />
            </mesh>

            {/* 渲染所有物体 */}
            {objects.map(obj => renderObject(obj))}
          </Canvas>

          <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            background: 'rgba(0,0,0,0.7)',
            padding: '8px 12px',
            borderRadius: '6px',
            fontSize: '12px'
          }}>
            💡 拖拽鼠标旋转视角
          </div>
        </div>

        {/* 日志面板 */}
        <div style={{
          width: '280px',
          background: '#1e293b',
          borderLeft: '1px solid #334155',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155', fontSize: '12px', color: '#64748b' }}>
            操作日志 ({logs.length})
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px', fontSize: '11px', fontFamily: 'monospace' }}>
            {logs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                点击"创建物体"开始测试
              </div>
            ) : (
              logs.slice(-20).map((log, i) => (
                <div key={i} style={{ marginBottom: '4px', color: '#94a3b8' }}>
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MinimalEditor;
