/**
 * TestCreateOnly - 专注于测试物体创建功能的最小化组件
 * 步骤化验证每个环节是否正常工作
 */

import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

// ============================================================================
// 简单的 Hook 内联实现（不依赖外部 Hook）
// ============================================================================

interface SimpleObject {
  id: string;
  type: 'sphere' | 'box';
  position: [number, number, number];
  color: string;
}

export const TestCreateOnly: React.FC = () => {
  const [objects, setObjects] = useState<SimpleObject[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  // 添加日志
  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] ${message}`;
    console.log('[TestCreateOnly]', logMessage);
    setLogs(prev => [...prev, logMessage]);
  };

  // 监控 objects 变化
  useEffect(() => {
    addLog(`物体数量变化: ${objects.length}`);
  }, [objects.length]);

  // 创建物体
  const createObject = (type: 'sphere' | 'box', position: [number, number, number]) => {
    addLog(`开始创建 ${type}，位置: [${position.map(v => v.toFixed(2)).join(', ')}]`);

    const newObject: SimpleObject = {
      id: `${type}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      type,
      position,
      color: type === 'sphere' ? '#3b82f6' : '#ef4444',
    };

    addLog(`物体 ID 生成: ${newObject.id}`);

    setObjects(prev => {
      const updated = [...prev, newObject];
      addLog(`物体已添加到数组，当前总数: ${updated.length}`);
      return updated;
    });

    addLog(`✅ 物体创建成功！`);
    return newObject.id;
  };

  // 处理 3D 场景点击
  const handleSceneClick = (event: any) => {
    addLog('场景点击事件触发');
    if (!event.point) {
      addLog('❌ event.point 为空！');
      return;
    }

    const { x, y, z } = event.point;
    addLog(`点击位置: x=${x.toFixed(2)}, y=${y.toFixed(2)}, z=${z.toFixed(2)}`);

    // 在点击位置创建球体，稍微向上偏移
    createObject('sphere', [x, y + 2, z]);
  };

  // 直接创建（用于测试）
  const handleDirectCreate = () => {
    const x = (Math.random() - 0.5) * 4;
    const z = (Math.random() - 0.5) * 4;
    createObject('box', [x, 1, z]);
  };

  // 清空
  const handleClear = () => {
    addLog('清空所有物体');
    setObjects([]);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: '#0f172a', color: 'white', fontFamily: 'monospace' }}>
      {/* 顶部控制面板 */}
      <div style={{ padding: '12px', background: '#1e293b', borderBottom: '1px solid #334155', display: 'flex', gap: '12px', alignItems: 'center' }}>
        <div style={{ fontWeight: 'bold', color: '#6366f1' }}>物体创建测试</div>

        <button onClick={handleDirectCreate} style={{ padding: '6px 12px', background: '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          直接创建立方体
        </button>

        <button onClick={handleClear} style={{ padding: '6px 12px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          清空
        </button>

        <div style={{ marginLeft: 'auto', color: '#94a3b8' }}>
          物体: {objects.length}
        </div>

        <button onClick={() => setLogs([])} style={{ padding: '4px 8px', background: '#6b7280', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          清空日志
        </button>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 左侧日志 */}
        <div style={{ width: '300px', background: '#1e293b', borderRight: '1px solid #334155', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '8px', borderBottom: '1px solid #334155', fontWeight: 'bold', color: '#6366f1' }}>
            日志 ({logs.length})
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px', fontSize: '12px' }}>
            {logs.length === 0 ? (
              <div style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>
                暂无日志 - 点击 "直接创建立方体" 或点击 3D 场景开始测试
              </div>
            ) : (
              logs.map((log, i) => (
                <div key={i} style={{ marginBottom: '4px', padding: '4px', background: 'rgba(0,0,0,0.2)', borderRadius: '4px', wordBreak: 'break-all', fontSize: '11px' }}>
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
          >
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 10, 5]} intensity={1} />
            <OrbitControls enableDamping dampingFactor={0.05} />
            <gridHelper args={[20, 20, '#8b5cf6', '#6366f1']} />

            {/* 渲染物体 */}
            {objects.map((obj) => (
              <group key={obj.id} position={obj.position}>
                {obj.type === 'sphere' ? (
                  <mesh>
                    <sphereGeometry args={[2, 16, 16]} />
                    <meshStandardMaterial color={obj.color} />
                  </mesh>
                ) : (
                  <mesh>
                    <boxGeometry args={[1, 1, 1]} />
                    <meshStandardMaterial color={obj.color} />
                  </mesh>
                )}
              </group>
            ))}

            {/* 点击平面 */}
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.01, 0]}
              onClick={(e) => {
                e.stopPropagation();
                handleSceneClick(e);
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
            >
              <planeGeometry args={[20, 20]} />
              <meshBasicMaterial color="#6366f1" transparent opacity={0.2} />
            </mesh>

            {/* 地面 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial color="#1f2937" opacity={0.5} transparent />
            </mesh>
          </Canvas>

          {/* 提示 */}
          <div style={{ position: 'absolute', top: '16px', left: '50%', transform: 'translateX(-50%)', padding: '8px 16px', background: 'rgba(0,0,0,0.7)', borderRadius: '20px', pointerEvents: 'none', color: 'white' }}>
            点击蓝色平面创建球体，或点击 "直接创建立方体" 按钮
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestCreateOnly;
