/**
 * 场景编辑器调试测试组件
 * 带有详细的错误捕获和报告
 */

import React, { useState, useCallback, useEffect } from 'react';

interface TestLog {
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warn';
  data?: any;
}

export const SceneEditorDebugTest: React.FC = () => {
  const [logs, setLogs] = useState<TestLog[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [testResults, setTestResults] = useState<Record<string, boolean>>({});

  const addLog = useCallback((message: string, type: TestLog['type'] = 'info', data?: any) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { timestamp, message, type, data }]);
    console.log(`[调试测试] ${message}`, data || '');
  }, []);

  // 测试 1: 检查 React 是否正常工作
  useEffect(() => {
    try {
      addLog('React 版本: ' + React.version, 'info');
      setTestResults(prev => ({ ...prev, react: true }));
    } catch (e) {
      addLog('React 测试失败: ' + (e as Error).message, 'error');
      setTestResults(prev => ({ ...prev, react: false }));
    }
  }, [addLog]);

  // 测试 2: 检查 useSceneEditor Hook
  const testUseSceneEditor = useCallback(async () => {
    try {
      addLog('开始测试 useSceneEditor Hook...', 'info');

      // 动态导入 useSceneEditor
      const useSceneEditorModule = await import('@/hooks/useSceneEditor');
      const { useSceneEditor } = useSceneEditorModule;

      addLog('✓ useSceneEditor Hook 导入成功', 'success');
      setTestResults(prev => ({ ...prev, useSceneEditor: true }));

      // 测试创建默认场景
      addLog('测试创建默认场景...', 'info');

      // 创建一个测试组件来使用 Hook
      const TestComponent = () => {
        try {
          const result = useSceneEditor();
          addLog('✓ useSceneEditor Hook 调用成功', 'success', {
            sceneData: {
              id: result.sceneData.id,
              name: result.sceneData.name,
              objectCount: result.sceneData.objects.length,
            },
          });

          // 测试创建物体
          addLog('测试创建物体...', 'info');
          const objectId = result.createObject('sphere' as any, [0, 1, 0]);
          addLog(`✓ 物体创建成功，ID: ${objectId}`, 'success');

          // 测试物体是否被添加
          const objectCount = result.sceneData.objects.length;
          addLog(`✓ 物体数量: ${objectCount}`, 'success');

          setTestResults(prev => ({ ...prev, createObject: true }));

          return null;
        } catch (e) {
          const err = e as Error;
          addLog('✗ Hook 调用失败: ' + err.message, 'error', err.stack);
          setTestResults(prev => ({ ...prev, createObject: false }));
          return null;
        }
      };

      // 挂载测试组件
      const { createRoot } = await import('react-dom/client');
      const container = document.createElement('div');
      document.body.appendChild(container);
      const root = createRoot(container);
      root.render(<TestComponent />);

      // 等待一下然后清理
      setTimeout(() => {
        root.unmount();
        document.body.removeChild(container);
      }, 100);

    } catch (e) {
      const err = e as Error;
      addLog('✗ useSceneEditor Hook 测试失败: ' + err.message, 'error', err.stack);
      setTestResults(prev => ({ ...prev, useSceneEditor: false }));
    }
  }, [addLog]);

  // 测试 3: 检查 Three.js 是否可用
  const testThreeJS = useCallback(async () => {
    try {
      addLog('测试 Three.js 导入...', 'info');
      const threeModule = await import('three');
      addLog('✓ Three.js 导入成功，版本: ' + threeModule.VERSION, 'success');
      setTestResults(prev => ({ ...prev, three: true }));
    } catch (e) {
      const err = e as Error;
      addLog('✗ Three.js 导入失败: ' + err.message, 'error');
      setTestResults(prev => ({ ...prev, three: false }));
    }
  }, [addLog]);

  // 测试 4: 检查 React Three Fiber
  const testR3F = useCallback(async () => {
    try {
      addLog('测试 React Three Fiber 导入...', 'info');
      const r3fModule = await import('@react-three/fiber');
      addLog('✓ React Three Fiber 导入成功', 'success');
      setTestResults(prev => ({ ...prev, r3f: true }));
    } catch (e) {
      const err = e as Error;
      addLog('✗ React Three Fiber 导入失败: ' + err.message, 'error');
      setTestResults(prev => ({ ...prev, r3f: false }));
    }
  }, [addLog]);

  // 清除日志
  const clearLogs = useCallback(() => {
    setLogs([]);
    setTestResults({});
  }, []);

  // 全局错误捕获
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      addLog(
        '全局错误: ' + event.message,
        'error',
        { filename: event.filename, lineno: event.lineno, colno: event.colno }
      );
      setError(new Error(event.message));
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      addLog(
        '未处理的 Promise 拒绝: ' + String(event.reason),
        'error',
        event.reason
      );
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [addLog]);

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
            🔧 场景编辑器 - 调试测试
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '12px' }}>
            诊断创建功能问题
          </p>
        </div>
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

      {/* 测试按钮区 */}
      <div style={{
        padding: '16px',
        background: 'rgba(30, 41, 59, 0.5)',
        borderBottom: '1px solid rgba(99, 102, 241, 0.3)',
        display: 'flex',
        gap: '12px',
        flexWrap: 'wrap',
      }}>
        <button
          onClick={testUseSceneEditor}
          style={{
            padding: '10px 20px',
            background: testResults.useSceneEditor ? 'rgba(16, 185, 129, 0.2)' : 'rgba(99, 102, 241, 0.2)',
            color: testResults.useSceneEditor ? '#10b981' : '#6366f1',
            border: `1px solid ${testResults.useSceneEditor ? '#10b981' : '#6366f1'}`,
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 'bold',
          }}
        >
          {testResults.useSceneEditor ? '✓' : '▶'} 测试 useSceneEditor
        </button>
        <button
          onClick={testThreeJS}
          style={{
            padding: '10px 20px',
            background: testResults.three ? 'rgba(16, 185, 129, 0.2)' : 'rgba(99, 102, 241, 0.2)',
            color: testResults.three ? '#10b981' : '#6366f1',
            border: `1px solid ${testResults.three ? '#10b981' : '#6366f1'}`,
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 'bold',
          }}
        >
          {testResults.three ? '✓' : '▶'} 测试 Three.js
        </button>
        <button
          onClick={testR3F}
          style={{
            padding: '10px 20px',
            background: testResults.r3f ? 'rgba(16, 185, 129, 0.2)' : 'rgba(99, 102, 241, 0.2)',
            color: testResults.r3f ? '#10b981' : '#6366f1',
            border: `1px solid ${testResults.r3f ? '#10b981' : '#6366f1'}`,
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 'bold',
          }}
        >
          {testResults.r3f ? '✓' : '▶'} 测试 R3F
        </button>
      </div>

      {/* 日志显示区 */}
      <div style={{
        flex: 1,
        padding: '16px',
        overflowY: 'auto',
        fontFamily: 'monospace',
        fontSize: '13px',
      }}>
        {logs.length === 0 ? (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>
            暂无日志<br />
            点击上方按钮开始测试
          </div>
        ) : (
          logs.map((log, index) => (
            <div
              key={index}
              style={{
                padding: '8px 12px',
                marginBottom: '4px',
                background: 'rgba(0, 0, 0, 0.2)',
                borderRadius: '4px',
                borderLeft: `3px solid ${
                  log.type === 'success' ? '#10b981' :
                  log.type === 'error' ? '#ef4444' :
                  log.type === 'warn' ? '#f59e0b' :
                  '#6366f1'
                }`,
                wordBreak: 'break-all',
              }}
            >
              <span style={{ color: '#64748b', marginRight: '8px' }}>
                [{log.timestamp}]
              </span>
              <span style={{
                color: log.type === 'success' ? '#10b981' :
                       log.type === 'error' ? '#ef4444' :
                       log.type === 'warn' ? '#f59e0b' :
                       '#f1f5f9',
              }}>
                {log.message}
              </span>
              {log.data && (
                <pre style={{
                  marginTop: '8px',
                  padding: '8px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  color: '#94a3b8',
                  overflow: 'auto',
                }}>
                  {typeof log.data === 'object'
                    ? JSON.stringify(log.data, null, 2)
                    : String(log.data)}
                </pre>
              )}
            </div>
          ))
        )}
      </div>

      {/* 错误显示区 */}
      {error && (
        <div style={{
          padding: '16px',
          background: 'rgba(239, 68, 68, 0.2)',
          borderTop: '1px solid #ef4444',
        }}>
          <h3 style={{ margin: '0 0 8px 0', color: '#ef4444', fontSize: '14px' }}>
            ❌ 捕获到错误
          </h3>
          <pre style={{
            margin: 0,
            padding: '12px',
            background: 'rgba(0, 0, 0, 0.3)',
            borderRadius: '4px',
            fontSize: '12px',
            color: '#fca5a5',
            overflow: 'auto',
          }}>
            {error.stack || error.message}
          </pre>
        </div>
      )}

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
        <span>📝 日志条数: {logs.length}</span>
        <span>✅ 测试通过: {Object.values(testResults).filter(v => v).length}</span>
        <span>❌ 测试失败: {Object.values(testResults).filter(v => !v).length}</span>
      </div>
    </div>
  );
};

export default SceneEditorDebugTest;
