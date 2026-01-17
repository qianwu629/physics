import { AppShell } from './components/layout/AppShell';
import { SceneEditorMinimalTest } from './__tests__/SceneEditorMinimalTest';

// 测试模式：通过 URL 参数控制
// 访问 http://localhost:5175/?test=minimal 来启动最小化测试
function App() {
  const urlParams = new URLSearchParams(window.location.search);
  const testMode = urlParams.get('test');

  if (testMode === 'minimal') {
    console.log('[App] 启动最小化测试模式');
    return <SceneEditorMinimalTest />;
  }

  return <AppShell />;
}

export default App;
