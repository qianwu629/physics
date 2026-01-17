/**
 * useScreenshot Hook 使用示例
 *
 * 展示如何使用截图功能
 */

import React, { useRef } from 'react';
import { useScreenshot, useScreenshotWithButton } from '@/hooks/useScreenshot';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Box } from '@react-three/drei';
import * as THREE from 'three';
import { Button } from '@/components/ui/button';

/**
 * 示例 1: 基础 Canvas 截图
 */
export function BasicCanvasScreenshotExample() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { captureAndDownload } = useScreenshot();

  const handleScreenshot = () => {
    if (canvasRef.current) {
      captureAndDownload(canvasRef.current, {
        filename: 'my-canvas',
        format: 'png',
      });
    }
  };

  return (
    <div className="w-full h-screen relative">
      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="w-full h-full bg-gray-900"
      />

      {/* 截图按钮 */}
      <div className="absolute bottom-4 right-4">
        <Button onClick={handleScreenshot} icon={<CameraIcon />}>
          截图
        </Button>
      </div>
    </div>
  );
}

/**
 * 示例 2: Three.js 场景截图
 */
export function ThreeJSScreenshotExample() {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const { handleScreenshotClick } = useScreenshotWithButton();

  // 获取渲染器引用
  const handleCanvasCreated = ({ gl }: { gl: THREE.WebGLRenderer }) => {
    rendererRef.current = gl;
  };

  return (
    <div className="w-full h-screen relative">
      <Canvas
        onCreated={handleCanvasCreated}
        camera={{ position: [5, 5, 5] }}
        gl={{ preserveDrawingBuffer: true }} // 重要：允许截图
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <OrbitControls />
        <Box args={[2, 2, 2]}>
          <meshStandardMaterial color="#6366f1" />
        </Box>
      </Canvas>

      {/* 截图按钮 */}
      <div className="absolute bottom-4 right-4">
        <Button
          onClick={() => handleScreenshotClick(rendererRef.current)}
          icon={<CameraIcon />}
        >
          截图
        </Button>
      </div>
    </div>
  );
}

/**
 * 示例 3: 不同格式截图
 */
export function MultipleFormatScreenshotExample() {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const { captureAndDownload } = useScreenshot();

  const handleCanvasCreated = ({ gl }: { gl: THREE.WebGLRenderer }) => {
    rendererRef.current = gl;
  };

  const capturePNG = () => {
    if (rendererRef.current) {
      captureAndDownload(rendererRef.current, {
        filename: 'screenshot-png',
        format: 'png',
      });
    }
  };

  const captureJPEG = () => {
    if (rendererRef.current) {
      captureAndDownload(rendererRef.current, {
        filename: 'screenshot-jpeg',
        format: 'jpeg',
        quality: 0.9,
      });
    }
  };

  const captureWebP = () => {
    if (rendererRef.current) {
      captureAndDownload(rendererRef.current, {
        filename: 'screenshot-webp',
        format: 'webp',
        quality: 0.8,
      });
    }
  };

  return (
    <div className="w-full h-screen relative">
      <Canvas
        onCreated={handleCanvasCreated}
        camera={{ position: [5, 5, 5] }}
        gl={{ preserveDrawingBuffer: true }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <OrbitControls />
        <Box args={[2, 2, 2]}>
          <meshStandardMaterial color="#10b981" />
        </Box>
      </Canvas>

      {/* 截图按钮组 */}
      <div className="absolute bottom-4 right-4 flex gap-2">
        <Button onClick={capturePNG} variant="primary" icon={<CameraIcon />}>
          PNG
        </Button>
        <Button onClick={captureJPEG} variant="success" icon={<CameraIcon />}>
          JPEG
        </Button>
        <Button onClick={captureWebP} variant="warning" icon={<CameraIcon />}>
          WebP
        </Button>
      </div>
    </div>
  );
}

/**
 * 示例 4: 自定义文件名和质量
 */
export function CustomScreenshotExample() {
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const [sceneName, setSceneName] = React.useState('my-scene');
  const [quality, setQuality] = React.useState(0.92);
  const { captureAndDownload } = useScreenshot();

  const handleCanvasCreated = ({ gl }: { gl: THREE.WebGLRenderer }) => {
    rendererRef.current = gl;
  };

  const handleScreenshot = () => {
    if (rendererRef.current) {
      captureAndDownload(rendererRef.current, {
        filename: sceneName,
        format: 'jpeg',
        quality: quality,
      });
    }
  };

  return (
    <div className="w-full h-screen relative">
      <Canvas
        onCreated={handleCanvasCreated}
        camera={{ position: [5, 5, 5] }}
        gl={{ preserveDrawingBuffer: true }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <OrbitControls />
        <Box args={[2, 2, 2]}>
          <meshStandardMaterial color="#f59e0b" />
        </Box>
      </Canvas>

      {/* 控制面板 */}
      <div className="absolute top-4 right-4 w-64 p-4 bg-gray-900/90 backdrop-blur rounded-lg shadow-xl space-y-4">
        <h3 className="text-white font-semibold">截图设置</h3>

        {/* 场景名称 */}
        <div>
          <label className="text-sm text-white/70 block mb-1">文件名前缀</label>
          <input
            type="text"
            value={sceneName}
            onChange={(e) => setSceneName(e.target.value)}
            className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
          />
        </div>

        {/* 质量设置 */}
        <div>
          <label className="text-sm text-white/70 block mb-1">
            图片质量: {Math.round(quality * 100)}%
          </label>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={quality}
            onChange={(e) => setQuality(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        {/* 截图按钮 */}
        <Button onClick={handleScreenshot} block icon={<CameraIcon />}>
          截图
        </Button>
      </div>
    </div>
  );
}

/**
 * 相机图标
 */
function CameraIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.296a1.969 1.969 0 00-1.063 1.923v13.966c0 .832.488 1.597 1.235 1.925.376.185.754.352 1.134.407a2.31 2.31 0 001.64-.326l13.966-6.983a2.31 2.31 0 000-4.142L6.827 6.175z" />
    </svg>
  );
}
