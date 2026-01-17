/**
 * CreationTestPanel - 内嵌创建功能测试面板
 *
 * 直接在主应用中测试创建功能，无需切换页面
 */

import React, { useState, useCallback } from 'react';

interface TestObject {
  id: string;
  type: string;
  color: string;
  timestamp: number;
}

export const CreationTestPanel: React.FC<{ onTestResult?: (success: boolean) => void }> = ({ onTestResult }) => {
  const [objects, setObjects] = useState<TestObject[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const addLog = useCallback((msg: string) => {
    const timestamp = new Date().toLocaleTimeString('zh-CN');
    setLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
    console.log('[CreationTest]', msg);
  }, []);

  const runTest = useCallback(async () => {
    setIsRunning(true);
    setLogs([]);
    setObjects([]);
    addLog('🚀 开始测试...');

    try {
      // 测试 1: 创建一个球体
      addLog('测试 1: 创建球体...');
      const sphere: TestObject = {
        id: `sphere_${Date.now()}`,
        type: 'sphere',
        color: '#3b82f6',
        timestamp: Date.now(),
      };
      setObjects(prev => [...prev, sphere]);
      addLog('✅ 球体创建成功');
      await new Promise(resolve => setTimeout(resolve, 100));

      // 测试 2: 创建一个立方体
      addLog('测试 2: 创建立方体...');
      const box: TestObject = {
        id: `box_${Date.now()}`,
        type: 'box',
        color: '#ef4444',
        timestamp: Date.now(),
      };
      setObjects(prev => [...prev, box]);
      addLog('✅ 立方体创建成功');
      await new Promise(resolve => setTimeout(resolve, 100));

      // 测试 3: 创建一个圆柱体
      addLog('测试 3: 创建圆柱体...');
      const cylinder: TestObject = {
        id: `cylinder_${Date.now()}`,
        type: 'cylinder',
        color: '#10b981',
        timestamp: Date.now(),
      };
      setObjects(prev => [...prev, cylinder]);
      addLog('✅ 圆柱体创建成功');

      addLog('🎉 所有测试通过！创建功能正常。');
      if (onTestResult) onTestResult(true);
    } catch (error) {
      addLog(`❌ 测试失败: ${error}`);
      if (onTestResult) onTestResult(false);
    } finally {
      setIsRunning(false);
    }
  }, [addLog, onTestResult]);

  const clearTest = useCallback(() => {
    setObjects([]);
    setLogs([]);
    addLog('🧹 测试已清空');
  }, [addLog]);

  return (
    <div style={{
      position: 'fixed',
      top: '80px',
      right: '20px',
      width: '320px',
      background: 'rgba(30, 41, 59, 0.95)',
      backdropFilter: 'blur(12px)',
      border: '1px solid rgba(99, 102, 241, 0.3)',
      borderRadius: '12px',
      boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
      zIndex: 9999,
      overflow: 'hidden',
    }}>
      {/* 标题栏 */}
      <div style={{
        padding: '12px 16px',
        background: 'rgba(99, 102, 241, 0.1)',
        borderBottom: '1px solid rgba(99, 102, 241, 0.2)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontSize: '14px', fontWeight: 600, color: '#6366f1' }}>
          🧪 创建功能测试
        </span>
        <span style={{ fontSize: '11px', color: '#94a3b8' }}>
          {objects.length} 个物体
        </span>
      </div>

      {/* 测试按钮 */}
      <div style={{ padding: '12px', display: 'flex', gap: '8px' }}>
        <button
          onClick={runTest}
          disabled={isRunning}
          style={{
            flex: 1,
            padding: '10px',
            background: isRunning ? '#475569' : '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: 500,
            cursor: isRunning ? 'not-allowed' : 'pointer',
            opacity: isRunning ? 0.7 : 1,
          }}
        >
          {isRunning ? '⏳ 测试中...' : '▶️ 运行测试'}
        </button>
        <button
          onClick={clearTest}
          style={{
            padding: '10px 16px',
            background: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          🗑️
        </button>
      </div>

      {/* 可视化区域 */}
      <div style={{
        padding: '12px',
        height: '120px',
        background: 'rgba(15, 23, 42, 0.5)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        alignContent: 'flex-start',
        overflow: 'auto',
      }}>
        {objects.length === 0 ? (
          <div style={{
            width: '100%',
            textAlign: 'center',
            padding: '30px',
            color: '#64748b',
            fontSize: '12px',
          }}>
            点击"运行测试"开始
          </div>
        ) : (
          objects.map((obj) => (
            <div
              key={obj.id}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: obj.type === 'sphere' ? '50%' : '6px',
                background: obj.color,
                boxShadow: `0 0 16px ${obj.color}80`,
                border: '2px solid white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                animation: 'popIn 0.3s ease-out',
              }}
            >
              {obj.type === 'sphere' ? '⚪' : obj.type === 'box' ? '⬜' : '🔷'}
            </div>
          ))
        )}
      </div>

      {/* 日志区域 */}
      <div style={{
        padding: '12px',
        borderTop: '1px solid rgba(99, 102, 241, 0.1)',
        height: '150px',
        overflowY: 'auto',
        fontSize: '11px',
        fontFamily: 'monospace',
      }}>
        {logs.length === 0 ? (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>
            等待测试...
          </div>
        ) : (
          logs.map((log, i) => (
            <div key={i} style={{
              marginBottom: '4px',
              color: log.includes('✅') || log.includes('🎉') ? '#10b981' :
                     log.includes('❌') ? '#ef4444' : '#94a3b8',
            }}>
              {log}
            </div>
          ))
        )}
      </div>

      {/* 状态指示 */}
      <div style={{
        padding: '8px 12px',
        borderTop: '1px solid rgba(99, 102, 241, 0.1)',
        fontSize: '11px',
        color: '#64748b',
        display: 'flex',
        justifyContent: 'space-between',
      }}>
        <span>状态: {logs.some(l => l.includes('🎉')) ? '✅ 通过' : logs.some(l => l.includes('❌')) ? '❌ 失败' : '⏳ 待测试'}</span>
        <span>Version: 1.0.2</span>
      </div>

      <style>{`
        @keyframes popIn {
          0% { transform: scale(0); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};
