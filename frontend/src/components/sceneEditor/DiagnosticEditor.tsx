/**
 * DiagnosticEditor - 诊断版场景编辑器
 *
 * 完整的错误捕获和日志记录，用于诊断创建功能问题
 */

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// ============================================================================
// 类型定义
// ============================================================================

type ObjectType = 'sphere' | 'box' | 'cylinder';

interface SceneObjectData {
  id: string;
  type: ObjectType;
  position: [number, number, number];
  color: string;
  createdAt: number;
}

interface DiagnosticLog {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  details?: any;
}

// ============================================================================
// 辅助组件
// ============================================================================

// 简单的相机控制
function SimpleCameraControls() {
  const { camera, gl } = useThree();
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e: MouseEvent) => {
    isDragging.current = true;
    previousMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging.current) return;

    const deltaMove = {
      x: e.clientX - previousMousePosition.current.x,
      y: e.clientY - previousMousePosition.current.y
    };

    const rotationSpeed = 0.005;
    const spherical = new THREE.Spherical();
    spherical.setFromVector3(camera.position);

    spherical.theta -= deltaMove.x * rotationSpeed;
    spherical.phi -= deltaMove.y * rotationSpeed;
    spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi));

    camera.position.setFromSpherical(spherical);
    camera.lookAt(0, 0, 0);

    previousMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  React.useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [camera, gl]);

  return null;
}

// 网格辅助线
function GridHelper() {
  const gridRef = useRef<THREE.LineSegments | null>(null);

  React.useEffect(() => {
    if (!gridRef.current) return;

    const size = 20;
    const divisions = 20;
    const color1 = 0x8b5cf6;
    const color2 = 0x6366f1;

    const geometry = new THREE.BufferGeometry();
    const vertices = [];

    for (let i = 0; i <= divisions; i++) {
      const position = (i / divisions) * size - size / 2;
      vertices.push(-size / 2, 0, position);
      vertices.push(size / 2, 0, position);
      vertices.push(position, 0, -size / 2);
      vertices.push(position, 0, size / 2);
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.5
    });

    const colors = [];
    for (let i = 0; i <= divisions; i++) {
      for (let j = 0; j < 4; j++) {
        if (j < 2) {
          colors.push(((color1 >> 16) & 255) / 255, ((color1 >> 8) & 255) / 255, (color1 & 255) / 255);
        } else {
          colors.push(((color2 >> 16) & 255) / 255, ((color2 >> 8) & 255) / 255, (color2 & 255) / 255);
        }
      }
    }

    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const line = new THREE.LineSegments(geometry, material);
    gridRef.current = line;
  }, []);

  return gridRef.current ? <primitive object={gridRef.current} /> : null;
}

// ============================================================================
// 主组件
// ============================================================================

export const DiagnosticEditor: React.FC = () => {
  const [objects, setObjects] = useState<SceneObjectData[]>([]);
  const [objectType, setObjectType] = useState<ObjectType>('sphere');
  const [logs, setLogs] = useState<DiagnosticLog[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState({
    renderCount: 0,
    lastRenderTime: 0,
    objectCount: 0,
    memoryUsage: 0
  });
  const renderStartTime = useRef<number>(0);

  // 添加日志
  const addLog = useCallback((level: DiagnosticLog['level'], message: string, details?: any) => {
    const id = `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    const logEntry: DiagnosticLog = { id, timestamp, level, message, details };
    setLogs(prev => [...prev, logEntry]);
    console.log(`[DiagnosticEditor ${level.toUpperCase()}]`, message, details || '');
  }, []);

  // 追踪渲染性能
  useEffect(() => {
    renderStartTime.current = performance.now();
    return () => {
      const renderTime = performance.now() - renderStartTime.current;
      setPerformanceMetrics(prev => ({
        renderCount: prev.renderCount + 1,
        lastRenderTime: renderTime,
        objectCount: objects.length,
        memoryUsage: (performance as any).memory?.usedJSHeapSize || 0
      }));
    };
  });

  // 创建物体 - 带完整错误处理
  const createObject = useCallback((x: number, z: number) => {
    try {
      addLog('info', `开始创建物体...`, { type: objectType, x, z });

      const id = `${objectType}_${Date.now()}`;
      const colorMap: Record<ObjectType, string> = {
        sphere: '#3b82f6',
        box: '#ef4444',
        cylinder: '#10b981',
      };

      const newObj: SceneObjectData = {
        id,
        type: objectType,
        position: [x, 0.5, z],
        color: colorMap[objectType],
        createdAt: Date.now(),
      };

      addLog('info', `物体数据创建成功`, { object: newObj });

      // 更新状态
      setObjects(prev => {
        const newObjects = [...prev, newObj];
        addLog('success', `✅ 物体已添加到场景`, {
          totalCount: newObjects.length,
          objectId: id
        });
        return newObjects;
      });

    } catch (error) {
      addLog('error', `创建物体失败`, {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
    }
  }, [objectType, addLog]);

  // 直接创建（随机位置）
  const handleDirectCreate = useCallback(() => {
    const startTime = performance.now();
    addLog('info', `用户点击"创建物体"按钮`);

    try {
      const x = (Math.random() - 0.5) * 8;
      const z = (Math.random() - 0.5) * 8;
      addLog('info', `随机位置生成`, { x, z });

      createObject(x, z);

      const endTime = performance.now();
      addLog('success', `创建操作完成`, {
        duration: `${(endTime - startTime).toFixed(2)}ms`
      });
    } catch (error) {
      addLog('error', `创建操作失败`, {
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }, [createObject, addLog]);

  // 清空所有物体
  const clearAll = useCallback(() => {
    addLog('warn', `清空所有物体`, { previousCount: objects.length });
    setObjects([]);
  }, [addLog, objects.length]);

  // 导出日志
  const exportLogs = useCallback(() => {
    const logData = {
      exportTime: new Date().toISOString(),
      metrics: performanceMetrics,
      logs: logs,
      objects: objects
    };

    const blob = new Blob([JSON.stringify(logData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diagnostic-logs-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    addLog('success', `日志已导出`, { filename: a.download });
  }, [logs, performanceMetrics, objects, addLog]);

  // 渲染物体 - 使用纯 JSX 方式，带错误边界
  const renderObject = useCallback((obj: SceneObjectData) => {
    try {
      const { type, position, color, id } = obj;

      return (
        <mesh
          key={id}
          position={position}
          castShadow
          receiveShadow
          onPointerOver={() => addLog('info', `鼠标悬停物体`, { objectId: id })}
          onPointerDown={() => addLog('info', `点击物体`, { objectId: id })}
        >
          {type === 'sphere' && <sphereGeometry args={[0.5, 16, 16]} />}
          {type === 'box' && <boxGeometry args={[1, 1, 1]} />}
          {type === 'cylinder' && <cylinderGeometry args={[0.5, 0.5, 1, 16]} />}
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.2}
          />
        </mesh>
      );
    } catch (error) {
      addLog('error', `渲染物体失败`, {
        objectId: obj.id,
        error: error instanceof Error ? error.message : String(error)
      });
      return null;
    }
  }, [addLog]);

  // 颜色编码的日志级别
  const getLevelColor = (level: DiagnosticLog['level']) => {
    switch (level) {
      case 'error': return '#ef4444';
      case 'warn': return '#f59e0b';
      case 'success': return '#10b981';
      default: return '#94a3b8';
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
      fontFamily: 'system-ui, sans-serif'
    }}>
      {/* 顶部控制栏 */}
      <div style={{
        padding: '12px 16px',
        background: '#1e293b',
        borderBottom: '1px solid #334155',
        display: 'flex',
        gap: '12px',
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <h1 style={{ margin: 0, fontSize: '16px', color: '#6366f1' }}>
          🔍 诊断编辑器
        </h1>

        <div style={{ width: 1, height: 24, background: '#334155' }} />

        <select
          value={objectType}
          onChange={(e) => {
            setObjectType(e.target.value as ObjectType);
            addLog('info', `切换物体类型`, { newType: e.target.value });
          }}
          style={{
            padding: '8px',
            background: '#374151',
            color: 'white',
            border: '1px solid #475569',
            borderRadius: '6px'
          }}
        >
          <option value="sphere">⚪ 球体</option>
          <option value="box">⬜ 立方体</option>
          <option value="cylinder">🔷 圆柱体</option>
        </select>

        <button
          onClick={handleDirectCreate}
          style={{
            padding: '8px 16px',
            background: '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 500
          }}
        >
          ⚡ 创建物体
        </button>

        <button
          onClick={clearAll}
          style={{
            padding: '8px 16px',
            background: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px'
          }}
        >
          🗑️ 清空
        </button>

        <button
          onClick={exportLogs}
          style={{
            padding: '8px 16px',
            background: '#6366f1',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px'
          }}
        >
          📥 导出日志
        </button>

        {/* 性能指标 */}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '16px', fontSize: '11px', color: '#94a3b8' }}>
          <span>渲染: <strong style={{ color: 'white' }}>{performanceMetrics.renderCount}</strong></span>
          <span>耗时: <strong style={{ color: 'white' }}>{performanceMetrics.lastRenderTime.toFixed(1)}ms</strong></span>
          <span>物体: <strong style={{ color: 'white' }}>{objects.length}</strong></span>
          <span>内存: <strong style={{ color: 'white' }}>{(performanceMetrics.memoryUsage / 1024 / 1024).toFixed(1)}MB</strong></span>
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 3D 视口 */}
        <div style={{ flex: 1, position: 'relative' }}>
          <Canvas
            camera={{ position: [8, 6, 8], fov: 50 }}
            style={{ width: '100%', height: '100%' }}
            gl={{ antialias: false }}
            onCreated={() => addLog('success', 'Canvas 初始化成功')}
          >
            <color attach="background" args={['#0f172a']} />
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 10, 5]} intensity={0.8} />

            <SimpleCameraControls />
            <GridHelper />

            {/* 地面 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial color="#1e293b" opacity={0.8} transparent />
            </mesh>

            {/* 渲染所有物体 */}
            {objects.map(obj => renderObject(obj))}
          </Canvas>

          <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            background: 'rgba(0,0,0,0.7)',
            padding: '8px 12px',
            borderRadius: '6px',
            fontSize: '12px'
          }}>
            💡 拖拽鼠标旋转视角
          </div>
        </div>

        {/* 右侧日志面板 */}
        <div style={{
          width: '350px',
          background: '#1e293b',
          borderLeft: '1px solid #334155',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* 日志头部 */}
          <div style={{
            padding: '8px 12px',
            borderBottom: '1px solid #334155',
            fontSize: '12px',
            color: '#64748b',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span>诊断日志 ({logs.length})</span>
            <button
              onClick={() => setLogs([])}
              style={{
                padding: '4px 8px',
                background: '#374151',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              清空日志
            </button>
          </div>

          {/* 日志内容 */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '8px',
            fontSize: '11px',
            fontFamily: 'monospace'
          }}>
            {logs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                点击"创建物体"开始诊断
              </div>
            ) : (
              logs.slice(-100).map((log) => (
                <div
                  key={log.id}
                  style={{
                    marginBottom: '6px',
                    padding: '6px 8px',
                    background: 'rgba(0,0,0,0.2)',
                    borderRadius: '4px',
                    borderLeft: `3px solid ${getLevelColor(log.level)}`
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                    <span style={{ color: '#64748b', fontSize: '9px' }}>{log.timestamp}</span>
                    <span style={{
                      color: getLevelColor(log.level),
                      fontSize: '9px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase'
                    }}>
                      [{log.level}]
                    </span>
                  </div>
                  <div style={{ color: '#e2e8f0', wordBreak: 'break-word' }}>
                    {log.message}
                  </div>
                  {log.details && (
                    <details style={{ marginTop: '4px' }}>
                      <summary style={{
                        cursor: 'pointer',
                        color: '#6366f1',
                        fontSize: '10px'
                      }}>
                        查看详情
                      </summary>
                      <pre style={{
                        marginTop: '4px',
                        padding: '4px',
                        background: 'rgba(0,0,0,0.3)',
                        borderRadius: '3px',
                        fontSize: '9px',
                        color: '#94a3b8',
                        overflow: 'auto',
                        maxHeight: '100px'
                      }}>
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    </details>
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

export default DiagnosticEditor;
