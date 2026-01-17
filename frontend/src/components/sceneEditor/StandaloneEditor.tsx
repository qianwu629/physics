/**
 * StandaloneEditor - 完全独立的场景编辑器
 * 不依赖任何自定义 Hook，所有逻辑都在组件内部
 * 用于诊断和测试
 */

import React, { useState, useRef, useCallback } from 'react';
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

export const StandaloneEditor: React.FC = () => {
  const [objects, setObjects] = useState<SimpleObject[]>([]);
  const [mode, setMode] = useState<'view' | 'create'>('view');
  const [objectType, setObjectType] = useState<ObjectType>('sphere');
  const [logs, setLogs] = useState<string[]>([]);

  // 日志函数
  const addLog = useCallback((msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
    console.log('[StandaloneEditor]', msg);
  }, []);

  // 创建物体
  const createObject = useCallback((type: ObjectType, position: [number, number, number]) => {
    const id = `${type}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const colorMap: Record<ObjectType, string> = {
      sphere: '#3b82f6',
      box: '#ef4444',
      cylinder: '#10b981',
    };

    const newObj: SimpleObject = {
      id,
      type,
      position,
      color: colorMap[type],
    };

    setObjects(prev => {
      addLog(`创建 ${type}: ${id} at [${position.join(', ')}]`);
      return [...prev, newObj];
    });

    return id;
  }, [addLog]);

  // 处理 3D 场景点击
  const handlePlaneClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    addLog(`点击触发! point: ${!!e.point}`);

    if (mode !== 'create') {
      addLog('⚠️ 不是创建模式，忽略点击');
      return;
    }

    if (!e.point) {
      addLog('❌ event.point 为空!');
      return;
    }

    const { x, y, z } = e.point;
    const yOffset = 0.5;
    const position: [number, number, number] = [x, y + yOffset, z];

    addLog(`点击位置: [${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}]`);

    try {
      const id = createObject(objectType, position);
      addLog(`✅ 物体创建成功: ${id}`);
      setMode('view');
    } catch (error) {
      addLog(`❌ 创建失败: ${error}`);
      console.error('[StandaloneEditor] 创建物体错误:', error);
    }
  }, [mode, objectType, createObject, addLog]);

  // 直接创建（不依赖点击）
  const handleDirectCreate = useCallback(() => {
    const x = (Math.random() - 0.5) * 6;
    const z = (Math.random() - 0.5) * 6;
    const position: [number, number, number] = [x, 0.5, z];
    addLog(`直接创建，位置: [${position.join(', ')}]`);

    try {
      const id = createObject(objectType, position);
      addLog(`✅ 直接创建成功: ${id}`);
    } catch (error) {
      addLog(`❌ 直接创建失败: ${error}`);
    }
  }, [objectType, createObject, addLog]);

  // 清空所有物体
  const handleClear = useCallback(() => {
    addLog(`清空所有物体 (之前有 ${objects.length} 个)`);
    setObjects([]);
  }, [objects.length, addLog]);

  // 删除最后一个物体
  const handleDeleteLast = useCallback(() => {
    if (objects.length === 0) {
      addLog('没有物体可删除');
      return;
    }
    const lastObj = objects[objects.length - 1];
    addLog(`删除最后一个物体: ${lastObj.id}`);
    setObjects(prev => prev.slice(0, -1));
  }, [objects.length, objects, addLog]);

  // 渲染几何体
  const renderGeometry = (obj: SimpleObject) => {
    switch (obj.type) {
      case 'sphere':
        return <sphereGeometry args={[0.5, 32, 32]} />;
      case 'box':
        return <boxGeometry args={[1, 1, 1]} />;
      case 'cylinder':
        return <cylinderGeometry args={[0.5, 0.5, 1, 32]} />;
      default:
        return null;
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
      fontFamily: 'monospace',
      fontSize: '13px'
    }}>
      {/* 顶部控制面板 */}
      <div style={{
        padding: '10px 16px',
        background: '#1e293b',
        borderBottom: '1px solid #334155',
        display: 'flex',
        gap: '10px',
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <div style={{ fontWeight: 'bold', color: '#6366f1', fontSize: '15px' }}>
          🔧 独立编辑器
        </div>

        {/* 模式切换 */}
        <button
          onClick={() => { addLog('切换到创建模式'); setMode('create'); }}
          style={{
            padding: '6px 12px',
            background: mode === 'create' ? '#10b981' : '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          ➕ 创建模式
        </button>
        <button
          onClick={() => { addLog('切换到查看模式'); setMode('view'); }}
          style={{
            padding: '6px 12px',
            background: mode === 'view' ? '#10b981' : '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          👀 查看模式
        </button>

        {/* 物体类型 */}
        <select
          value={objectType}
          onChange={(e) => { addLog(`切换物体类型: ${e.target.value}`); setObjectType(e.target.value as ObjectType); }}
          style={{
            padding: '6px',
            background: '#374151',
            color: 'white',
            border: 'none',
            borderRadius: '4px'
          }}
        >
          <option value="sphere">⚪ 球体</option>
          <option value="box">⬜ 立方体</option>
          <option value="cylinder">🔷 圆柱体</option>
        </select>

        {/* 操作按钮 */}
        <button
          onClick={handleDirectCreate}
          style={{
            padding: '6px 12px',
            background: '#f59e0b',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          ⚡ 直接创建
        </button>

        <button
          onClick={handleDeleteLast}
          style={{
            padding: '6px 12px',
            background: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          🗑️ 删除最后
        </button>

        <button
          onClick={handleClear}
          style={{
            padding: '6px 12px',
            background: '#6b7280',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          🧹 清空
        </button>

        <button
          onClick={() => { setLogs([]); addLog('日志已清空'); }}
          style={{
            padding: '6px 12px',
            background: '#4b5563',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          📋 清空日志
        </button>

        {/* 状态显示 */}
        <div style={{
          marginLeft: 'auto',
          display: 'flex',
          gap: '16px',
          fontSize: '12px',
          color: '#94a3b8'
        }}>
          <span>模式: <strong style={{ color: mode === 'create' ? '#10b981' : '#3b82f6' }}>
            {mode === 'create' ? '创建' : '查看'}
          </strong></span>
          <span>物体: <strong style={{ color: 'white' }}>{objects.length}</strong></span>
          <span>日志: <strong style={{ color: 'white' }}>{logs.length}</strong></span>
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 左侧日志面板 */}
        <div style={{
          width: '320px',
          background: '#1e293b',
          borderRight: '1px solid #334155',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            padding: '8px 12px',
            borderBottom: '1px solid #334155',
            fontWeight: 'bold',
            color: '#6366f1',
            fontSize: '12px'
          }}>
            操作日志 ({logs.length})
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {logs.length === 0 ? (
              <div style={{
                color: '#64748b',
                textAlign: 'center',
                padding: '30px 10px',
                fontSize: '12px'
              }}>
                暂无日志<br />点击 "直接创建" 或 "创建模式" 后点击蓝色平面
              </div>
            ) : (
              logs.map((log, i) => (
                <div key={i} style={{
                  marginBottom: '4px',
                  padding: '6px',
                  background: 'rgba(0,0,0,0.3)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  lineHeight: '1.4',
                  wordBreak: 'break-all'
                }}>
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
            gl={{ antialias: false }}
            onCreated={() => addLog('✅ Canvas 初始化成功')}
          >
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 10, 5]} intensity={1} />
            <OrbitControls enableDamping dampingFactor={0.05} />
            <gridHelper args={[20, 20, '#8b5cf6', '#6366f1']} />

            {/* 渲染所有物体 */}
            {objects.map((obj) => (
              <mesh key={obj.id} position={obj.position}>
                {renderGeometry(obj)}
                <meshStandardMaterial color={obj.color} />
              </mesh>
            ))}

            {/* 点击平面（仅在创建模式可见） */}
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.01, 0]}
              visible={mode === 'create'}
              onClick={handlePlaneClick}
            >
              <planeGeometry args={[20, 20]} />
              <meshBasicMaterial color="#6366f1" transparent opacity={0.3} />
            </mesh>

            {/* 地面 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial color="#1f2937" opacity={0.5} transparent />
            </mesh>
          </Canvas>

          {/* 模式提示 */}
          <div style={{
            position: 'absolute',
            top: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 16px',
            background: 'rgba(0,0,0,0.7)',
            borderRadius: '20px',
            pointerEvents: 'none',
            fontSize: '13px'
          }}>
            {mode === 'create'
              ? '➕ 创建模式 - 点击蓝色平面创建物体'
              : '👀 查看模式 - 点击 "创建模式" 或 "直接创建"'
            }
          </div>

          {/* 物体列表（右下角） */}
          <div style={{
            position: 'absolute',
            bottom: '16px',
            right: '16px',
            padding: '12px',
            background: 'rgba(15, 23, 42, 0.9)',
            borderRadius: '8px',
            maxWidth: '250px',
            maxHeight: '200px',
            overflowY: 'auto',
            border: '1px solid #334155'
          }}>
            <div style={{
              fontWeight: 'bold',
              marginBottom: '8px',
              fontSize: '12px',
              color: '#6366f1'
            }}>
              物体列表 ({objects.length})
            </div>
            {objects.length === 0 ? (
              <div style={{ fontSize: '11px', color: '#64748b' }}>暂无物体</div>
            ) : (
              objects.map((obj) => (
                <div
                  key={obj.id}
                  style={{
                    padding: '6px',
                    marginBottom: '4px',
                    background: 'rgba(0,0,0,0.3)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    border: `1px solid ${obj.color}`
                  }}
                >
                  {obj.type} - {obj.id.substring(0, 12)}...
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StandaloneEditor;
