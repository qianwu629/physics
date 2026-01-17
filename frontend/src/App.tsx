import { AppShell } from './components/layout/AppShell';
import { SceneEditorMinimalTest } from './__tests__/SceneEditorMinimalTest';
import { SceneEditorDebugTest } from './__tests__/SceneEditorDebugTest';
import { ThreeJSSimpleTest } from './__tests__/ThreeJSSimpleTest';
import { SceneEditorStandaloneTest } from './__tests__/SceneEditorStandaloneTest';
import { SimpleSceneEditor } from './components/sceneEditor/SimpleSceneEditor';
import { SceneEditorDiagnostic } from './components/sceneEditor/SceneEditorDiagnostic';
import { TestHookOnly } from './components/sceneEditor/TestHookOnly';
import { TestCreateOnly } from './components/sceneEditor/TestCreateOnly';
import { SelfDiagnostic } from './components/sceneEditor/SelfDiagnostic';
import { FullyInlineTest } from './components/sceneEditor/FullyInlineTest';
import { StandaloneEditor } from './components/sceneEditor/StandaloneEditor';
import { BasicEditor } from './components/sceneEditor/BasicEditor';
import { MinimalEditor } from './components/sceneEditor/MinimalEditor';
import { DiagnosticEditor } from './components/sceneEditor/DiagnosticEditor';
import { UltimateSimpleTest } from './components/sceneEditor/UltimateSimpleTest';

// 测试模式：通过 URL 参数控制
// 访问 http://localhost:5179/?test=minimal 来启动最小化测试（2D）
// 访问 http://localhost:5179/?test=three 来启动 Three.js 简单测试
// 访问 http://localhost:5179/?test=simple 来启动极简场景编辑器
// 访问 http://localhost:5179/?test=standalone 来启动独立编辑器测试
// 访问 http://localhost:5179/?test=debug 来启动调试测试
// 访问 http://localhost:5179/?test=diagnostic 来启动诊断版本
// 访问 http://localhost:5179/?test=hookonly 来启动纯 Hook 测试（无 Canvas）
// 访问 http://localhost:5179/?test=createonly 来启动物体创建专用测试
// 访问 http://localhost:5179/?test=diagnose 来启动自我诊断（全自动测试）
// 访问 http://localhost:5179/?test=inline 来启动完全内联测试（无外部依赖）
// 访问 http://localhost:5179/?test=editor 来启动 StandaloneEditor（最新诊断组件）
// 访问 http://localhost:5179/?test=basic 来启动 BasicEditor（基础版，最稳定）
// 访问 http://localhost:5179/?test=minimal2 来启动 MinimalEditor（不依赖 drei）
// 访问 http://localhost:5179/?test=diagnostic 来启动 DiagnosticEditor（完整诊断）
// 访问 http://localhost:5179/?test=ultimate 来启动 UltimateSimpleTest（终极简化测试，纯 HTML）
function App() {
  const urlParams = new URLSearchParams(window.location.search);
  const testMode = urlParams.get('test');

  if (testMode === 'minimal') {
    console.log('[App] 启动最小化测试模式');
    return <SceneEditorMinimalTest />;
  }

  if (testMode === 'three') {
    console.log('[App] 启动 Three.js 简单测试模式');
    return <ThreeJSSimpleTest />;
  }

  if (testMode === 'simple') {
    console.log('[App] 启动极简场景编辑器模式');
    return <SimpleSceneEditor />;
  }

  if (testMode === 'standalone') {
    console.log('[App] 启动独立编辑器测试模式');
    return <SceneEditorStandaloneTest />;
  }

  if (testMode === 'debug') {
    console.log('[App] 启动调试测试模式');
    return <SceneEditorDebugTest />;
  }

  if (testMode === 'diagnostic') {
    console.log('[App] 启动诊断模式');
    return <SceneEditorDiagnostic />;
  }

  if (testMode === 'hookonly') {
    console.log('[App] 启动纯 Hook 测试模式');
    return <TestHookOnly />;
  }

  if (testMode === 'createonly') {
    console.log('[App] 启动物体创建专用测试模式');
    return <TestCreateOnly />;
  }

  if (testMode === 'diagnose') {
    console.log('[App] 启动自我诊断模式');
    return <SelfDiagnostic />;
  }

  if (testMode === 'inline') {
    console.log('[App] 启动完全内联测试模式');
    return <FullyInlineTest />;
  }

  if (testMode === 'editor') {
    console.log('[App] 启动 StandaloneEditor（最新诊断组件）');
    return <StandaloneEditor />;
  }

  if (testMode === 'basic') {
    console.log('[App] 启动 BasicEditor（基础版，最稳定）');
    return <BasicEditor />;
  }

  if (testMode === 'minimal2') {
    console.log('[App] 启动 MinimalEditor（不依赖 drei）');
    return <MinimalEditor />;
  }

  if (testMode === 'diagnostic') {
    console.log('[App] 启动 DiagnosticEditor（完整诊断）');
    return <DiagnosticEditor />;
  }

  if (testMode === 'ultimate') {
    console.log('[App] 启动 UltimateSimpleTest（终极简化测试）');
    return <UltimateSimpleTest />;
  }

  return <AppShell />;
}

export default App;
