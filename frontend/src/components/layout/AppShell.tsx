import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useSimulationStore } from '@/store/useSimulationStore';
import { getWebSocketService } from '@/services/WebSocketService';
import { MessageType, StateUpdateMessage, SceneLoadedMessage, ErrorMessage, InfoMessage } from '@/negotiate/types';
import { Viewport3D } from '@/features/viewport/Viewport3D';

// Lazy load components - Viewport3D 直接导入以避免 R3F Context 问题
const SceneSelector = lazy(() => import('@/features/simulation/SceneSelector').then(m => ({ default: m.SceneSelector })));
const ControlPanel = lazy(() => import('@/features/simulation/ControlPanel').then(m => ({ default: m.ControlPanel })));
const DataChart = lazy(() => import('@/features/simulation/DataChart').then(m => ({ default: m.DataChart })));
const SimulationConnection = lazy(() => import('@/features/simulation/SimulationConnection').then(m => ({ default: m.SimulationConnection })));
// 场景编辑器（使用最稳定的 MinimalEditor）
const MinimalEditor = lazy(() => import('@/components/sceneEditor/MinimalEditor').then(m => ({ default: m.MinimalEditor })));
// 错误边界
const SceneEditorErrorBoundaryClass = lazy(() => import('@/components/sceneEditor/SceneEditorErrorBoundaryClass').then(m => ({ default: m.default })));
// 创建功能测试面板
import { CreationTestPanel } from './CreationTestPanel';

type AppMode = 'simulation' | 'editor';

import { ThemeSwitcher } from './ThemeSwitcher';
import { useThemeStore } from '@/store/useThemeStore';

export function AppShell() {
  const theme = useThemeStore((state) => state.theme);
  const [appMode, setAppMode] = useState<AppMode>('simulation');
  const wsService = getWebSocketService();
  const {
    setCurrentTime,
    setBodies,
    addHistoryPoint,
    clearHistory,
    setSimulationId,
    setSceneId,
    setStatus,
  } = useSimulationStore();

  useEffect(() => {
    // 自动连接 WebSocket
    wsService.connect();

    // 订阅 STATE_UPDATE 消息
    const unsubscribeStateUpdate = wsService.on(MessageType.STATE_UPDATE, (message) => {
      const stateMsg = message as StateUpdateMessage;
      const { time, bodies } = stateMsg.payload;

      // 更新当前时间
      setCurrentTime(time);

      // 更新物体状态（bodies 已经是 Record<string, BodyState> 格式）
      setBodies(bodies);

      // 添加历史数据点（用于图表）
      addHistoryPoint({
        time,
        bodies,
      });
    });

    // 订阅 SCENE_LOADED 消息
    const unsubscribeSceneLoaded = wsService.on(MessageType.SCENE_LOADED, (message) => {
      const sceneMsg = message as SceneLoadedMessage;
      setSimulationId(sceneMsg.payload.simulation_id);
      setSceneId(sceneMsg.payload.scene_id);
      setStatus('running');
      clearHistory(); // 清空之前的历史数据
      console.log('[AppShell] 场景已加载:', sceneMsg.payload);
    });

    // 订阅 ERROR 消息
    const unsubscribeError = wsService.on(MessageType.ERROR, (message) => {
      const errorMsg = message as ErrorMessage;
      console.error('[AppShell] 收到错误消息:', errorMsg.payload);
      alert(`错误: ${errorMsg.payload.message}`);
    });

    // 订阅 INFO 消息
    const unsubscribeInfo = wsService.on(MessageType.INFO, (message) => {
      const infoMsg = message as InfoMessage;
      console.log('[AppShell] 收到信息消息:', infoMsg.payload);
      
      // 处理物体添加成功消息
      if (infoMsg.payload.level === 'success' && infoMsg.payload.message.includes('物体已添加')) {
        console.log('[AppShell] 物体添加成功，等待 STATE_UPDATE 更新物体列表');
        // 后端会在下一个 STATE_UPDATE 中包含新物体
        // 如果仿真未运行，可能需要手动触发状态刷新
      }
    });

    return () => {
      unsubscribeStateUpdate();
      unsubscribeSceneLoaded();
      unsubscribeError();
      unsubscribeInfo();
      // 组件卸载时断开连接（可选）
      // wsService.disconnect();
    };
  }, [wsService, setCurrentTime, setBodies, addHistoryPoint, clearHistory, setSimulationId, setSceneId, setStatus]);

  return (
    <div className="w-screen h-screen relative bg-skin-base overflow-hidden text-skin-text selection:bg-skin-primary/30 font-sans transition-colors duration-300">
      
      {/* 背景 3D 视口 - 仅在仿真模式显示 */}
      {appMode === 'simulation' && (
        <div className="absolute inset-0 z-0">
          <Viewport3D />
          {/* 渐变遮罩，增强文字可读性 */}
          <div className="absolute inset-0 bg-gradient-to-t from-skin-base/80 via-transparent to-skin-base/80 pointer-events-none" />
        </div>
      )}

      {/* 顶部悬浮工具栏 */}
      <header className="absolute top-4 left-4 right-4 h-16 theme-panel z-50 flex items-center px-6 justify-between animate-fade-in transition-all duration-300">
        <div className="flex items-center gap-6">
        {/* Logo */}
          <div key={theme + '-logo'} className="flex items-center gap-3 group cursor-pointer select-none animate-cascade-in">
            <div className="w-10 h-10 bg-skin-primary rounded-xl flex items-center justify-center shadow-lg shadow-skin-primary/20 group-hover:shadow-skin-primary/40 transition-all duration-300 transform group-hover:scale-105">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div className="flex flex-col">
              <h1 className="text-lg font-bold text-skin-text tracking-wide leading-none mb-0.5 group-hover:text-skin-primary transition-colors">Physis 3</h1>
              <p className="text-[10px] text-skin-muted uppercase tracking-widest font-medium leading-none">物理仿真引擎</p>
            </div>
          </div>

          {/* 分割线 */}
          <div className="h-8 w-px bg-skin-border/20" />

          {/* 模式切换器 */}
          <div key={theme + '-mode'} className="flex items-center p-1 bg-skin-text/5 rounded-lg border border-skin-border/10 backdrop-blur-sm animate-cascade-in" style={{ animationDelay: '100ms' }}>
            <button
              onClick={() => setAppMode('simulation')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${
                appMode === 'simulation'
                  ? 'bg-skin-primary/20 text-skin-primary shadow-sm'
                  : 'text-skin-muted hover:text-skin-text hover:bg-skin-text/5'
              }`}
            >
              仿真
            </button>
            <button
              onClick={() => setAppMode('editor')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${
                appMode === 'editor'
                  ? 'bg-skin-primary/20 text-skin-primary shadow-sm'
                  : 'text-skin-muted hover:text-skin-text hover:bg-skin-text/5'
              }`}
            >
              编辑
            </button>
          </div>

          {/* 仿真控制区 - 移动到左侧工具栏 */}
          {appMode === 'simulation' && (
            <>
              <div className="h-8 w-px bg-skin-border/20" />
              <div key={theme + '-controls'} className="animate-cascade-in" style={{ animationDelay: '200ms' }}>
                <Suspense fallback={<div className="text-skin-muted/50 text-xs">加载...</div>}>
                  <SimulationControls />
                </Suspense>
              </div>
            </>
          )}
        </div>

        {/* 右侧工具 */}
        <div className="flex items-center gap-4">
          {/* 快速测试按钮 */}
          <button
            onClick={() => {
              console.log('[AppShell] 快速测试：跳转到终极测试页面');
              window.location.href = window.location.origin + window.location.pathname + '?test=ultimate';
            }}
            className="px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 bg-warning-500/20 text-warning-400 hover:bg-warning-500/30 animate-cascade-in"
            style={{ animationDelay: '350ms' }}
            title="快速测试创建功能"
          >
            🧪 快速测试
          </button>
           <div key={theme + '-theme'} className="animate-cascade-in" style={{ animationDelay: '300ms' }}>
             <ThemeSwitcher />
           </div>
           <div className="h-8 w-px bg-skin-border/20" />
          <Suspense fallback={null}>
            <SimulationConnection />
          </Suspense>
        </div>
      </header>

      {/* 主体内容区域 */}
      {appMode === 'simulation' ? (
        <>
          {/* 左侧悬浮面板 - 场景选择 */}
          <aside key={useThemeStore.getState().theme + '-left'} className="absolute left-4 top-24 bottom-4 w-72 theme-panel z-40 flex flex-col overflow-hidden animate-panel-enter-left">
            <div className="p-4 border-b border-skin-border/10 bg-skin-base/5">
              <h2 className="text-sm font-bold text-skin-text/90 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-skin-primary"></span>
                场景浏览器
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
              <Suspense fallback={<div className="p-8 text-center text-skin-muted/50 text-sm">加载场景中...</div>}>
                <SceneSelector />
              </Suspense>
            </div>
          </aside>

          {/* 右侧悬浮面板 - 控制与数据 */}
          <aside key={theme + '-right'} className="absolute right-4 top-24 bottom-4 w-80 theme-panel z-40 flex flex-col overflow-hidden animate-panel-enter-right">
             <div className="p-4 border-b border-skin-border/10 bg-skin-base/5">
              <h2 className="text-sm font-bold text-skin-text/90 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-warning-500"></span>
                仿真控制台
              </h2>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-1 p-2">
              <Suspense fallback={<div className="p-8 text-center text-skin-muted/50 text-sm">加载面板中...</div>}>
                <ControlPanel />
              </Suspense>
              
              <div className="my-2 border-t border-skin-border/10 mx-2" />
              
              <div className="px-2 pb-2">
                 <h3 className="text-xs font-medium text-skin-muted uppercase tracking-wider mb-2 px-1">Real-time Data</h3>
                 <div className="h-48 rounded-xl bg-skin-base/20 border border-skin-border/10 overflow-hidden relative">
                    <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center text-skin-muted/50 text-xs">Loading Chart...</div>}>
                      <DataChart />
                    </Suspense>
                 </div>
              </div>
            </div>
          </aside>
        </>
      ) : appMode === 'editor' ? (
        /* 编辑模式内容 - 使用最稳定的 MinimalEditor + 错误边界 */
        <div className="absolute inset-0 z-10 overflow-hidden animate-fade-in">
          <Suspense fallback={<div className="w-full h-full flex items-center justify-center text-skin-muted flex-col gap-4">
            <div className="w-8 h-8 border-2 border-skin-primary border-t-transparent rounded-full animate-spin"></div>
            <div>Loading Editor Environment...</div>
          </div>}>
            <SceneEditorErrorBoundaryClass>
              <MinimalEditor />
            </SceneEditorErrorBoundaryClass>
          </Suspense>
        </div>
      ) : null}

      {/* 创建功能测试面板 - 始终显示 */}
      <CreationTestPanel />
    </div>
  );
}

/**
 * 仿真控制按钮组件
 */
function SimulationControls() {
  const { isPlaying, status, currentTime, playbackSpeed, setIsPlaying, simulationId, sceneId, setCurrentTime, setBodies, clearHistory } = useSimulationStore();
  const wsService = getWebSocketService();

  const handlePlayPause = () => {
    if (!simulationId) {
      console.warn('[SimulationControls] 没有活动仿真，无法播放/暂停');
      return;
    }

    const newPlayingState = !isPlaying;
    setIsPlaying(newPlayingState);

    // 发送 CMD_START 或 CMD_PAUSE 消息
    wsService.send({
      type: newPlayingState ? MessageType.CMD_START : MessageType.CMD_PAUSE,
      timestamp: Date.now(),
      payload: {
        scene_id: sceneId || '',
        simulation_id: simulationId,
      },
    });
  };

  const handleReset = () => {
    if (!simulationId) {
      console.warn('[SimulationControls] 没有活动仿真，无法重置');
      return;
    }

    // 先清除前端状态
    setCurrentTime(0);
    setBodies({});
    clearHistory();
    setIsPlaying(false);

    // 发送 CMD_RESET 消息到后端
    wsService.send({
      type: MessageType.CMD_RESET,
      timestamp: Date.now(),
      payload: {
        scene_id: sceneId || '',
        simulation_id: simulationId,
      },
    });
  };

  const hasSimulation = sceneId !== null || status !== 'created';

  return (
    <div className="flex items-center gap-2 p-1 bg-skin-base/20 rounded-xl border border-skin-border/10 backdrop-blur-md">
      {/* 播放/暂停按钮 */}
      <button
        onClick={handlePlayPause}
        className={`w-10 h-10 flex items-center justify-center rounded-lg transition-all duration-200 ${
           hasSimulation 
           ? isPlaying 
             ? 'bg-warning-500/20 text-warning-400 hover:bg-warning-500/30' 
             : 'bg-skin-primary/20 text-skin-primary hover:bg-skin-primary/30'
           : 'text-skin-muted/50 cursor-not-allowed'
        }`}
        disabled={!hasSimulation}
        title={isPlaying ? '暂停 (Space)' : '播放 (Space)'}
      >
        {isPlaying ? (
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <path d="M10 9v6m4-6v6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        ) : (
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
             <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      {/* 重置按钮 */}
      <button
        onClick={handleReset}
        className={`w-10 h-10 flex items-center justify-center rounded-lg transition-all duration-200 ${
           hasSimulation
           ? 'text-skin-muted hover:bg-skin-base/10 hover:text-skin-text'
           : 'text-skin-muted/50 cursor-not-allowed'
        }`}
        disabled={!hasSimulation}
        title="重置 (R)"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>

      {/* 分割线 */}
      <div className="h-6 w-px bg-skin-border/10 mx-1" />

      {/* 时间显示 */}
      <div className="px-3 min-w-[100px] flex flex-col items-end justify-center">
         <span className="text-[10px] text-skin-muted uppercase tracking-wider font-mono">Time</span>
         <span className="text-sm font-mono text-skin-primary font-bold tabular-nums">
           {currentTime.toFixed(2)}<span className="text-[10px] text-skin-muted ml-1 font-normal">s</span>
         </span>
      </div>
    </div>
  );
}

/**
 * Viewport 加载占位符
 */
function ViewportFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-900/50">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white/50">正在初始化 3D 引擎...</p>
      </div>
    </div>
  );
}
