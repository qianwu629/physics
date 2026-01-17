/**
 * useSceneEditor 纯 Hook 测试
 * 不依赖 Canvas/Three.js，直接测试 Hook 功能
 */

import React, { useState } from 'react';
import { useSceneEditor, ObjectType, EditMode } from '@/hooks/useSceneEditor';

export const TestHookOnly: React.FC = () => {
  const {
    sceneData,
    editMode,
    createObjectType,
    createObject,
    selectObject,
    deleteObject,
    setEditMode,
    setCreateObjectType,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useSceneEditor();

  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
    console.log(`[TestHookOnly] ${message}`);
  };

  const handleCreate = () => {
    try {
      addLog(`开始创建 ${createObjectType}...`);
      const id = createObject(createObjectType, [Math.random() * 4 - 2, 1, Math.random() * 4 - 2]);
      addLog(`✅ 创建成功！ID: ${id.substring(0, 15)}...`);
      addLog(`当前物体数: ${sceneData.objects.length + 1}`);
    } catch (error) {
      addLog(`❌ 创建失败: ${error}`);
    }
  };

  const handleDelete = () => {
    if (sceneData.objects.length === 0) {
      addLog('没有物体可删除');
      return;
    }
    const lastObj = sceneData.objects[sceneData.objects.length - 1];
    deleteObject(lastObj.id);
    addLog(`删除物体: ${lastObj.name}`);
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace', background: '#0f172a', color: 'white', minHeight: '100vh' }}>
      <h1 style={{ color: '#6366f1' }}>useSceneEditor Hook 纯测试</h1>

      {/* 控制面板 */}
      <div style={{ marginBottom: '20px', padding: '15px', background: '#1e293b', borderRadius: '8px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button onClick={() => setEditMode(EditMode.SELECT)} style={{ padding: '10px 20px', background: editMode === EditMode.SELECT ? '#10b981' : '#3b82f6', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}>
          选择模式
        </button>
        <button onClick={() => setEditMode(EditMode.CREATE)} style={{ padding: '10px 20px', background: editMode === EditMode.CREATE ? '#10b981' : '#3b82f6', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}>
          创建模式
        </button>

        <select value={createObjectType} onChange={(e) => setCreateObjectType(e.target.value as ObjectType)} style={{ padding: '10px', background: '#374151', border: 'none', borderRadius: '4px', color: 'white' }}>
          <option value={ObjectType.SPHERE}>球体</option>
          <option value={ObjectType.BOX}>立方体</option>
          <option value={ObjectType.CYLINDER}>圆柱体</option>
          <option value={ObjectType.CONE}>圆锥体</option>
        </select>

        <button onClick={handleCreate} style={{ padding: '10px 20px', background: '#f59e0b', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}>
          ⚡ 创建物体
        </button>

        <button onClick={handleDelete} style={{ padding: '10px 20px', background: '#ef4444', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}>
          🗑️ 删除最后一个
        </button>

        <button onClick={undo} disabled={!canUndo} style={{ padding: '10px 15px', opacity: canUndo ? 1 : 0.5, background: '#6b7280', border: 'none', borderRadius: '4px', color: 'white' }}>
          ↩️ 撤销
        </button>

        <button onClick={redo} disabled={!canRedo} style={{ padding: '10px 15px', opacity: canRedo ? 1 : 0.5, background: '#6b7280', border: 'none', borderRadius: '4px', color: 'white' }}>
          ↪️ 重做
        </button>
      </div>

      {/* 状态显示 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '20px' }}>
        <div style={{ padding: '15px', background: '#1e293b', borderRadius: '8px' }}>
          <div style={{ color: '#94a3b8', fontSize: '12px' }}>当前模式</div>
          <div style={{ fontSize: '18px', fontWeight: 'bold', color: editMode === EditMode.CREATE ? '#10b981' : '#3b82f6' }}>
            {editMode === EditMode.SELECT ? '👆 选择' : '➕ 创建'}
          </div>
        </div>
        <div style={{ padding: '15px', background: '#1e293b', borderRadius: '8px' }}>
          <div style={{ color: '#94a3b8', fontSize: '12px' }}>物体类型</div>
          <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{createObjectType}</div>
        </div>
        <div style={{ padding: '15px', background: '#1e293b', borderRadius: '8px' }}>
          <div style={{ color: '#94a3b8', fontSize: '12px' }}>物体数量</div>
          <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{sceneData.objects.length}</div>
        </div>
        <div style={{ padding: '15px', background: '#1e293b', borderRadius: '8px' }}>
          <div style={{ color: '#94a3b8', fontSize: '12px' }}>撤销/重做</div>
          <div style={{ fontSize: '16px' }}>
            <span style={{ color: canUndo ? '#10b981' : '#6b7280' }}>撤销: {canUndo ? '✓' : '✗'}</span>
            {' | '}
            <span style={{ color: canRedo ? '#10b981' : '#6b7280' }}>重做: {canRedo ? '✓' : '✗'}</span>
          </div>
        </div>
      </div>

      {/* 物体列表 */}
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ color: '#6366f1', marginBottom: '10px' }}>物体列表</h2>
        {sceneData.objects.length === 0 ? (
          <div style={{ padding: '30px', background: '#1e293b', borderRadius: '8px', textAlign: 'center', color: '#64748b' }}>
            暂无物体 - 点击 "创建物体" 按钮开始测试
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '10px' }}>
            {sceneData.objects.map((obj) => (
              <div key={obj.id} style={{ padding: '12px', background: '#1e293b', borderRadius: '8px', borderLeft: `4px solid ${obj.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 'bold' }}>{obj.name}</span>
                  <span style={{ fontSize: '12px', padding: '2px 8px', background: '#374151', borderRadius: '4px' }}>{obj.type}</span>
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                  位置: [{obj.transform.position.map(v => v.toFixed(1)).join(', ')}]
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                  颜色: <span style={{ display: 'inline-block', width: '12px', height: '12px', background: obj.color, borderRadius: '50%', marginLeft: '5px' }}></span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 日志 */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h2 style={{ color: '#6366f1', margin: 0 }}>操作日志 ({logs.length})</h2>
          <button onClick={() => setLogs([])} style={{ padding: '5px 15px', background: '#ef4444', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}>
            清空日志
          </button>
        </div>
        <div style={{ padding: '15px', background: '#1e293b', borderRadius: '8px', maxHeight: '300px', overflowY: 'auto', fontSize: '13px', lineHeight: '1.6' }}>
          {logs.length === 0 ? (
            <div style={{ color: '#64748b', textAlign: 'center', padding: '30px' }}>暂无操作日志</div>
          ) : (
            logs.map((log, i) => (
              <div key={i} style={{ marginBottom: '4px', padding: '6px', background: 'rgba(0,0,0,0.2)', borderRadius: '4px' }}>
                {log}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default TestHookOnly;
