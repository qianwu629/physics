/**
 * RecordingTimeline - 录制时间线组件
 *
 * 可视化录制的关键帧和回放进度:
 * - 关键帧标记
 * - 回放进度指示器
 * - 时间刻度
 * - 可交互的时间轴
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Keyframe, PlaybackState } from '@/hooks/useSceneRecorder';

// ============================================================================
// 类型定义
// ============================================================================

export interface RecordingTimelineProps {
  /** 关键帧列表 */
  keyframes: Keyframe[];
  /** 回放状态 */
  playbackState: PlaybackState;
  /** 是否显示关键帧标记 */
  showKeyframeMarkers?: boolean;
  /** 是否显示时间刻度 */
  showTimeLabels?: boolean;
  /** 跳转回调 */
  onSeek?: (time: number) => void;
  /** 关键帧点击回调 */
  onKeyframeClick?: (keyframe: Keyframe) => void;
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
  if (seconds < 1) {
    return `${Math.round(seconds * 1000)}ms`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins > 0) {
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  return `${secs}s`;
};

// ============================================================================
// RecordingTimeline 组件
// ============================================================================

export const RecordingTimeline: React.FC<RecordingTimelineProps> = ({
  keyframes,
  playbackState,
  showKeyframeMarkers = true,
  showTimeLabels = true,
  onSeek,
  onKeyframeClick,
  className = '',
  style,
}) => {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);
  const [hoverKeyframe, setHoverKeyframe] = useState<Keyframe | null>(null);

  // 计算时间轴位置
  const getPositionFromTime = useCallback((time: number): number => {
    if (playbackState.duration === 0) return 0;
    return (time / playbackState.duration) * 100;
  }, [playbackState.duration]);

  // 计算时间从位置
  const getTimeFromPosition = useCallback((position: number): number => {
    return (position / 100) * playbackState.duration;
  }, [playbackState.duration]);

  // 处理时间轴点击
  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current || !onSeek) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const progress = Math.max(0, Math.min(1, x / rect.width));
    const time = progress * playbackState.duration;

    onSeek(time);
  };

  // 处理鼠标移动
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const progress = Math.max(0, Math.min(1, x / rect.width));
    setHoverPosition(progress);

    // 查找最近的关键帧
    const threshold = 5; // 像素阈值
    const closestKeyframe = keyframes.find((kf) => {
      const kfPosition = getPositionFromTime(kf.timestamp);
      const kfX = (kfPosition / 100) * rect.width;
      return Math.abs(x - kfX) < threshold;
    });

    setHoverKeyframe(closestKeyframe || null);
  };

  // 处理鼠标离开
  const handleMouseLeave = () => {
    setHoverPosition(null);
    setHoverKeyframe(null);
  };

  // 处理关键帧点击
  const handleKeyframeClick = (keyframe: Keyframe, e: React.MouseEvent) => {
    e.stopPropagation();
    onKeyframeClick?.(keyframe);
  };

  // 生成时间刻度
  const generateTimeLabels = useCallback(() => {
    if (playbackState.duration === 0 || !showTimeLabels) return [];

    const labels: Array<{ time: number; position: number; label: string }> = [];
    const interval = playbackState.duration > 60 ? 10 : playbackState.duration > 10 ? 5 : 1;

    for (let time = 0; time <= playbackState.duration; time += interval) {
      labels.push({
        time,
        position: getPositionFromTime(time),
        label: formatTime(time),
      });
    }

    return labels;
  }, [playbackState.duration, showTimeLabels, getPositionFromTime]);

  const timeLabels = generateTimeLabels();

  return (
    <div
      className={`recording-timeline ${className}`}
      style={style}
    >
      {/* 时间刻度 */}
      {showTimeLabels && timeLabels.length > 0 && (
        <div className="flex justify-between text-xs text-gray-500 mb-1 px-1">
          {timeLabels.map((label) => (
            <span key={label.time} className="whitespace-nowrap">
              {label.label}
            </span>
          ))}
        </div>
      )}

      {/* 时间轴容器 */}
      <div
        ref={timelineRef}
        className="relative h-8 bg-white/5 rounded-lg cursor-pointer select-none"
        onClick={handleTimelineClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* 背景网格 */}
        <div className="absolute inset-0 flex items-center">
          {Array.from({ length: 10 }, (_, i) => (
            <div
              key={i}
              className="flex-1 h-full border-r border-white/5 first:border-l"
            />
          ))}
        </div>

        {/* 回放进度条 */}
        <div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary-600 to-primary-500 rounded-lg transition-all duration-75"
          style={{ width: `${playbackState.progress * 100}%` }}
        />

        {/* 关键帧标记 */}
        {showKeyframeMarkers && keyframes.map((keyframe) => {
          const position = getPositionFromTime(keyframe.timestamp);
          const isHovered = hoverKeyframe?.id === keyframe.id;

          return (
            <div
              key={keyframe.id}
              className="absolute top-0 w-2 h-2 -ml-1 rounded-full transition-all duration-150 cursor-pointer hover:scale-150"
              style={{
                left: `${position}%`,
                top: '50%',
                transform: 'translate(-50%, -50%)',
                backgroundColor: isHovered ? '#6366f1' : 'rgba(99, 102, 241, 0.5)',
                transform: `translate(-50%, -50%) scale(${isHovered ? 1.5 : 1})`,
              }}
              onClick={(e) => handleKeyframeClick(keyframe, e)}
              title={`关键帧: ${formatTime(keyframe.timestamp)}`}
            />
          );
        })}

        {/* 悬停指示器 */}
        {hoverPosition !== null && (
          <div
            className="absolute top-0 bottom-0 w-px bg-white/30 pointer-events-none"
            style={{ left: `${hoverPosition}%` }}
          >
            {/* 时间提示 */}
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-gray-800 text-white text-xs rounded whitespace-nowrap">
              {formatTime(getTimeFromPosition(hoverPosition))}
            </div>
          </div>
        )}

        {/* 播放头 */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none transition-all duration-75"
          style={{ left: `${playbackState.progress * 100}%` }}
        >
          {/* 播放头三角形 */}
          <div
            className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-white"
          />
        </div>
      </div>

      {/* 关键帧信息提示 */}
      {hoverKeyframe && (
        <div className="mt-2 p-2 bg-white/5 rounded-lg text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-gray-400">关键帧</span>
            <span className="text-white font-mono">{formatTime(hoverKeyframe.timestamp)}</span>
          </div>
          <div className="text-gray-500">
            {Object.keys(hoverKeyframe.objectStates).length} 个物体
          </div>
        </div>
      )}

      {/* 统计信息 */}
      <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
        <div>关键帧: {keyframes.length}</div>
        <div>时长: {formatTime(playbackState.duration)}</div>
      </div>
    </div>
  );
};

export default RecordingTimeline;
