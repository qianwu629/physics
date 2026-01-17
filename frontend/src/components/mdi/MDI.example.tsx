/**
 * MDI 多文档界面使用示例
 *
 * 展示如何使用 MDI 组件创建多场景窗口界面
 */

import React, { useState } from 'react';
import { MDIContainer } from '@/components/mdi';
import { useMDIManager, WindowLayout } from '@/hooks/useMDIManager';
import './MDI.example.css';

// ============================================================================
// 示例 1: 基础 MDI 容器
// ============================================================================

export function BasicMDIExample() {
  const defaultWindows = [
    {
      id: 'window_1',
      title: '匀速直线运动',
      sceneId: 'uniform_motion_basic',
      position: { x: 50, y: 50 },
      size: { width: 600, height: 400 },
    },
    {
      id: 'window_2',
      title: '抛体运动',
      sceneId: 'projectile_motion_basic',
      position: { x: 100, y: 100 },
      size: { width: 600, height: 400 },
    },
  ];

  return (
    <div className="example-container">
      <h2>示例 1: 基础 MDI 容器</h2>
      <div className="example-description">
        <p>展示多场景窗口的基本功能：拖拽、调整大小、最小化、最大化、关闭</p>
      </div>
      <div className="example-content">
        <MDIContainer
          defaultWindows={defaultWindows}
          style={{ height: '600px' }}
        />
      </div>
    </div>
  );
}

// ============================================================================
// 示例 2: 动态创建窗口
// ============================================================================

export function DynamicWindowExample() {
  const mdiManager = useMDIManager();
  const [windowCount, setWindowCount] = useState(0);

  const handleCreateWindow = () => {
    const windowId = `window_${Date.now()}`;
    const scenePresets = [
      { id: 'uniform_motion_basic', title: '匀速直线运动' },
      { id: 'accelerated_motion_basic', title: '匀变速直线运动' },
      { id: 'projectile_motion_basic', title: '抛体运动' },
      { id: 'circular_motion_basic', title: '圆周运动' },
      { id: 'harmonic_motion_basic', title: '简谐运动' },
    ];

    const randomScene = scenePresets[Math.floor(Math.random() * scenePresets.length)];

    mdiManager.createWindow({
      id: windowId,
      title: randomScene.title,
      sceneId: randomScene.id,
      position: { x: 50 + windowCount * 30, y: 50 + windowCount * 30 },
      size: { width: 600, height: 400 },
    });

    setWindowCount(windowCount + 1);
  };

  return (
    <div className="example-container">
      <h2>示例 2: 动态创建窗口</h2>
      <div className="example-description">
        <p>使用 useMDIManager Hook 动态创建和管理窗口</p>
      </div>
      <div className="example-controls">
        <button onClick={handleCreateWindow}>创建新窗口</button>
        <span>已创建窗口: {mdiManager.windows.length}</span>
      </div>
      <div className="example-content">
        <MDIContainer style={{ height: '600px' }} />
      </div>
    </div>
  );
}

// ============================================================================
// 示例 3: 布局管理
// ============================================================================

export function LayoutManagementExample() {
  return (
    <div className="example-container">
      <h2>示例 3: 布局管理</h2>
      <div className="example-description">
        <p>使用工具栏切换不同的窗口布局模式</p>
      </div>
      <div className="example-content">
        <MDIContainer
          defaultWindows={[
            { id: 'w1', title: '窗口 1', sceneId: 'scene1', position: { x: 50, y: 50 }, size: { width: 500, height: 350 } },
            { id: 'w2', title: '窗口 2', sceneId: 'scene2', position: { x: 100, y: 100 }, size: { width: 500, height: 350 } },
            { id: 'w3', title: '窗口 3', sceneId: 'scene3', position: { x: 150, y: 150 }, size: { width: 500, height: 350 } },
            { id: 'w4', title: '窗口 4', sceneId: 'scene4', position: { x: 200, y: 200 }, size: { width: 500, height: 350 } },
          ]}
          style={{ height: '600px' }}
        />
      </div>
    </div>
  );
}

// ============================================================================
// 示例 4: 完整 MDI 应用
// ============================================================================

export function FullMDIAppExample() {
  return (
    <div className="example-full-app">
      <header className="app-header">
        <h1>Physis 3 - 物理仿真器</h1>
        <p>多文档界面演示</p>
      </header>
      <main className="app-main">
        <MDIContainer
          defaultWindows={[
            {
              id: 'window_1',
              title: '匀速直线运动',
              sceneId: 'uniform_motion_basic',
              position: { x: 50, y: 50 },
              size: { width: 700, height: 500 },
            },
            {
              id: 'window_2',
              title: '抛体运动',
              sceneId: 'projectile_motion_basic',
              position: { x: 120, y: 120 },
              size: { width: 700, height: 500 },
            },
            {
              id: 'window_3',
              title: '圆周运动',
              sceneId: 'circular_motion_basic',
              position: { x: 190, y: 190 },
              size: { width: 700, height: 500 },
            },
          ]}
          style={{ height: 'calc(100vh - 120px)' }}
        />
      </main>
    </div>
  );
}

// ============================================================================
// 示例 5: 自定义窗口内容
// ============================================================================

interface CustomSceneWindowProps {
  sceneId: string;
  title: string;
}

function CustomSceneContent({ sceneId, title }: CustomSceneWindowProps) {
  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
    }}>
      <div style={{
        padding: '16px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        background: 'rgba(0, 0, 0, 0.2)',
      }}>
        <h3 style={{ margin: 0, fontSize: '14px', color: 'rgba(255, 255, 255, 0.9)' }}>
          {title}
        </h3>
        <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)' }}>
          Scene ID: {sceneId}
        </p>
      </div>
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: '13px',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>🎬</div>
          <div>3D 场景渲染区域</div>
          <div style={{ fontSize: '11px', marginTop: '8px', opacity: 0.7 }}>
            这里将放置实际的 Three.js Canvas
          </div>
        </div>
      </div>
    </div>
  );
}

export function CustomContentExample() {
  return (
    <div className="example-container">
      <h2>示例 5: 自定义窗口内容</h2>
      <div className="example-description">
        <p>每个窗口可以包含自定义的 React 组件，例如实际的 3D 场景</p>
      </div>
      <div className="example-content">
        <MDIContainer
          defaultWindows={[
            {
              id: 'window_1',
              title: '匀速直线运动',
              sceneId: 'uniform_motion_basic',
              position: { x: 50, y: 50 },
              size: { width: 600, height: 450 },
            },
            {
              id: 'window_2',
              title: '抛体运动',
              sceneId: 'projectile_motion_basic',
              position: { x: 120, y: 120 },
              size: { width: 600, height: 450 },
            },
          ]}
          style={{ height: '600px' }}
        />
      </div>
    </div>
  );
}

// ============================================================================
// 导出所有示例
// ============================================================================

export default {
  BasicMDIExample,
  DynamicWindowExample,
  LayoutManagementExample,
  FullMDIAppExample,
  CustomContentExample,
};
