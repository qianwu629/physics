/**
 * Three.js 最简单测试
 * 验证 Three.js 和 React Three Fiber 是否正常工作
 */

import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

// 一个非常简单的球体
function SimpleSphere() {
  return (
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[1, 32, 32]} />
      <meshStandardMaterial color="red" />
    </mesh>
  );
}

// 一个可点击的平面
function ClickablePlane({ onClick }: { onClick: () => void }) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      onClick={(e) => {
        console.log('平面被点击!', e.point);
        e.stopPropagation();
        onClick();
      }}
    >
      <planeGeometry args={[10, 10]} />
      <meshBasicMaterial color="#6366f1" transparent opacity={0.5} />
    </mesh>
  );
}

export const ThreeJSSimpleTest: React.FC = () => {
  const [clickCount, setClickCount] = React.useState(0);
  const [lastClickPosition, setLastClickPosition] = React.useState<{ x: number; y: number; z: number } | null>(null);

  const handleClick = () => {
    console.log('handleClick 被调用');
    setClickCount(prev => {
      const newCount = prev + 1;
      console.log('点击次数:', newCount);
      return newCount;
    });
    setLastClickPosition({ x: Math.random(), y: Math.random(), z: Math.random() });
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 顶部信息栏 */}
      <div style={{
        padding: '16px',
        background: '#1f2937',
        color: 'white',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <h2>Three.js 简单测试</h2>
        <div style={{ display: 'flex', gap: '16px' }}>
          <div>点击次数: <strong>{clickCount}</strong></div>
          {lastClickPosition && (
            <div>
              最后点击: ({lastClickPosition.x.toFixed(2)}, {lastClickPosition.y.toFixed(2)}, {lastClickPosition.z.toFixed(2)})
            </div>
          )}
        </div>
      </div>

      {/* 3D 视口 */}
      <div style={{ flex: 1, position: 'relative' }}>
        <Canvas
          camera={{ position: [5, 5, 5], fov: 50 }}
          style={{ width: '100%', height: '100%' }}
        >
          {/* 灯光 */}
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} />

          {/* 轨道控制 */}
          <OrbitControls />

          {/* 红色球体 */}
          <SimpleSphere />

          {/* 可点击的平面 */}
          <ClickablePlane onClick={handleClick} />
        </Canvas>

        {/* 使用说明 */}
        <div style={{
          position: 'absolute',
          bottom: '16px',
          left: '16px',
          padding: '16px',
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          borderRadius: '8px',
        }}>
          <h3 style={{ margin: '0 0 8px 0' }}>使用说明</h3>
          <p style={{ margin: '4px 0' }}>✓ 点击蓝色半透明平面来增加点击计数</p>
          <p style={{ margin: '4px 0' }}>✓ 拖拽鼠标旋转视角</p>
          <p style={{ margin: '4px 0' }}>✓ 滚动鼠标缩放</p>
          <p style={{ margin: '4px 0' }}>✓ 如果点击计数增加，说明 Three.js 正常工作</p>
        </div>
      </div>
    </div>
  );
};

export default ThreeJSSimpleTest;
