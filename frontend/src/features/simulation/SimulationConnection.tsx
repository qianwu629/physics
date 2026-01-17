import React, { useEffect, useState } from 'react';
import { getWebSocketService } from '@/services/WebSocketService';
import { useSimulationStore, HistoryDataPoint } from '@/store/useSimulationStore';
import { MessageType, InfoMessage } from '@/negotiate/types';

/**
 * SimulationConnection - WebSocket 连接状态管理
 *
 * 功能:
 * - 连接状态显示
 * - 断线重连
 * - 错误处理
 * - STATE_UPDATE 消息处理（更新物体状态）
 */

/**
 * SimulationConnection 组件
 */
export function SimulationConnection() {
  const {
    connected,
    connecting,
    setConnected,
    setConnecting,
    setError,
    setCurrentTime,
    setBodies,
    addHistoryPoint
  } = useSimulationStore();
  const [wsService, setWsService] = useState(getWebSocketService());

  useEffect(() => {
    // 订阅 WebSocket 事件
    const unsubscribeOpen = wsService.onOpen(() => {
      setConnected(true);
      setConnecting(false);
      setError(null);
    });

    const unsubscribeError = wsService.onError((error) => {
      console.error('[SimulationConnection] WebSocket 错误:', error);
      setConnected(false);
      setConnecting(false);
      setError('连接错误');
    });

    const unsubscribeClose = wsService.onClose((event) => {
      setConnected(false);
      setConnecting(false);
      if (!event.wasClean) {
        setError('连接断开');
      }
    });

    // 订阅 INFO 消息
    const unsubscribeInfo = wsService.on(MessageType.INFO, (message) => {
      const infoMsg = message as InfoMessage;
      console.log('[SimulationConnection] INFO:', infoMsg.payload.message);
    });

    // 订阅 STATE_UPDATE 消息（关键修复！）
    const unsubscribeStateUpdate = wsService.on(MessageType.STATE_UPDATE, (message) => {
      console.log('[SimulationConnection] STATE_UPDATE:', message);

      const payload = (message as any).payload;
      if (!payload) return;

      // 更新当前时间
      if (payload.time !== undefined) {
        setCurrentTime(payload.time);
      }

      // 更新物体状态
      if (payload.bodies) {
        // 将后端格式转换为前端 BodyState 格式
        const bodies: Record<string, any> = {};
        Object.entries(payload.bodies).forEach(([id, bodyData]: [string, any]) => {
          bodies[id] = {
            id,
            position: bodyData.position || [0, 0, 0],
            velocity: bodyData.velocity || [0, 0, 0],
            rotation: bodyData.rotation || [0, 0, 0, 1],
            color: bodyData.color || '#6366f1',
          };
        });

        setBodies(bodies);

        // 添加到历史记录
        const historyPoint: HistoryDataPoint = {
          time: payload.time || 0,
          bodies,
        };
        addHistoryPoint(historyPoint);

        console.log('[SimulationConnection] 已更新物体状态:', {
          time: payload.time,
          bodyCount: Object.keys(bodies).length,
          bodies,
        });
      }
    });

    // 自动连接
    if (!wsService.isConnected()) {
      setConnecting(true);
      wsService.connect();
    }

    return () => {
      unsubscribeOpen();
      unsubscribeError();
      unsubscribeClose();
      unsubscribeInfo();
      unsubscribeStateUpdate();
    };
  }, [wsService, setConnected, setConnecting, setError, setCurrentTime, setBodies, addHistoryPoint]);

  // 手动重连
  const handleReconnect = () => {
    setConnecting(true);
    setError(null);
    wsService.connect();
  };

  // 断开连接
  const handleDisconnect = () => {
    wsService.disconnect();
    setConnected(false);
  };

  return (
    <div className="flex items-center gap-3">
      {/* 连接状态指示器 */}
      <ConnectionStatus connected={connected} connecting={connecting} />

      {/* 连接/断开按钮 */}
      {connected ? (
        <button
          onClick={handleDisconnect}
          className="px-3 py-1.5 bg-error-500/20 hover:bg-error-500/30 text-error-400 text-sm rounded-lg transition-colors duration-200"
          title="断开连接"
        >
          断开
        </button>
      ) : (
        <button
          onClick={handleReconnect}
          disabled={connecting}
          className="px-3 py-1.5 bg-success-500/20 hover:bg-success-500/30 text-success-400 text-sm rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          title="重新连接"
        >
          {connecting ? '连接中...' : '连接'}
        </button>
      )}
    </div>
  );
}

/**
 * 连接状态指示器
 */
function ConnectionStatus({ connected, connecting }: { connected: boolean; connecting: boolean }) {
  if (connecting) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-warning-500/20 rounded-lg" data-testid="ws-status" data-status="connecting">
        <div className="w-2 h-2 rounded-full bg-warning-500 animate-pulse" />
        <span className="text-sm text-warning-400">连接中...</span>
      </div>
    );
  }

  if (connected) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-success-500/20 rounded-lg" data-testid="ws-status" data-status="connected">
        <div className="w-2 h-2 rounded-full bg-success-500 animate-pulse-slow" />
        <span className="text-sm text-success-400">已连接</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-error-500/20 rounded-lg" data-testid="ws-status" data-status="disconnected">
      <div className="w-2 h-2 rounded-full bg-error-500" />
      <span className="text-sm text-error-400">未连接</span>
    </div>
  );
}
