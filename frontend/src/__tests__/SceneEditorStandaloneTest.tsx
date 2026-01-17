/**
 * 完全独立的场景编辑器测试
 * 不依赖 useSceneEditor Hook，直接管理状态
 */

import React, { useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// 简化的物体类型
interface SimpleObject {
  id: string;
  type: 'sphere' | 'box';
  position: [number, number, number];
  color: string;
}

export const SceneEditorStandaloneTest: React.FC = () => {
  const [objects, setObjects] = useState<SimpleObject[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [isCreateMode, setIsCreateMode] = useState(false);

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
    console.log(`[独立测试] ${message}`);
  }, []);

  const createObject = useCallback((position: [number, number, number]) => {
    addLog(`开始创建物体，位置: [${position.join(', ')}]`);

    const objectId = `obj_${Date.now()}`;
    const newObject: SimpleObject = {
      id: objectId,
      type: 'sphere',
      position,
      color: `#${Math.floor(Math.random() * 16777215).toString(16)}`,
    };

    setObjects(prev => {
      const updated = [...prev, newObject];
      addLog(`物体已创建，当前总数: ${updated.length}`);
      return updated;
    });

    addLog(`物体创建完成，ID: ${objectId}`);
  }, [addLog]);

  const handleClick = useCallback((event: any) => {
    if (!event.point) return;

    const position: [number, number, number] = [
      event.point.x,
      event.point.y + 1, // 抬高 1 单位
      event.point.z,
    ];

    addLog(`点击平面，位置: [${position.map(v => v.toFixed(2)).join(', ')}]`);

    if (isCreateMode) {
      createObject(position);
    }
  }, [isCreateMode, createObject, addLog]);

  const clearAll = useCallback(() => {
    setObjects([]);
    setLogs([]);
    addLog('已清空所有物体和日志');
  }, [addLog]);

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: '#0f172a' }}>
      {/* 顶部控制栏 */}
      <div style={{
        padding: '16px',
        background: 'rgba(30, 41, 59, 0.8)',
        borderBottom: '1px solid rgba(99, 102, 241, 0.3)',
        display: 'flex',
        gap: '16px',
        alignItems: 'center',
      }}>
        <h2 style={{ margin: 0, color: '#6366f1' }}>独立编辑器测试</h2>

        <button
          onClick={() => setIsCreateMode(!isCreateMode)}
          style={{
            padding: '10px 20px',
            background: isCreateMode ? 'rgba(16, 185, 129, 0.2)' : 'rgba(99, 102, 241, 0.2)',
            color: isCreateMode ? '#10b981' : '#6366f1',
            border: `1px solid ${isCreateMode ? '#10b981' : '#6366f1'}`,
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          {isCreateMode ? '✓ 创建模式 (已激活)' : '➕ 创建模式 (点击激活)'}
        </button>

        <button
          onClick={clearAll}
          style={{
            padding: '10px 20px',
            background: 'rgba(239, 68, 68, 0.2)',
            color: '#ef4444',
            border: '1px solid #ef4444',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          🗑️ 清空
        </button>

        <div style={{ marginLeft: 'auto', color: '#94a3b8' }}>
          物体数量: {objects.length}
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 左侧日志 */}
        <div style={{
          width: '350px',
          background: 'rgba(30, 41, 59, 0.5)',
          borderRight: '1px solid rgba(99, 102, 241, 0.3)',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{
            padding: '12px',
            borderBottom: '1px solid rgba(99, 102, 241, 0.3)',
            background: 'rgba(15, 23, 42, 0.5)',
          }}>
            <h3 style={{ margin: 0, fontSize: '14px', color: '#6366f1' }}>
              📝 事件日志 ({logs.length})
            </h3>
          </div>
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '12px',
            fontFamily: 'monospace',
            fontSize: '12px',
          }}>
            {logs.length === 0 ? (
              <div style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>
                暂无日志<br />
                {isCreateMode ? '点击右侧平面创建物体' : '先激活创建模式'}
              </div>
            ) : (
              logs.map((log, index) => (
                <div
                  key={index}
                  style={{
                    padding: '6px 8px',
                    marginBottom: '4px',
                    background: 'rgba(0, 0, 0, 0.2)',
                    borderRadius: '4px',
                    borderLeft: '3px solid #6366f1',
                    wordBreak: 'break-all',
                  }}
                >
                  {log}
                </div>
              ))
            )}
          </div>
        </div>

        {/* 右侧 3D 视口 */}
        <div style={{ flex: 1, position: 'relative' }}>
          <Canvas
            camera={{ position: [5, 5, 5], fov: 50 }}
            style={{ width: '100%', height: '100%' }}
          >
            {/* 灯光 */}
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 10, 5]} />

            {/* 轨道控制 */}
            <OrbitControls enabled={!isCreateMode} />

            {/* 网格 */}
            <gridHelper args={[20, 20]} />

            {/* 物体列表 */}
            {objects.map((obj) => (
              <mesh key={obj.id} position={obj.position}>
                <sphereGeometry args={[1, 32, 32]} />
                <meshStandardMaterial color={obj.color} />
              </mesh>
            ))}

            {/* 创建模式下的点击平面 */}
            {isCreateMode && (
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.01, 0]}
                onClick={(e) => {
                  console.log('[独立测试] 平面点击事件:', e.point);
                  e.stopPropagation();
                  handleClick(e);
                }}
              >
                <planeGeometry args={[20, 20]} />
                <meshBasicMaterial
                  color="#6366f1"
                  transparent
                  opacity={0.3}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            {/* 地面 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial color="#1f2937" opacity={0.5} transparent />
            </mesh>
          </Canvas>

          {/* 模式指示器 */}
          <div style={{
            position: 'absolute',
            top: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 16px',
            background: 'rgba(0, 0, 0, 0.7)',
            color: 'white',
            borderRadius: '20px',
            pointerEvents: 'none',
          }}>
            {isCreateMode ? '✏️ 创建模式 - 点击平面创建球体' : '👆 浏览模式'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SceneEditorStandaloneTest;
