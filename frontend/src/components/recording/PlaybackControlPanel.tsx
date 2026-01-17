/**
 * PlaybackControlPanel - 回放控制面板组件
 *
 * 提供场景回放的控制功能:
 * - 播放/暂停/停止
 * - 时间轴拖动
 * - 播放速度调节
 * - 循环模式切换
 */

import React, { useState, useRef, useEffect } from 'react';
import { PlaybackState } from '@/hooks/useSceneRecorder';

// ============================================================================
// 类型定义
// ============================================================================

export interface PlaybackControlPanelProps {
  /** 回放状态 */
  playbackState: PlaybackState;
  /** 开始播放回调 */
  onPlay?: () => void;
  /** 暂停播放回调 */
  onPause?: () => void;
  /** 停止播放回调 */
  onStop?: () => void;
  /** 跳转到指定时间回调 */
  onSeek?: (time: number) => void;
  /** 设置播放速度回调 */
  onSetSpeed?: (speed: number) => void;
  /** 切换循环模式回调 */
  onToggleLoop?: () => void;
  /** 样式类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 格式化时间显示
 */
const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
};

// ============================================================================
// PlaybackControlPanel 组件
// ============================================================================

export const PlaybackControlPanel: React.FC<PlaybackControlPanelProps> = ({
  playbackState,
  onPlay,
  onPause,
  onStop,
  onSeek,
  onSetSpeed,
  onToggleLoop,
  className = '',
  style,
}) => {
  const [showSpeedControl, setShowSpeedControl] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; progress: number } | null>(null);

  // 预设播放速度
  const speedPresets = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

  // 处理滑块拖动
  const handleSliderMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!sliderRef.current) return;

    const rect = sliderRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const progress = Math.max(0, Math.min(1, x / rect.width));

    dragStartRef.current = { x: e.clientX, progress };
    setIsDragging(true);

    onSeek?.(progress * playbackState.duration);

    // 添加全局事件监听
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging || !sliderRef.current || !dragStartRef.current) return;

    const rect = sliderRef.current.getBoundingClientRect();
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaProgress = deltaX / rect.width;
    const newProgress = Math.max(0, Math.min(1, dragStartRef.current.progress + deltaProgress));

    onSeek?.(newProgress * playbackState.duration);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;

    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  // 清理事件监听
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // 播放/暂停按钮
  const PlayPauseButton = () => {
    if (playbackState.isPlaying) {
      return (
        <button
          onClick={onPause}
          className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-lg transition-colors duration-200"
          title="暂停"
        >
          <span className="text-lg">⏸</span>
        </button>
      );
    }

    return (
      <button
        onClick={onPlay}
        className="w-10 h-10 flex items-center justify-center bg-primary-500 hover:bg-primary-600 rounded-lg transition-colors duration-200"
        title="播放"
      >
        <span className="text-lg">▶</span>
      </button>
    );
  };

  return (
    <div
      className={`playback-control-panel ${className}`}
      style={style}
    >
      <div className="flex items-center gap-4">
        {/* 播放控制按钮 */}
        <div className="flex items-center gap-2">
          <PlayPauseButton />
          <button
            onClick={onStop}
            className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-lg transition-colors duration-200"
            title="停止"
          >
            <span className="text-lg">⏹</span>
          </button>
        </div>

        {/* 时间显示 */}
        <div className="flex items-center gap-2 text-sm font-mono">
          <span className="text-gray-400">{formatTime(playbackState.currentTime)}</span>
          <span className="text-gray-600">/</span>
          <span className="text-gray-400">{formatTime(playbackState.duration)}</span>
        </div>

        {/* 时间轴滑块 */}
        <div
          ref={sliderRef}
          className="flex-1 h-2 bg-white/10 rounded-full cursor-pointer relative group"
          onMouseDown={handleSliderMouseDown}
        >
          {/* 进度条 */}
          <div
            className="absolute top-0 left-0 h-full bg-primary-500 rounded-full transition-all duration-75"
            style={{ width: `${playbackState.progress * 100}%` }}
          />

          {/* 滑块 */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg transition-all duration-75 ${
              isDragging ? 'scale-125' : 'scale-0 group-hover:scale-100'
            }`}
            style={{ left: `${playbackState.progress * 100}%`, transform: 'translate(-50%, -50%)' }}
          />

          {/* 时间提示 */}
          {isDragging && (
            <div
              className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap"
              style={{ left: `${playbackState.progress * 100}%` }}
            >
              {formatTime(playbackState.currentTime)}
            </div>
          )}
        </div>

        {/* 播放速度控制 */}
        <div className="relative">
          <button
            onClick={() => setShowSpeedControl(!showSpeedControl)}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors duration-200 text-sm font-mono"
            title="播放速度"
          >
            {playbackState.speed}x
          </button>

          {showSpeedControl && (
            <div className="absolute bottom-full right-0 mb-2 p-2 bg-gray-800 rounded-lg shadow-xl min-w-[120px]">
              <div className="text-xs text-gray-400 mb-2 px-2">播放速度</div>
              <div className="space-y-1">
                {speedPresets.map((speed) => (
                  <button
                    key={speed}
                    onClick={() => {
                      onSetSpeed?.(speed);
                      setShowSpeedControl(false);
                    }}
                    className={`w-full px-3 py-1.5 rounded text-sm transition-colors ${
                      playbackState.speed === speed
                        ? 'bg-primary-500 text-white'
                        : 'bg-white/5 hover:bg-white/10 text-gray-300'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 循环按钮 */}
        <button
          onClick={onToggleLoop}
          className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors duration-200 ${
            playbackState.loop
              ? 'bg-primary-500/30 text-primary-400'
              : 'bg-white/10 hover:bg-white/20 text-gray-400'
          }`}
          title={playbackState.loop ? '循环播放: 开' : '循环播放: 关'}
        >
          <span className="text-lg">🔁</span>
        </button>

        {/* 进度百分比 */}
        <div className="text-sm font-mono text-gray-400 w-12 text-right">
          {Math.round(playbackState.progress * 100)}%
        </div>
      </div>
    </div>
  );
};

export default PlaybackControlPanel;
