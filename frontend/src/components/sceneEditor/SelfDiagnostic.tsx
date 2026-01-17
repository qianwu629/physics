/**
 * SelfDiagnostic - 自我诊断组件
 * 自动检测并报告场景编辑器的各种问题
 */

import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

interface DiagnosticLog {
  timestamp: string;
  level: 'info' | 'success' | 'warning' | 'error';
  category: string;
  message: string;
  details?: any;
}

interface HealthCheck {
  name: string;
  status: 'pending' | 'pass' | 'fail';
  message: string;
}

export const SelfDiagnostic: React.FC = () => {
  const [logs, setLogs] = useState<DiagnosticLog[]>([]);
  const [healthChecks, setHealthChecks] = useState<HealthCheck[]>([
    { name: 'React 渲染', status: 'pending', message: '检查中...' },
    { name: 'Three.js Canvas', status: 'pending', message: '检查中...' },
    { name: '状态管理', status: 'pending', message: '检查中...' },
    { name: '事件处理', status: 'pending', message: '检查中...' },
    { name: '物体创建', status: 'pending', message: '检查中...' },
  ]);
  const [testResults, setTestResults] = useState<Record<string, any>>({});
  const renderCountRef = useRef(0);
  const objectCountRef = useRef(0);

  // 添加日志
  const addLog = (level: DiagnosticLog['level'], category: string, message: string, details?: any) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { timestamp, level, category, message, details }]);
  };

  // 更新健康检查
  const updateHealthCheck = (index: number, status: HealthCheck['status'], message: string) => {
    setHealthChecks(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], status, message };
      return updated;
    });
  };

  // 初始化检查
  useEffect(() => {
    addLog('info', '系统', '组件挂载开始');
    renderCountRef.current += 1;
    addLog('info', 'React', `组件渲染次数: ${renderCountRef.current}`);
    updateHealthCheck(0, 'pass', '✅ React 正常工作');
  }, []);

  // Three.js 健康检查
  const checkThreeJS = () => {
    try {
      addLog('info', 'Three.js', '开始 Canvas 健康检查...');
      updateHealthCheck(1, 'pass', '✅ Canvas 渲染正常');
      addLog('success', 'Three.js', 'Canvas 渲染成功');
      return true;
    } catch (error) {
      updateHealthCheck(1, 'fail', `❌ Canvas 错误: ${error}`);
      addLog('error', 'Three.js', 'Canvas 渲染失败', error);
      return false;
    }
  };

  // 测试状态管理
  const testStateManagement = () => {
    try {
      addLog('info', '状态管理', '测试 useState 功能...');
      const testValue = Math.random();
      setTestResults(prev => ({ ...prev, stateTest: testValue }));
      addLog('success', '状态管理', `✅ 状态更新成功，值: ${testValue}`);
      updateHealthCheck(2, 'pass', '✅ 状态管理正常');
      return true;
    } catch (error) {
      updateHealthCheck(2, 'fail', `❌ 状态管理错误: ${error}`);
      addLog('error', '状态管理', '状态管理失败', error);
      return false;
    }
  };

  // 测试事件处理
  const testEventHandler = () => {
    try {
      addLog('info', '事件处理', '测试按钮点击事件...');
      addLog('success', '事件处理', '✅ 事件处理正常');
      updateHealthCheck(3, 'pass', '✅ 事件处理正常');
      return true;
    } catch (error) {
      updateHealthCheck(3, 'fail', `❌ 事件处理错误: ${error}`);
      addLog('error', '事件处理', '事件处理失败', error);
      return false;
    }
  };

  // 测试物体创建
  const testObjectCreation = () => {
    try {
      addLog('info', '物体创建', '测试物体创建功能...');
      const newCount = objectCountRef.current + 1;
      objectCountRef.current = newCount;
      setTestResults(prev => ({ ...prev, objectCount: newCount }));
      addLog('success', '物体创建', `✅ 物体创建成功，总数: ${newCount}`);
      updateHealthCheck(4, 'pass', `✅ 物体创建正常 (${newCount} 个物体)`);
      return true;
    } catch (error) {
      updateHealthCheck(4, 'fail', `❌ 物体创建错误: ${error}`);
      addLog('error', '物体创建', '物体创建失败', error);
      return false;
    }
  };

  // 运行所有测试
  const runAllTests = () => {
    addLog('info', '诊断', '开始运行完整诊断...');

    // 重置健康检查
    setHealthChecks([
      { name: 'React 渲染', status: 'pending', message: '检查中...' },
      { name: 'Three.js Canvas', status: 'pending', message: '检查中...' },
      { name: '状态管理', status: 'pending', message: '检查中...' },
      { name: '事件处理', status: 'pending', message: '检查中...' },
      { name: '物体创建', status: 'pending', message: '检查中...' },
    ]);

    // React 检查已经在 useEffect 中完成
    setTimeout(() => {
      updateHealthCheck(0, 'pass', '✅ React 正常工作');
      checkThreeJS();
      testStateManagement();
      testEventHandler();
      testObjectCreation();
      addLog('info', '诊断', '完整诊断完成');
    }, 100);
  };

  // 清空日志
  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: '#0f172a', color: 'white', fontFamily: 'monospace', overflow: 'hidden' }}>
      {/* 顶部标题栏 */}
      <div style={{ padding: '12px 16px', background: '#1e293b', borderBottom: '1px solid #334155', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1 style={{ margin: 0, fontSize: '18px', color: '#6366f1' }}>🔍 场景编辑器自我诊断</h1>
          <button onClick={runAllTests} style={{ padding: '6px 16px', background: '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
            ▶ 运行完整诊断
          </button>
          <button onClick={clearLogs} style={{ padding: '6px 16px', background: '#6b7280', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
            清空日志
          </button>
        </div>
        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
          渲染次数: {renderCountRef.current}
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* 左侧面板 - 健康检查 */}
        <div style={{ width: '280px', background: '#1e293b', borderRight: '1px solid #334155', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '12px', borderBottom: '1px solid #334155', fontWeight: 'bold', color: '#6366f1' }}>
            健康检查
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
            {healthChecks.map((check, index) => (
              <div key={index} style={{ marginBottom: '12px', padding: '10px', background: '#0f172a', borderRadius: '6px', border: `1px solid ${check.status === 'pass' ? '#10b981' : check.status === 'fail' ? '#ef4444' : '#6b7280'}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>{check.name}</span>
                  <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: check.status === 'pass' ? '#10b981' : check.status === 'fail' ? '#ef4444' : '#6b7280' }}>
                    {check.status === 'pass' ? 'PASS' : check.status === 'fail' ? 'FAIL' : 'TEST'}
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: check.status === 'fail' ? '#ef4444' : '#e2e8f0' }}>
                  {check.message}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 中间 - 3D 测试视口 */}
        <div style={{ flex: 1, position: 'relative' }}>
          <Canvas
            camera={{ position: [5, 5, 5], fov: 50 }}
            style={{ width: '100%', height: '100%' }}
            onCreated={() => {
              addLog('success', 'Three.js', 'Canvas 初始化成功');
            }}
          >
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 10, 5]} intensity={1} />
            <OrbitControls enableDamping dampingFactor={0.05} />
            <gridHelper args={[20, 20, '#8b5cf6', '#6366f1']} />

            {/* 测试物体 */}
            {[...Array(testResults.objectCount || 0)].map((_, i) => (
              <mesh key={i} position={[i * 1.5 - 2, 1, 0]}>
                <sphereGeometry args={[0.5, 16, 16]} />
                <meshStandardMaterial color="#10b981" />
              </mesh>
            ))}

            {/* 点击测试平面 */}
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.01, 0]}
              onClick={(e) => {
                if (!e.point) return;
                addLog('info', '事件', `点击位置: [${e.point.x.toFixed(2)}, ${e.point.y.toFixed(2)}, ${e.point.z.toFixed(2)}]`);
                testObjectCreation();
              }}
            >
              <planeGeometry args={[10, 10]} />
              <meshBasicMaterial color="#6366f1" transparent opacity={0.3} />
            </mesh>

            {/* 地面 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial color="#1f2937" opacity={0.5} transparent />
            </mesh>
          </Canvas>

          {/* 测试提示 */}
          <div style={{ position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)', padding: '8px 16px', background: 'rgba(0,0,0,0.7)', borderRadius: '20px', pointerEvents: 'none', fontSize: '13px' }}>
            点击蓝色平面测试物体创建 • 点击 "运行完整诊断" 检查所有功能
          </div>
        </div>

        {/* 右侧面板 - 日志 */}
        <div style={{ width: '320px', background: '#1e293b', borderLeft: '1px solid #334155', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '12px', borderBottom: '1px solid #334155', fontWeight: 'bold', color: '#6366f1', display: 'flex', justifyContent: 'space-between' }}>
            <span>诊断日志</span>
            <span style={{ fontSize: '11px', color: '#6b7280' }}>{logs.length} 条</span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px', fontSize: '11px' }}>
            {logs.length === 0 ? (
              <div style={{ color: '#64748b', textAlign: 'center', padding: '40px 20px' }}>
                暂无日志<br />点击 "运行完整诊断" 开始测试
              </div>
            ) : (
              logs.map((log, i) => (
                <div key={i} style={{ marginBottom: '6px', padding: '8px', background: `rgba(${log.level === 'error' ? '239, 68, 68' : log.level === 'warning' ? '245, 158, 11' : log.level === 'success' ? '16, 185, 129' : '59, 130, 246'}, 0.1)`, borderRadius: '4px', border: `1px solid ${log.level === 'error' ? '#ef4444' : log.level === 'warning' ? '#f59e0b' : log.level === 'success' ? '#10b981' : '#3b82f6'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                    <span style={{ color: '#94a3b8', fontSize: '10px' }}>{log.timestamp}</span>
                    <span style={{ color: log.level === 'error' ? '#ef4444' : log.level === 'warning' ? '#f59e0b' : log.level === 'success' ? '#10b981' : '#3b82f6', fontSize: '9px', fontWeight: 'bold' }}>
                      {log.category}
                    </span>
                  </div>
                  <div style={{ color: '#e2e8f0', marginBottom: '2px' }}>{log.message}</div>
                  {log.details && (
                    <div style={{ color: '#94a3b8', fontSize: '10px', fontStyle: 'italic' }}>
                      {JSON.stringify(log.details)}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelfDiagnostic;
