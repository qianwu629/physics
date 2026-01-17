/**
 * FullyInlineTest - 完全内联的测试组件
 * 不依赖任何外部 Hook 或组件，所有逻辑都在一个文件中
 * 用于排除导入/依赖问题
 */

import React, { useState, useRef, useEffect } from 'react';
import { Canvas, ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

// ============================================================================
// 全局错误捕获
// ============================================================================

// 捕获未处理的 Promise 拒绝
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    console.error('[全局错误] 未处理的 Promise 拒绝:', event.reason);
    event.preventDefault();
  });
}

// ============================================================================
// 类型定义（内联，不依赖外部）
// ============================================================================

type ObjectType = 'sphere' | 'box' | 'cylinder';

interface SimpleObject {
  id: string;
  type: ObjectType;
  position: [number, number, number];
  color: string;
  createdAt: number;
}

// ============================================================================
// 主组件
// ============================================================================

export const FullyInlineTest: React.FC = () => {
  // ========== 状态管理 ==========
  const [objects, setObjects] = useState<SimpleObject[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<'view' | 'create'>('view');
  const [objectType, setObjectType] = useState<ObjectType>('sphere');
  const [logs, setLogs] = useState<string[]>([]);  // 改用 state 而不是 ref

  // ========== 日志系统 ==========
  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMsg = `[${timestamp}] ${msg}`;
    setLogs(prev => [...prev, logMsg]);
    console.log('[FullyInlineTest]', logMsg);
  };

  // ========== 监控状态变化 ==========
  useEffect(() => {
    addLog(`组件渲染 - 物体数量: ${objects.length}, 模式: ${mode}, 类型: ${objectType}`);
  }, [objects.length, mode, objectType]);

  // ========== 创建物体函数 ==========
  const createObject = (type: ObjectType, position: [number, number, number]): string => {
    addLog(`>>> 开始创建物体: ${type} at [${position.join(', ')}]`);

    const id = `${type}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    addLog(`  生成 ID: ${id}`);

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
      createdAt: Date.now(),
    };

    addLog(`  创建对象: ${JSON.stringify({ id, type, position, color: newObj.color })}`);

    setObjects(prev => {
      const updated = [...prev, newObj];
      addLog(`  状态更新完成，新数组长度: ${updated.length}`);
      return updated;
    });

    addLog(`<<< 物体创建成功: ${id}`);
    return id;
  };

  // ========== 处理 3D 场景点击 ==========
  const handlePlaneClick = (e: ThreeEvent<MouseEvent>) => {
    addLog(`场景点击触发!`);
    addLog(`  event.point 存在: ${!!e.point}`);

    if (!e.point) {
      addLog(`  ❌ 错误: event.point 为空!`);
      return;
    }

    const { x, y, z } = e.point;
    addLog(`  点击坐标: x=${x.toFixed(2)}, y=${y.toFixed(2)}, z=${z.toFixed(2)}`);
    addLog(`  当前模式: ${mode}`);

    if (mode !== 'create') {
      addLog(`  ⚠️ 不是创建模式，忽略点击`);
      return;
    }

    // 根据物体类型调整 Y 偏移
    const yOffsetMap: Record<ObjectType, number> = {
      sphere: 0.5,
      box: 0.5,
      cylinder: 0.5,
    };
    const yOffset = yOffsetMap[objectType];
    const adjustedPos: [number, number, number] = [x, y + yOffset, z];

    addLog(`  调整后位置: [${adjustedPos.join(', ')}] (yOffset: ${yOffset})`);

    try {
      const id = createObject(objectType, adjustedPos);
      addLog(`  ✅ 点击处理完成，物体 ID: ${id}`);
      // 创建后自动切换回查看模式
      setMode('view');
      addLog(`  已切换到查看模式`);
    } catch (error) {
      addLog(`  ❌ 创建物体时出错: ${error}`);
      console.error('[FullyInlineTest] 创建物体错误:', error);
    }
  };

  // ========== 直接创建（不依赖点击）==========
  const handleDirectCreate = () => {
    addLog(`=== 直接创建按钮触发 ===`);
    const x = (Math.random() - 0.5) * 6;
    const z = (Math.random() - 0.5) * 6;
    const pos: [number, number, number] = [x, 1, z];
    addLog(`随机位置: [${pos.join(', ')}]`);

    try {
      const id = createObject(objectType, pos);
      addLog(`✅ 直接创建成功: ${id}`);
    } catch (error) {
      addLog(`❌ 直接创建失败: ${error}`);
    }
  };

  // ========== 清空所有物体 ==========
  const handleClear = () => {
    addLog(`清空所有物体 (之前有 ${objects.length} 个)`);
    setObjects([]);
    setSelectedId(null);
  };

  // ========== 删除最后一个物体 ==========
  const handleDeleteLast = () => {
    if (objects.length === 0) {
      addLog(`没有物体可删除`);
      return;
    }
    const lastObj = objects[objects.length - 1];
    addLog(`删除最后一个物体: ${lastObj.id} (${lastObj.type})`);
    setObjects(prev => prev.slice(0, -1));
    if (selectedId === lastObj.id) {
      setSelectedId(null);
    }
  };

  // ========== 选择物体 ==========
  const handleSelectObject = (id: string) => {
    addLog(`选择物体: ${id}`);
    setSelectedId(id);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: '#0f172a', color: 'white', fontFamily: 'monospace', fontSize: '13px' }}>
      {/* ========== 顶部控制面板 ========== */}
      <div style={{ padding: '10px 16px', background: '#1e293b', borderBottom: '1px solid #334155', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ fontWeight: 'bold', color: '#6366f1', fontSize: '15px' }}>🧪 完全内联测试</div>

        {/* 模式切换 */}
        <button
          onClick={() => { addLog('切换模式: view → create'); setMode('create'); }}
          style={{ padding: '6px 12px', background: mode === 'create' ? '#10b981' : '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          ➕ 创建模式
        </button>
        <button
          onClick={() => { addLog('切换模式: create → view'); setMode('view'); }}
          style={{ padding: '6px 12px', background: mode === 'view' ? '#10b981' : '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          👀 查看模式
        </button>

        {/* 物体类型 */}
        <select
          value={objectType}
          onChange={(e) => { addLog(`切换物体类型: ${objectType} → ${e.target.value}`); setObjectType(e.target.value as ObjectType); }}
          style={{ padding: '6px', background: '#374151', color: 'white', border: 'none', borderRadius: '4px' }}
        >
          <option value="sphere">⚪ 球体</option>
          <option value="box">⬜ 立方体</option>
          <option value="cylinder">🔷 圆柱体</option>
        </select>

        {/* 操作按钮 */}
        <button
          onClick={handleDirectCreate}
          style={{ padding: '6px 12px', background: '#f59e0b', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          ⚡ 直接创建
        </button>

        <button
          onClick={handleDeleteLast}
          style={{ padding: '6px 12px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          🗑️ 删除最后
        </button>

        <button
          onClick={handleClear}
          style={{ padding: '6px 12px', background: '#6b7280', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          🧹 清空
        </button>

        <button
          onClick={() => { setLogs([]); addLog('日志已清空'); }}
          style={{ padding: '6px 12px', background: '#4b5563', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          📋 清空日志
        </button>

        {/* 状态显示 */}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '16px', fontSize: '12px', color: '#94a3b8' }}>
          <span>模式: <strong style={{ color: mode === 'create' ? '#10b981' : '#3b82f6' }}>{mode === 'create' ? '创建' : '查看'}</strong></span>
          <span>物体: <strong style={{ color: 'white' }}>{objects.length}</strong></span>
          <span>日志: <strong style={{ color: 'white' }}>{logs.length}</strong></span>
        </div>
      </div>

      {/* ========== 主内容区 ========== */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 左侧日志面板 */}
        <div style={{ width: '320px', background: '#1e293b', borderRight: '1px solid #334155', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155', fontWeight: 'bold', color: '#6366f1', fontSize: '12px' }}>
            操作日志 ({logs.length})
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {logs.length === 0 ? (
              <div style={{ color: '#64748b', textAlign: 'center', padding: '30px 10px', fontSize: '12px' }}>
                暂无日志<br />点击 "直接创建" 或 "创建模式" 后点击蓝色平面
              </div>
            ) : (
              logs.map((log, i) => (
                <div key={i} style={{ marginBottom: '4px', padding: '6px', background: 'rgba(0,0,0,0.3)', borderRadius: '4px', fontSize: '11px', lineHeight: '1.4', wordBreak: 'break-all' }}>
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
              <group key={obj.id} position={obj.position}>
                {obj.type === 'sphere' && (
                  <mesh>
                    <sphereGeometry args={[0.5, 16, 16]} />
                    <meshStandardMaterial color={obj.color} />
                  </mesh>
                )}
                {obj.type === 'box' && (
                  <mesh>
                    <boxGeometry args={[1, 1, 1]} />
                    <meshStandardMaterial color={obj.color} />
                  </mesh>
                )}
                {obj.type === 'cylinder' && (
                  <mesh>
                    <cylinderGeometry args={[0.5, 0.5, 1, 16]} />
                    <meshStandardMaterial color={obj.color} />
                  </mesh>
                )}
                {/* 选中高亮 */}
                {selectedId === obj.id && (
                  <mesh>
                    <boxGeometry args={[0.7, 0.7, 0.7]} />
                    <meshBasicMaterial color="#ffff00" wireframe />
                  </mesh>
                )}
                {/* 点击选择 */}
                <mesh
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectObject(obj.id);
                  }}
                >
                  <sphereGeometry args={[0.6, 8, 8]} />
                  <meshBasicMaterial transparent opacity={0} />
                </mesh>
              </group>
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
          <div style={{ position: 'absolute', top: '16px', left: '50%', transform: 'translateX(-50%)', padding: '8px 16px', background: 'rgba(0,0,0,0.7)', borderRadius: '20px', pointerEvents: 'none', fontSize: '13px' }}>
            {mode === 'create' ? '➕ 创建模式 - 点击蓝色平面创建物体' : '👀 查看模式 - 点击 "创建模式" 或 "直接创建"'}
          </div>

          {/* 物体列表（右下角） */}
          <div style={{ position: 'absolute', bottom: '16px', right: '16px', padding: '12px', background: 'rgba(15, 23, 42, 0.9)', borderRadius: '8px', maxWidth: '250px', maxHeight: '200px', overflowY: 'auto', border: '1px solid #334155' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '12px', color: '#6366f1' }}>物体列表 ({objects.length})</div>
            {objects.length === 0 ? (
              <div style={{ fontSize: '11px', color: '#64748b' }}>暂无物体</div>
            ) : (
              objects.map((obj) => (
                <div
                  key={obj.id}
                  onClick={() => handleSelectObject(obj.id)}
                  style={{ padding: '6px', marginBottom: '4px', background: selectedId === obj.id ? 'rgba(99, 102, 241, 0.3)' : 'rgba(0,0,0,0.3)', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', border: `1px solid ${obj.color}` }}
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

export default FullyInlineTest;
