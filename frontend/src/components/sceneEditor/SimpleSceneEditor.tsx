/**
 * 极简场景编辑器
 * 最简单的物体创建实现
 */

import React, { useState, useCallback } from 'react';
import { Canvas, ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

type Object3D = {
  id: string;
  x: number;
  y: number;
  z: number;
  color: string;
};

export const SimpleSceneEditor: React.FC = () => {
  const [objects, setObjects] = useState<Object3D[]>([]);
  const [mode, setMode] = useState<'view' | 'create'>('view');

  // 使用 useCallback 和函数式状态更新避免闭包问题
  const handlePlaneClick = useCallback((event: ThreeEvent<MouseEvent>) => {
    console.log('[SimpleSceneEditor] 平面点击事件:', {
      mode,
      hasPoint: !!event.point,
      point: event.point,
    });

    if (mode !== 'create') {
      console.log('[SimpleSceneEditor] 忽略点击：不在创建模式');
      return;
    }

    if (!event.point) {
      console.warn('[SimpleSceneEditor] 忽略点击：没有 point 数据');
      return;
    }

    // 使用函数式状态更新，避免闭包陷阱
    setObjects(prevObjects => {
      const newObject: Object3D = {
        id: `obj_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        x: event.point.x,
        y: event.point.y + 1,
        z: event.point.z,
        color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'),
      };

      console.log('[SimpleSceneEditor] 创建物体:', newObject);
      return [...prevObjects, newObject];
    });
  }, [mode]);

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#0f172a', color: 'white', fontFamily: 'sans-serif', display: 'flex', flexDirection: 'column' }}>
      {/* 顶部栏 */}
      <div style={{ padding: '16px', background: '#1e293b', borderBottom: '1px solid #334155', display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
        <h1 style={{ margin: 0, fontSize: '18px' }}>场景编辑器</h1>
        <button
          onClick={() => setMode(mode === 'view' ? 'create' : 'view')}
          style={{
            padding: '8px 16px',
            background: mode === 'create' ? '#10b981' : '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          {mode === 'view' ? '👀 浏览模式' : '✏️ 创建模式'}
        </button>
        <button
          onClick={() => {
            setObjects([]);
            console.log('[SimpleSceneEditor] 已清空所有物体');
          }}
          style={{ padding: '8px 16px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          清空
        </button>
        <span style={{ marginLeft: 'auto', color: '#94a3b8' }}>物体: {objects.length}</span>
      </div>

      {/* 3D 视口 */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <Canvas
          camera={{ position: [0, 5, 5], fov: 50 }}
          style={{ width: '100%', height: '100%' }}
          dpr={[1, 2]}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[5, 5, 5]} intensity={1} />
          <OrbitControls enabled={mode === 'view'} enableDamping={false} />
          <gridHelper args={[10, 10, '#444444', '#222222']} />

          {/* 物体 */}
          {objects.map((obj) => (
            <mesh key={obj.id} position={[obj.x, obj.y, obj.z]} castShadow>
              <sphereGeometry args={[0.5, 16, 16]} />
              <meshStandardMaterial color={obj.color} roughness={0.5} metalness={0.5} />
            </mesh>
          ))}

          {/* 地面 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[10, 10]} />
            <meshStandardMaterial color="#1f2937" roughness={0.8} />
          </mesh>

          {/* 点击平面 - 仅在创建模式显示 */}
          {mode === 'create' && (
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.01, 0]}
              onClick={handlePlaneClick}
              onPointerDown={(e) => {
                console.log('[SimpleSceneEditor] onPointerDown:', e.point);
              }}
            >
              <planeGeometry args={[10, 10]} />
              <meshBasicMaterial color="#6366f1" transparent opacity={0.3} side={2} />
            </mesh>
          )}
        </Canvas>
      </div>

      {/* 提示 */}
      <div style={{
        position: 'absolute',
        bottom: '16px',
        left: '16px',
        padding: '12px',
        background: 'rgba(0, 0, 0, 0.7)',
        borderRadius: '8px',
        fontSize: '14px',
      }}>
        {mode === 'create' ? '✏️ 点击平面创建球体' : '👀 拖拽旋转视角'}
      </div>
    </div>
  );
};

export default SimpleSceneEditor;
