/**
 * BasicEditor - 基础场景编辑器
 *
 * 专注于核心物体创建功能，暂时禁用所有高级功能以避免崩溃
 * 不使用 TransformControls，不使用任何可能导致崩溃的组件
 */

import React, { useState, useCallback } from 'react';
import { Canvas, ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// ============================================================================
// 类型定义
// ============================================================================

type ObjectType = 'sphere' | 'box' | 'cylinder';

interface SimpleObject {
  id: string;
  type: ObjectType;
  position: [number, number, number];
  color: string;
}

// ============================================================================
// 主组件
// ============================================================================

export const BasicEditor: React.FC = () => {
  const [objects, setObjects] = useState<SimpleObject[]>([]);
  const [objectType, setObjectType] = useState<ObjectType>('sphere');
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  // 日志函数
  const addLog = useCallback((msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
    console.log('[BasicEditor]', msg);
  }, []);

  // 创建物体
  const createObject = useCallback((type: ObjectType, x: number, z: number) => {
    const id = `${type}_${Date.now()}`;
    const colorMap: Record<ObjectType, string> = {
      sphere: '#3b82f6',
      box: '#ef4444',
      cylinder: '#10b981',
    };

    const newObj: SimpleObject = {
      id,
      type,
      position: [x, 0.5, z],
      color: colorMap[type],
    };

    setObjects(prev => [...prev, newObj]);
    addLog(`✅ 创建 ${type} at [${x.toFixed(2)}, 0.5, ${z.toFixed(2)}]`);
    return id;
  }, [addLog]);

  // 处理场景点击
  const handleSceneClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    if (!isCreateMode) {
      addLog('⚠️ 请先切换到创建模式');
      return;
    }

    if (!e.point) {
      addLog('❌ 点击位置无效');
      return;
    }

    const { x, z } = e.point;
    createObject(objectType, x, z);

    // 创建后自动切换回查看模式
    setIsCreateMode(false);
  }, [isCreateMode, objectType, createObject, addLog]);

  // 直接创建（随机位置）
  const handleDirectCreate = useCallback(() => {
    const x = (Math.random() - 0.5) * 8;
    const z = (Math.random() - 0.5) * 8;
    createObject(objectType, x, z);
  }, [objectType, createObject]);

  // 切换创建模式
  const toggleCreateMode = useCallback(() => {
    setIsCreateMode(prev => {
      const newVal = !prev;
      addLog(newVal ? '➕ 进入创建模式' : '👀 进入查看模式');
      return newVal;
    });
  }, [addLog]);

  // 清空所有物体
  const clearAll = useCallback(() => {
    setObjects([]);
    setSelectedId(null);
    addLog('🧹 已清空所有物体');
  }, [addLog]);

  // 渲染几何体
  const renderGeometry = (type: ObjectType) => {
    switch (type) {
      case 'sphere':
        return <sphereGeometry args={[0.5, 16, 16]} />;
      case 'box':
        return <boxGeometry args={[1, 1, 1]} />;
      case 'cylinder':
        return <cylinderGeometry args={[0.5, 0.5, 1, 16]} />;
    }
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
      {/* 顶部控制栏 */}
      <div style={{
        padding: '12px 16px',
        background: '#1e293b',
        borderBottom: '1px solid #334155',
        display: 'flex',
        gap: '12px',
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <h1 style={{ margin: 0, fontSize: '16px', color: '#6366f1' }}>
          🔧 基础场景编辑器
        </h1>

        <div style={{ width: 1, height: 24, background: '#334155' }} />

        {/* 创建模式切换 */}
        <button
          onClick={toggleCreateMode}
          style={{
            padding: '8px 16px',
            background: isCreateMode ? '#10b981' : '#374151',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 500
          }}
        >
          {isCreateMode ? '➕ 创建模式' : '👀 查看模式'}
        </button>

        {/* 物体类型选择 */}
        <select
          value={objectType}
          onChange={(e) => setObjectType(e.target.value as ObjectType)}
          style={{
            padding: '8px',
            background: '#374151',
            color: 'white',
            border: '1px solid #475569',
            borderRadius: '6px',
            fontSize: '13px'
          }}
        >
          <option value="sphere">⚪ 球体</option>
          <option value="box">⬜ 立方体</option>
          <option value="cylinder">🔷 圆柱体</option>
        </select>

        {/* 直接创建按钮 */}
        <button
          onClick={handleDirectCreate}
          style={{
            padding: '8px 16px',
            background: '#f59e0b',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 500
          }}
        >
          ⚡ 直接创建
        </button>

        {/* 清空按钮 */}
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

        {/* 统计信息 */}
        <div style={{ marginLeft: 'auto', fontSize: '12px', color: '#94a3b8' }}>
          物体: <strong style={{ color: 'white' }}>{objects.length}</strong>
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 3D 视口 */}
        <div style={{ flex: 1, position: 'relative' }}>
          <Canvas
            camera={{ position: [8, 6, 8], fov: 50 }}
            style={{ width: '100%', height: '100%' }}
            gl={{ antialias: false }}
          >
            <color attach="background" args={['#0f172a']} />
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 10, 5]} intensity={0.8} />
            <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
            <gridHelper args={[20, 20, '#475569', '#334155']} />

            {/* 渲染所有物体 */}
            {objects.map((obj) => (
              <group key={obj.id} position={obj.position}>
                <mesh>
                  {renderGeometry(obj.type)}
                  <meshStandardMaterial
                    color={obj.color}
                    emissive={obj.color}
                    emissiveIntensity={0.2}
                  />
                </mesh>

                {/* 选中高亮 */}
                {selectedId === obj.id && (
                  <mesh>
                    <sphereGeometry args={[0.7, 8, 8]} />
                    <meshBasicMaterial color="#ffff00" wireframe />
                  </mesh>
                )}
              </group>
            ))}

            {/* 点击平面（仅在创建模式） */}
            {isCreateMode && (
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.01, 0]}
                onClick={handleSceneClick}
              >
                <planeGeometry args={[20, 20]} />
                <meshBasicMaterial color="#6366f1" transparent opacity={0.2} side={THREE.DoubleSide} />
              </mesh>
            )}

            {/* 地面 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial color="#1e293b" opacity={0.8} transparent />
            </mesh>
          </Canvas>

          {/* 提示信息 */}
          <div style={{
            position: 'absolute',
            top: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,0.7)',
            padding: '8px 16px',
            borderRadius: '20px',
            fontSize: '13px',
            pointerEvents: 'none'
          }}>
            {isCreateMode ? '💡 点击蓝色区域创建物体' : '💡 点击"创建模式"或"直接创建"按钮'}
          </div>
        </div>

        {/* 右侧面板 */}
        <div style={{
          width: '300px',
          background: '#1e293b',
          borderLeft: '1px solid #334155',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* 物体列表 */}
          <div style={{ padding: '12px', borderBottom: '1px solid #334155' }}>
            <h3 style={{ margin: 0, fontSize: '13px', color: '#94a3b8' }}>
              物体列表 ({objects.length})
            </h3>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {objects.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: '#64748b', fontSize: '12px' }}>
                暂无物体<br />点击"直接创建"或切换到创建模式
              </div>
            ) : (
              objects.map((obj) => (
                <div
                  key={obj.id}
                  onClick={() => setSelectedId(obj.id)}
                  style={{
                    padding: '10px',
                    marginBottom: '8px',
                    background: selectedId === obj.id ? 'rgba(99, 102, 241, 0.2)' : 'rgba(0,0,0,0.2)',
                    border: `1px solid ${obj.color}`,
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '16px' }}>
                      {obj.type === 'sphere' ? '⚪' : obj.type === 'box' ? '⬜' : '🔷'}
                    </span>
                    <span style={{ flex: 1 }}>
                      {obj.type}
                    </span>
                    <span style={{ color: '#64748b', fontSize: '10px' }}>
                      [{obj.position[0].toFixed(1)}, {obj.position[2].toFixed(1)}]
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 日志面板 */}
          <div style={{ borderTop: '1px solid #334155' }}>
            <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155', fontSize: '11px', color: '#64748b' }}>
              操作日志 ({logs.length})
            </div>
            <div style={{ height: '150px', overflowY: 'auto', padding: '8px', fontSize: '10px', fontFamily: 'monospace' }}>
              {logs.slice(-20).map((log, i) => (
                <div key={i} style={{ marginBottom: '4px', color: '#94a3b8' }}>
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BasicEditor;
