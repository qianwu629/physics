/**
 * useParameterSync - 参数联动更新 Hook
 *
 * 功能:
 * - 监听参数变化，自动发送到后端
 * - 接收后端状态更新，自动刷新 UI
 * - 防抖处理，避免频繁发送请求
 * - 错误处理和重试机制
 */

import { useEffect, useRef, useCallback } from 'react';
import { useSimulationStore } from '@/store/useSimulationStore';
import { getWebSocketService } from '@/services/WebSocketService';
import { MessageType, ClientMessage } from '@/negotiate/types';
import { createLogger } from '@/utils/logger';

const logger = createLogger('useParameterSync');

export interface ParameterConfig {
  /** 参数名称 */
  name: string;
  /** 参数值 */
  value: number | string | boolean | object;
  /** 参数类型 */
  type: 'mass' | 'velocity' | 'position' | 'force' | 'custom';
  /** 物体 ID（可选，用于多物体场景） */
  bodyId?: string;
}

/**
 * 参数变化监听器类型
 */
export type ParameterChangeListener = (params: ParameterConfig[]) => void;

/**
 * useParameterSync Hook
 *
 * @param enabled 是否启用参数同步（默认 true）
 * @param debounceMs 防抖延迟（毫秒，默认 100ms）
 * @returns 参数同步对象
 */
export function useParameterSync(
  enabled: boolean = true,
  debounceMs: number = 100
) {
  const wsRef = useRef<ReturnType<typeof getWebSocketService> | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingParamsRef = useRef<ParameterConfig[]>([]);

  // 获取 store 中的状态
  const simulationId = useSimulationStore((state) => state.simulationId);
  const sceneId = useSimulationStore((state) => state.sceneId);
  const connected = useSimulationStore((state) => state.connected);

  // 初始化 WebSocket 连接
  useEffect(() => {
    if (enabled) {
      wsRef.current = getWebSocketService();
      wsRef.current.connect();

      return () => {
        // 注意：不要在组件卸载时断开连接，因为其他组件可能也在使用
      };
    }
  }, [enabled]);

  /**
   * 发送参数更新消息
   */
  const sendParameterUpdate = useCallback((params: ParameterConfig[]) => {
    if (!enabled || !simulationId || !sceneId) {
      logger.debug('参数同步未启用或未连接到仿真');
      return;
    }

    if (!connected) {
      logger.warn('WebSocket 未连接，无法发送参数更新');
      return;
    }

    const ws = wsRef.current;
    if (!ws) {
      logger.error('WebSocket 服务未初始化');
      return;
    }

    // 构建消息
    const message: ClientMessage = {
      type: MessageType.CMD_UPDATE_PARAM,
      timestamp: Date.now(),
      payload: {
        simulation_id: simulationId,
        scene_id: sceneId,
        parameters: params.map((p) => ({
          name: p.name,
          value: p.value,
          type: p.type,
          body_id: p.bodyId,
        })),
      },
    };

    // 发送消息
    ws.send(message);
    logger.info('参数更新已发送:', params);
  }, [enabled, simulationId, sceneId, connected]);

  /**
   * 防抖发送参数更新
   */
  const debouncedSendUpdate = useCallback((params: ParameterConfig[]) => {
    // 将参数添加到待发送队列
    pendingParamsRef.current.push(...params);

    // 清除之前的定时器
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // 设置新的定时器
    debounceTimerRef.current = setTimeout(() => {
      if (pendingParamsRef.current.length > 0) {
        sendParameterUpdate(pendingParamsRef.current);
        pendingParamsRef.current = [];
      }
    }, debounceMs);
  }, [debounceMs, sendParameterUpdate]);

  /**
   * 立即发送参数更新（不使用防抖）
   */
  const immediateSendUpdate = useCallback((params: ParameterConfig[]) => {
    // 清除防抖定时器
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    // 立即发送所有待发送的参数和新参数
    const allParams = [...pendingParamsRef.current, ...params];
    pendingParamsRef.current = [];

    sendParameterUpdate(allParams);
  }, [sendParameterUpdate]);

  /**
   * 更新单个参数
   */
  const updateParameter = useCallback(
    (param: ParameterConfig) => {
      debouncedSendUpdate([param]);
    },
    [debouncedSendUpdate]
  );

  /**
   * 批量更新参数
   */
  const updateParameters = useCallback(
    (params: ParameterConfig[]) => {
      debouncedSendUpdate(params);
    },
    [debouncedSendUpdate]
  );

  // 清理定时器
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    /** 是否已连接 */
    connected,
    /** 更新单个参数（防抖） */
    updateParameter,
    /** 批量更新参数（防抖） */
    updateParameters,
    /** 立即发送参数更新（不使用防抖） */
    immediateSendUpdate,
    /** 待发送的参数数量 */
    pendingCount: pendingParamsRef.current.length,
  };
}

/**
 * useParameterSyncForBody Hook
 *
 * 专门用于单个物体的参数同步
 * 自动附加 bodyId
 */
export function useParameterSyncForBody(
  bodyId: string,
  enabled: boolean = true
) {
  const parameterSync = useParameterSync(enabled);

  /**
   * 更新物体参数
   */
  const updateBodyParameter = useCallback(
    (name: string, value: number | string | boolean | object, type: ParameterConfig['type']) => {
      parameterSync.updateParameter({
        name,
        value,
        type,
        bodyId,
      });
    },
    [parameterSync, bodyId]
  );

  return {
    ...parameterSync,
    /** 更新物体参数 */
    updateBodyParameter,
  };
}

/**
 * useParameterChangeListener Hook
 *
 * 监听后端状态更新，触发回调函数
 */
export function useParameterChangeListener(
  callback: ParameterChangeListener,
  enabled: boolean = true
) {
  const wsRef = useRef<ReturnType<typeof getWebSocketService> | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    wsRef.current = getWebSocketService();

    // 订阅状态更新消息
    unsubscribeRef.current = wsRef.current.on(
      MessageType.STATE_UPDATE,
      (message) => {
        // 从状态更新中提取参数信息
        const params: ParameterConfig[] = [];

        // 这里可以根据实际的消息结构提取参数
        // 示例：假设消息包含参数更新信息
        if ('parameters' in message.payload) {
          const parameters = message.payload.parameters as Array<{
            name: string;
            value: any;
            type: string;
            body_id?: string;
          }>;

          parameters.forEach((p) => {
            params.push({
              name: p.name,
              value: p.value,
              type: p.type as ParameterConfig['type'],
              bodyId: p.body_id,
            });
          });
        }

        if (params.length > 0) {
          callback(params);
        }
      }
    );

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [enabled, callback]);
}
