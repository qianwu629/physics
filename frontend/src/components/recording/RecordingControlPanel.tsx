/**
 * RecordingControlPanel - 录制控制面板组件
 *
 * 提供场景录制的控制功能:
 * - 开始/暂停/停止录制
 * - 录制状态显示
 * - 录制配置
 * - 导出/保存录制
 */

import React, { useState, useRef } from 'react';
import { RecordingStatus, RecordingConfig } from '@/hooks/useSceneRecorder';

// ============================================================================
// 类型定义
// ============================================================================

export interface RecordingControlPanelProps {
  /** 录制状态 */
  status: RecordingStatus;
  /** 关键帧数量 */
  keyframeCount: number;
  /** 录制时长（秒） */
  duration: number;
  /** 开始录制回调 */
  onStartRecording: (name?: string, config?: Partial<RecordingConfig>) => void;
  /** 暂停录制回调 */
  onPauseRecording: () => void;
  /** 恢复录制回调 */
  onResumeRecording: () => void;
  /** 停止录制回调 */
  onStopRecording: () => void;
  /** 导出录制回调 */
  onExportRecording?: () => string;
  /** 保存录制回调 */
  onSaveRecording?: (name: string) => void;
  /** 清空录制回调 */
  onClearRecording?: () => void;
  /** 样式类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

// ============================================================================
// RecordingControlPanel 组件
// ============================================================================

export const RecordingControlPanel: React.FC<RecordingControlPanelProps> = ({
  status,
  keyframeCount,
  duration,
  onStartRecording,
  onPauseRecording,
  onResumeRecording,
  onStopRecording,
  onExportRecording,
  onSaveRecording,
  onClearRecording,
  className = '',
  style,
}) => {
  const [showConfig, setShowConfig] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [recordingName, setRecordingName] = useState('');
  const [sampleInterval, setSampleInterval] = useState(100);
  const [recordVelocity, setRecordVelocity] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 格式化时间显示
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  // 开始录制
  const handleStartRecording = () => {
    onStartRecording(recordingName || undefined, {
      sampleInterval,
      recordVelocity,
    });
    setRecordingName('');
  };

  // 导出录制
  const handleExportRecording = () => {
    if (onExportRecording) {
      try {
        const jsonData = onExportRecording();
        const blob = new Blob([jsonData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `recording_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (error) {
        console.error('导出失败:', error);
      }
    }
  };

  // 保存录制
  const handleSaveRecording = () => {
    if (onSaveRecording && recordingName) {
      onSaveRecording(recordingName);
      setRecordingName('');
      setShowSaveDialog(false);
    }
  };

  // 状态指示器
  const StatusIndicator = () => {
    switch (status) {
      case RecordingStatus.RECORDING:
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-error-500/20 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-error-500 animate-pulse" />
            <span className="text-sm text-error-400 font-medium">录制中</span>
          </div>
        );
      case RecordingStatus.PAUSED:
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-warning-500/20 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-warning-500" />
            <span className="text-sm text-warning-400 font-medium">已暂停</span>
          </div>
        );
      case RecordingStatus.PLAYING:
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-success-500/20 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-success-500 animate-pulse-slow" />
            <span className="text-sm text-success-400 font-medium">回放中</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-500/20 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-gray-500" />
            <span className="text-sm text-gray-400">空闲</span>
          </div>
        );
    }
  };

  // 录制控制按钮
  const RecordingControls = () => {
    if (status === RecordingStatus.IDLE || status === RecordingStatus.STOPPED) {
      return (
        <button
          onClick={handleStartRecording}
          className="px-4 py-2 bg-error-500 hover:bg-error-600 text-white rounded-lg transition-colors duration-200 flex items-center gap-2"
          title="开始录制"
        >
          <span className="text-lg">●</span>
          <span className="font-medium">开始录制</span>
        </button>
      );
    }

    if (status === RecordingStatus.RECORDING) {
      return (
        <div className="flex items-center gap-2">
          <button
            onClick={onPauseRecording}
            className="px-3 py-2 bg-warning-500 hover:bg-warning-600 text-white rounded-lg transition-colors duration-200 flex items-center gap-2"
            title="暂停录制"
          >
            <span className="text-lg">⏸</span>
            <span>暂停</span>
          </button>
          <button
            onClick={onStopRecording}
            className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors duration-200 flex items-center gap-2"
            title="停止录制"
          >
            <span className="text-lg">⏹</span>
            <span>停止</span>
          </button>
        </div>
      );
    }

    if (status === RecordingStatus.PAUSED) {
      return (
        <div className="flex items-center gap-2">
          <button
            onClick={onResumeRecording}
            className="px-3 py-2 bg-success-500 hover:bg-success-600 text-white rounded-lg transition-colors duration-200 flex items-center gap-2"
            title="恢复录制"
          >
            <span className="text-lg">▶</span>
            <span>继续</span>
          </button>
          <button
            onClick={onStopRecording}
            className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors duration-200 flex items-center gap-2"
            title="停止录制"
          >
            <span className="text-lg">⏹</span>
            <span>停止</span>
          </button>
        </div>
      );
    }

    return null;
  };

  // 录制统计信息
  const RecordingStats = () => {
    if (status === RecordingStatus.IDLE) {
      return null;
    }

    return (
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-400">时长:</span>
          <span className="text-white font-mono">{formatTime(duration)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-400">关键帧:</span>
          <span className="text-white font-mono">{keyframeCount}</span>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`recording-control-panel ${className}`}
      style={style}
    >
      {/* 主控制栏 */}
      <div className="flex items-center justify-between gap-4">
        {/* 左侧：状态和控制 */}
        <div className="flex items-center gap-4">
          <StatusIndicator />
          <RecordingControls />
        </div>

        {/* 中间：统计信息 */}
        <RecordingStats />

        {/* 右侧：操作按钮 */}
        <div className="flex items-center gap-2">
          {/* 配置按钮 */}
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors duration-200"
            title="录制配置"
            disabled={status !== RecordingStatus.IDLE}
          >
            <span className="text-lg">⚙️</span>
          </button>

          {/* 保存按钮 */}
          {onSaveRecording && (status === RecordingStatus.IDLE || status === RecordingStatus.STOPPED) && (
            <button
              onClick={() => setShowSaveDialog(true)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors duration-200"
              title="保存录制"
            >
              <span className="text-lg">💾</span>
            </button>
          )}

          {/* 导出按钮 */}
          {onExportRecording && (status === RecordingStatus.IDLE || status === RecordingStatus.STOPPED) && (
            <button
              onClick={handleExportRecording}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors duration-200"
              title="导出录制"
            >
              <span className="text-lg">📤</span>
            </button>
          )}

          {/* 清空按钮 */}
          {onClearRecording && (status === RecordingStatus.IDLE || status === RecordingStatus.STOPPED) && (
            <button
              onClick={onClearRecording}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors duration-200 text-error-400"
              title="清空录制"
            >
              <span className="text-lg">🗑️</span>
            </button>
          )}
        </div>
      </div>

      {/* 配置面板 */}
      {showConfig && (
        <div className="mt-4 p-4 bg-white/5 rounded-lg space-y-4">
          <h3 className="text-sm font-medium text-white">录制配置</h3>

          {/* 录制名称 */}
          <div className="space-y-2">
            <label className="text-sm text-gray-400">录制名称</label>
            <input
              type="text"
              value={recordingName}
              onChange={(e) => setRecordingName(e.target.value)}
              placeholder="输入录制名称..."
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-primary-500"
            />
          </div>

          {/* 采样间隔 */}
          <div className="space-y-2">
            <label className="text-sm text-gray-400">
              采样间隔: {sampleInterval}ms
            </label>
            <input
              type="range"
              min="16"
              max="1000"
              step="16"
              value={sampleInterval}
              onChange={(e) => setSampleInterval(parseInt(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>16ms (60 FPS)</span>
              <span>1000ms (1 FPS)</span>
            </div>
          </div>

          {/* 录制速度 */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="record-velocity"
              checked={recordVelocity}
              onChange={(e) => setRecordVelocity(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <label htmlFor="record-velocity" className="text-sm text-gray-400">
              录制速度数据
            </label>
          </div>
        </div>
      )}

      {/* 保存对话框 */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-96 max-w-full">
            <h3 className="text-lg font-medium text-white mb-4">保存录制</h3>
            <input
              type="text"
              value={recordingName}
              onChange={(e) => setRecordingName(e.target.value)}
              placeholder="输入录制名称..."
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-primary-500 mb-4"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setShowSaveDialog(false);
                  setRecordingName('');
                }}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSaveRecording}
                disabled={!recordingName}
                className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecordingControlPanel;

// 导出 RecordingStatus
export { RecordingStatus };
