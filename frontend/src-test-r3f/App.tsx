import React from 'react';
import { Canvas } from '@react-three/fiber';

export default function TestApp() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#333' }}>
      <h1 style={{ color: 'white', position: 'absolute', zIndex: 10 }}>
        R3F 测试 - 应该看到红色球体
      </h1>
      <Canvas camera={{ position: [0, 0, 5] }}>
        <ambientLight intensity={0.5} />
        <mesh>
          <sphereGeometry args={[1, 32, 32]} />
          <meshBasicMaterial color="red" />
        </mesh>
      </Canvas>
    </div>
  );
}
