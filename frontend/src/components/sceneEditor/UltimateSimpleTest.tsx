/**
 * UltimateSimpleTest - 终极简化测试
 *
 * 最简单的物体创建测试，排除所有可能的干扰因素
 * 纯 HTML + 内联样式 + 最少依赖
 */

import React, { useState } from 'react';

// 简单的物体数据类型
interface SimpleObject {
  id: string;
  type: string;
  x: number;
  y: number;
  color: string;
}

export const UltimateSimpleTest: React.FC = () => {
  const [objects, setObjects] = useState<SimpleObject[]>([]);
  const [selectedType, setSelectedType] = useState<'sphere' | 'box' | 'cylinder'>('sphere');

  // 创建物体 - 最简单的逻辑
  const handleCreate = () => {
    const newObj: SimpleObject = {
      id: `obj_${Date.now()}`,
      type: selectedType,
      x: Math.random() * 300 + 50,  // 50-350px
      y: Math.random() * 200 + 50,  // 50-250px
      color: selectedType === 'sphere' ? '#3b82f6' :
              selectedType === 'box' ? '#ef4444' : '#10b981',
    };

    console.log('[UltimateSimpleTest] 创建物体:', newObj);

    setObjects(prev => {
      const updated = [...prev, newObj];
      console.log('[UltimateSimpleTest] 物体已添加，总数:', updated.length);
      return updated;
    });
  };

  // 清空
  const handleClear = () => {
    console.log('[UltimateSimpleTest] 清空所有物体');
    setObjects([]);
  };

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#0f172a',
      color: 'white',
      fontFamily: 'system-ui, sans-serif',
      margin: 0,
      padding: 0,
    }}>
      {/* 顶部控制栏 */}
      <div style={{
        padding: '16px',
        background: '#1e293b',
        borderBottom: '1px solid #334155',
        display: 'flex',
        gap: '12px',
        alignItems: 'center',
      }}>
        <h1 style={{ margin: 0, fontSize: '18px', color: '#6366f1' }}>
          🧪 终极简化测试
        </h1>

        <div style={{ width: 1, height: 24, background: '#334155', margin: '0 8px' }} />

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value as any)}
          style={{
            padding: '8px 12px',
            background: '#374151',
            color: 'white',
            border: '1px solid #475569',
            borderRadius: '6px',
            fontSize: '14px',
          }}
        >
          <option value="sphere">⚪ 球体</option>
          <option value="box">⬜ 立方体</option>
          <option value="cylinder">🔷 圆柱体</option>
        </select>

        <button
          onClick={handleCreate}
          style={{
            padding: '10px 20px',
            background: '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
          }}
          onMouseDown={(e) => {
            console.log('[UltimateSimpleTest] 按钮被按下');
          }}
        >
          ⚡ 创建物体
        </button>

        <button
          onClick={handleClear}
          style={{
            padding: '10px 20px',
            background: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          🗑️ 清空
        </button>

        <div style={{ marginLeft: 'auto', fontSize: '14px', color: '#94a3b8' }}>
          物体数量: <strong style={{ color: 'white', fontSize: '18px' }}>{objects.length}</strong>
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 2D 视口 - 纯 HTML 渲染 */}
        <div style={{
          flex: 1,
          position: 'relative',
          background: '#1e293b',
          overflow: 'hidden',
        }}>
          {/* 物体渲染 */}
          {objects.map(obj => (
            <div
              key={obj.id}
              style={{
                position: 'absolute',
                left: `${obj.x}px`,
                top: `${obj.y}px`,
                width: obj.type === 'sphere' ? '50px' : obj.type === 'box' ? '60px' : '40px',
                height: obj.type === 'sphere' ? '50px' : obj.type === 'box' ? '60px' : '40px',
                background: obj.color,
                borderRadius: obj.type === 'sphere' ? '50%' : obj.type === 'cylinder' ? '20px' : '4px',
                boxShadow: `0 0 20px ${obj.color}80`,
                border: '2px solid white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 'bold',
                color: 'white',
                textShadow: '0 1px 2px rgba(0,0,0,0.5)',
                cursor: 'pointer',
                transition: 'transform 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
              onClick={() => {
                console.log('[UltimateSimpleTest] 点击物体:', obj);
              }}
            >
              {obj.type === 'sphere' ? '⚪' : obj.type === 'box' ? '⬜' : '🔷'}
            </div>
          ))}

          {/* 空状态提示 */}
          {objects.length === 0 && (
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
              color: '#64748b',
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎯</div>
              <div style={{ fontSize: '16px' }}>点击"创建物体"按钮开始测试</div>
              <div style={{ fontSize: '12px', marginTop: '8px' }}>
                物体会随机出现在画布上
              </div>
            </div>
          )}

          {/* 提示信息 */}
          <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            background: 'rgba(0,0,0,0.7)',
            padding: '8px 12px',
            borderRadius: '6px',
            fontSize: '12px',
            color: '#94a3b8',
          }}>
            💡 这是 2D 测试视图，物体用纯 HTML 渲染
          </div>
        </div>

        {/* 右侧日志面板 */}
        <div style={{
          width: '300px',
          background: '#1e293b',
          borderLeft: '1px solid #334155',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {/* 日志头部 */}
          <div style={{
            padding: '12px',
            borderBottom: '1px solid #334155',
            fontSize: '14px',
            color: '#94a3b8',
            fontWeight: 500,
          }}>
            📋 操作日志 ({objects.length} 个物体)
          </div>

          {/* 物体列表 */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '12px',
          }}>
            {objects.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '20px',
                color: '#64748b',
                fontSize: '12px',
              }}>
                暂无物体
              </div>
            ) : (
              objects.map((obj, index) => (
                <div
                  key={obj.id}
                  style={{
                    padding: '10px',
                    marginBottom: '8px',
                    background: 'rgba(0,0,0,0.2)',
                    borderRadius: '6px',
                    border: `1px solid ${obj.color}`,
                    fontSize: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '16px' }}>
                      {obj.type === 'sphere' ? '⚪' : obj.type === 'box' ? '⬜' : '🔷'}
                    </span>
                    <span style={{ color: '#94a3b8', fontSize: '10px' }}>
                      #{index + 1}
                    </span>
                    <span style={{ flex: 1, color: 'white', fontWeight: 500 }}>
                      {obj.type}
                    </span>
                  </div>
                  <div style={{ marginTop: '6px', color: '#64748b', fontSize: '10px', fontFamily: 'monospace' }}>
                    ID: {obj.id.substring(4, 14)}...
                  </div>
                  <div style={{ color: '#64748b', fontSize: '10px', fontFamily: 'monospace' }}>
                    位置: ({obj.x.toFixed(0)}, {obj.y.toFixed(0)})
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 测试状态 */}
          <div style={{
            padding: '12px',
            borderTop: '1px solid #334155',
            fontSize: '11px',
            color: '#64748b',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span>测试状态:</span>
              <span style={{ color: '#10b981', fontWeight: 500 }}>
                {objects.length > 0 ? '✅ 通过' : '⏳ 待测试'}
              </span>
            </div>
            <div style={{ fontSize: '10px', color: '#475569' }}>
              如果能看到物体，说明创建功能正常
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UltimateSimpleTest;
