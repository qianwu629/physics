/**
 * 场景编辑器最小化测试组件
 * 用于验证物体创建的核心逻辑
 */

import React, { useState, useCallback } from 'react';

// 简化的场景对象类型
interface TestSceneObject {
  id: string;
  name: string;
  type: string;
  position: [number, number, number];
  isVisible: boolean;
}

export const SceneEditorMinimalTest: React.FC = () => {
  const [objects, setObjects] = useState<TestSceneObject[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
    console.log(`[测试] ${message}`);
  }, []);

  const createObject = useCallback((type: string, position: [number, number, number]) => {
    addLog(`开始创建物体: type=${type}, position=[${position.join(', ')}]`);

    const objectId = `obj_${Date.now().toString(36)}`;
    const newObject: TestSceneObject = {
      id: objectId,
      name: `${type}_${objectId.substr(4, 6)}`,
      type,
      position,
      isVisible: true,
    };

    setObjects(prev => {
      const updated = [...prev, newObject];
      addLog(`物体已添加到场景，当前总数: ${updated.length}`);
      return updated;
    });

    addLog(`物体创建完成，ID: ${objectId}`);
    return objectId;
  }, [addLog]);

  const handleClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    addLog(`点击位置: x=${x.toFixed(2)}, y=${y.toFixed(2)}`);

    // 模拟 3D 视口点击（简化为 2D 平面）
    const position: [number, number, number] = [
      (x - rect.width / 2) / 10,
      0,
      (y - rect.height / 2) / 10,
    ];

    const objectId = createObject('SPHERE', position);
    addLog(`已选择物体: ${objectId}`);
  }, [createObject, addLog]);

  const clearObjects = useCallback(() => {
    setObjects([]);
    addLog('已清空所有物体');
  }, [addLog]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  return (
    <div style={{
      width: '100%',
      height: '100vh',
      background: '#0f172a',
      color: '#f1f5f9',
      fontFamily: 'system-ui, sans-serif',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* 顶部工具栏 */}
      <div style={{
        padding: '16px',
        background: 'rgba(30, 41, 59, 0.8)',
        borderBottom: '1px solid rgba(99, 102, 241, 0.3)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div>
          <h1 style={{ margin: 0, color: '#6366f1', fontSize: '18px' }}>
            🔧 场景编辑器 - 最小化测试
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '12px' }}>
            验证物体创建核心逻辑
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={clearObjects}
            style={{
              padding: '8px 16px',
              background: 'rgba(239, 68, 68, 0.2)',
              color: '#ef4444',
              border: '1px solid #ef4444',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            清空物体
          </button>
          <button
            onClick={clearLogs}
            style={{
              padding: '8px 16px',
              background: 'rgba(99, 102, 241, 0.2)',
              color: '#6366f1',
              border: '1px solid #6366f1',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            清空日志
          </button>
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ display: 'flex', flex: 1 }}>
        {/* 左侧日志面板 */}
        <div style={{
          width: '400px',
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
            <h2 style={{ margin: 0, fontSize: '14px', color: '#6366f1' }}>
              📝 事件日志 ({logs.length})
            </h2>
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
                点击右侧区域创建物体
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

        {/* 右侧测试区域 */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* 物体列表 */}
          <div style={{
            padding: '12px',
            background: 'rgba(30, 41, 59, 0.5)',
            borderBottom: '1px solid rgba(99, 102, 241, 0.3)',
          }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#6366f1' }}>
              📦 已创建物体 ({objects.length})
            </h3>
            {objects.length === 0 ? (
              <div style={{ color: '#64748b', fontSize: '12px' }}>
                暂无物体
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {objects.map(obj => (
                  <div
                    key={obj.id}
                    style={{
                      padding: '6px 12px',
                      background: 'rgba(99, 102, 241, 0.2)',
                      border: '1px solid rgba(99, 102, 241, 0.5)',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ color: '#6366f1' }}>●</span> {obj.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 点击测试区域 */}
          <div
            onClick={handleClick}
            style={{
              flex: 1,
              margin: '16px',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
              border: '2px dashed rgba(99, 102, 241, 0.5)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'crosshair',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* 网格背景 */}
            <div style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `
                linear-gradient(rgba(99, 102, 241, 0.1) 1px, transparent 1px),
                linear-gradient(90deg, rgba(99, 102, 241, 0.1) 1px, transparent 1px)
              `,
              backgroundSize: '20px 20px',
              pointerEvents: 'none',
            }} />

            {/* 中心提示 */}
            <div style={{
              padding: '24px 32px',
              background: 'rgba(15, 23, 42, 0.8)',
              borderRadius: '12px',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              textAlign: 'center',
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>👆</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '8px' }}>
                点击此处创建物体
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                每次点击将在点击位置创建一个球体
              </div>
            </div>

            {/* 已创建物体的可视化 */}
            {objects.map((obj, index) => (
              <div
                key={obj.id}
                style={{
                  position: 'absolute',
                  left: `calc(50% + ${obj.position[0] * 10}px - 15px)`,
                  top: `calc(50% + ${obj.position[2] * 10}px - 15px)`,
                  width: '30px',
                  height: '30px',
                  background: 'radial-gradient(circle at 30% 30%, #818cf8, #6366f1)',
                  borderRadius: '50%',
                  border: '2px solid #a5b4fc',
                  boxShadow: '0 0 20px rgba(99, 102, 241, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '10px',
                  fontWeight: 'bold',
                  color: 'white',
                  zIndex: index + 1,
                }}
                title={obj.name}
              >
                {index + 1}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 底部状态栏 */}
      <div style={{
        padding: '8px 16px',
        background: 'rgba(15, 23, 42, 0.8)',
        borderTop: '1px solid rgba(99, 102, 241, 0.3)',
        fontSize: '12px',
        color: '#64748b',
        display: 'flex',
        gap: '24px',
      }}>
        <span>✅ 测试组件正常工作</span>
        <span>📦 物体总数: {objects.length}</span>
        <span>📝 日志条数: {logs.length}</span>
      </div>
    </div>
  );
};

export default SceneEditorMinimalTest;
