/**
 * SceneEditorDiagnostic - 最小诊断版本
 * 直接测试物体创建功能，不依赖复杂组件
 */

import React, { useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useSceneEditor, EditMode, ObjectType } from '@/hooks/useSceneEditor';

export const SceneEditorDiagnostic: React.FC = () => {
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
    console.log(`[SceneEditorDiagnostic] ${message}`);
  }, []);

  // 测试 useSceneEditor Hook
  const {
    sceneData,
    editMode,
    createObjectType,
    createObject,
    selectObject,
    setEditMode,
    setCreateObjectType,
    canUndo,
    canRedo,
    undo,
    redo,
  } = useSceneEditor();

  // 处理模式切换
  const handleModeChange = (mode: EditMode) => {
    addLog(`切换模式: ${editMode} → ${mode}`);
    try {
      setEditMode(mode);
      addLog(`模式切换成功，当前: ${mode}`);
    } catch (error) {
      addLog(`❌ 模式切换失败: ${error}`);
    }
  };

  // 处理物体类型切换
  const handleTypeChange = (type: ObjectType) => {
    addLog(`切换物体类型: ${createObjectType} → ${type}`);
    try {
      setCreateObjectType(type);
      addLog(`物体类型切换成功，当前: ${type}`);
    } catch (error) {
      addLog(`❌ 物体类型切换失败: ${error}`);
    }
  };

  // 测试直接创建物体（不通过点击）
  const handleDirectCreate = () => {
    addLog('直接创建物体测试...');
    try {
      const objectId = createObject(createObjectType, [0, 1, 0]);
      addLog(`✅ 物体创建成功，ID: ${objectId}`);
      addLog(`当前物体总数: ${sceneData.objects.length + 1}`);
    } catch (error) {
      addLog(`❌ 物体创建失败: ${error}`);
    }
  };

  // 处理场景点击
  const handleSceneClick = useCallback((position: [number, number, number]) => {
    addLog(`场景点击: [${position.map(v => v.toFixed(2)).join(', ')}]`);
    try {
      const objectId = createObject(createObjectType, position);
      addLog(`✅ 物体创建成功，ID: ${objectId}`);
      selectObject(objectId);
      setEditMode(EditMode.SELECT);
    } catch (error) {
      addLog(`❌ 创建物体时出错: ${error}`);
    }
  }, [createObjectType, createObject, selectObject, setEditMode, addLog]);

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: '#0f172a', color: 'white', fontFamily: 'monospace' }}>
      {/* 顶部控制面板 */}
      <div style={{ padding: '12px', background: '#1e293b', borderBottom: '1px solid #334155', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ fontWeight: 'bold', color: '#6366f1' }}>SceneEditor 诊断</div>

        {/* 模式切换 */}
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            onClick={() => handleModeChange(EditMode.SELECT)}
            style={{ padding: '6px 12px', background: editMode === EditMode.SELECT ? '#10b981' : '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            选择
          </button>
          <button
            onClick={() => handleModeChange(EditMode.CREATE)}
            style={{ padding: '6px 12px', background: editMode === EditMode.CREATE ? '#10b981' : '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            创建
          </button>
        </div>

        {/* 物体类型 */}
        <div style={{ display: 'flex', gap: '4px' }}>
          <button onClick={() => handleTypeChange(ObjectType.SPHERE)} style={{ padding: '4px 8px', background: createObjectType === ObjectType.SPHERE ? '#6366f1' : '#374151', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>球体</button>
          <button onClick={() => handleTypeChange(ObjectType.BOX)} style={{ padding: '4px 8px', background: createObjectType === ObjectType.BOX ? '#6366f1' : '#374151', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>立方</button>
        </div>

        {/* 直接创建按钮 */}
        <button onClick={handleDirectCreate} style={{ padding: '6px 12px', background: '#f59e0b', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          直接创建
        </button>

        {/* 撤销/重做 */}
        <div style={{ display: 'flex', gap: '4px' }}>
          <button onClick={undo} disabled={!canUndo} style={{ padding: '4px 8px', opacity: canUndo ? 1 : 0.5 }}>↩️</button>
          <button onClick={redo} disabled={!canRedo} style={{ padding: '4px 8px', opacity: canRedo ? 1 : 0.5 }}>↪️</button>
        </div>

        {/* 清空 */}
        <button onClick={() => setLogs([])} style={{ padding: '4px 8px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          清空日志
        </button>

        <div style={{ marginLeft: 'auto', color: '#94a3b8' }}>
          物体: {sceneData.objects.length}
        </div>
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
                暂无日志
              </div>
            ) : (
              logs.map((log, i) => (
                <div key={i} style={{ marginBottom: '4px', padding: '4px', background: 'rgba(0,0,0,0.2)', borderRadius: '4px', wordBreak: 'break-all' }}>
                  {log}
                </div>
              ))
            )}
          </div>
        </div>

        {/* 右侧 3D 视口 */}
        <div style={{ flex: 1, position: 'relative' }}>
          <Canvas camera={{ position: [5, 5, 5], fov: 50 }} style={{ width: '100%', height: '100%' }}>
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 10, 5]} intensity={1} />
            <OrbitControls enableDamping dampingFactor={0.05} />
            <gridHelper args={[20, 20, '#8b5cf6', '#6366f1']} />

            {/* 渲染物体 */}
            {sceneData.objects.map((obj) => (
              <mesh key={obj.id} position={obj.transform.position}>
                {obj.type === ObjectType.SPHERE && <sphereGeometry args={[2, 16, 16]} />}
                {obj.type === ObjectType.BOX && <boxGeometry args={[1, 1, 1]} />}
                {obj.type === ObjectType.CYLINDER && <cylinderGeometry args={[0.5, 0.5, 1, 16]} />}
                {obj.type === ObjectType.CONE && <coneGeometry args={[0.5, 1, 16]} />}
                {obj.type === ObjectType.TORUS && <torusGeometry args={[0.5, 0.2, 16, 32]} />}
                {obj.type === ObjectType.PLANE && <planeGeometry args={[1, 1]} />}
                <meshStandardMaterial color={obj.color} />
              </mesh>
            ))}

            {/* 点击平面 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} visible={editMode === EditMode.CREATE}
              onClick={(e) => {
                if (editMode !== EditMode.CREATE || !e.point) return;
                handleSceneClick([e.point.x, e.point.y + 1, e.point.z]);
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

          {/* 模式指示器 */}
          <div style={{ position: 'absolute', top: '16px', left: '50%', transform: 'translateX(-50%)', padding: '8px 16px', background: 'rgba(0,0,0,0.7)', borderRadius: '20px', pointerEvents: 'none' }}>
            {editMode === EditMode.SELECT ? '👆 选择模式' : '➕ 创建模式 - 点击蓝色平面创建物体'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SceneEditorDiagnostic;
