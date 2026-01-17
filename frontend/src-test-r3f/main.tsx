import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// 旋转立方体组件
function RotatingCube() {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += delta;
      meshRef.current.rotation.y += delta * 0.5;
    }
  });

  return (
    <mesh ref={meshRef}>
      <boxGeometry args={[2, 2, 2]} />
      <meshStandardMaterial color="red" />
    </mesh>
  );
}

// 场景组件 - 简化版本，直接返回数组
function Scene() {
  return [
    <ambientLight key="light" intensity={1} />,
    <mesh key="sphere" position={[0, 0, 0]}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshBasicMaterial color="red" />
    </mesh>
  ];
}

// 主应用
function App() {
  const [fiberInfo, setFiberInfo] = useState<any>(null);

  const checkFiber = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) {
      setFiberInfo({ error: 'Canvas not found' });
      return;
    }

    const result: any = {
      canvasFound: true,
      canvasSize: { width: canvas.width, height: canvas.height },
    };

    // 查找Fiber属性
    for (const key of Object.keys(canvas)) {
      if (key.includes('react') || key.includes('React')) {
        result.fiberKey = key;
        const fiber = (canvas as any)[key];
        result.hasFiber = !!fiber;

        if (fiber) {
          result.hasChild = !!fiber.child;
          if (fiber.child) {
            result.childType = fiber.child.type?.displayName || fiber.child.type?.name || 'unknown';
          }
        }
        break;
      }
    }

    setFiberInfo(result);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      {/* 信息面板 */}
      <div style={{
        position: 'absolute',
        top: 10,
        left: 10,
        background: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '15px',
        borderRadius: '5px',
        zIndex: 1000,
        fontFamily: 'monospace',
        fontSize: '12px',
        maxWidth: '400px'
      }}>
        <h2>React Three Fiber 测试</h2>
        <p>如果看到红色球体，说明R3F工作正常</p>
        <p>React: {React.version}</p>
        <p>Three.js: {THREE.REVISION}</p>
        <button onClick={checkFiber} style={{ marginTop: '10px', padding: '5px 10px' }}>
          检查Fiber节点
        </button>
        {fiberInfo && (
          <pre style={{ marginTop: '10px', fontSize: '10px', overflow: 'auto' }}>
            {JSON.stringify(fiberInfo, null, 2)}
          </pre>
        )}
      </div>

      {/* Canvas - 最简单的测试：直接内联渲染 */}
      <Canvas camera={{ position: [5, 5, 5], fov: 50 }}>
        <ambientLight intensity={1} />
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color="red" />
        </mesh>
      </Canvas>
    </div>
  );
}

// 渲染应用 - 使用 React 19 createRoot API
const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);

  // 自动检查一次
  setTimeout(() => {
    console.log('自动检查Fiber节点...');
    const canvas = document.querySelector('canvas');
    if (canvas) {
      for (const key of Object.keys(canvas)) {
        if (key.includes('react')) {
          const fiber = (canvas as any)[key];
          console.log('Fiber key:', key);
          console.log('Has fiber:', !!fiber);
          console.log('Has child:', fiber ? !!fiber.child : false);
          console.log('Child type:', fiber && fiber.child ? fiber.child.type?.name : 'N/A');
          break;
        }
      }
    }
  }, 2000);
}
