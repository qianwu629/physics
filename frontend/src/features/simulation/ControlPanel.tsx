import React, { useState, useEffect } from 'react';
import { ObjectSelector } from './ObjectSelector';
import { useSimulationStore } from '@/store/useSimulationStore';
import { getWebSocketService } from '@/services/WebSocketService';
import { MessageType } from '@/negotiate/types';

/**
 * ControlPanel - 仿真控制面板
 *
 * 功能:
 * - 播放/暂停/重置按钮
 * - 时间步长调节
 * - 仿真速度控制
 * - 参数实时调节（通过 WebSocket 发送）
 */

// 示例参数定义（实际应从场景配置获取）
const PARAMETER_DEFS = [
  {
    name: 'mass',
    label: '质量',
    unit: 'kg',
    min: 0.1,
    max: 100,
    step: 0.1,
    default: 1.0,
  },
  {
    name: 'velocity_x',
    label: 'X 轴速度',
    unit: 'm/s',
    min: -50,
    max: 50,
    step: 0.5,
    default: 1.0,
  },
  {
    name: 'gravity',
    label: '重力加速度',
    unit: 'm/s²',
    min: 0,
    max: 20,
    step: 0.1,
    default: 9.81,
  },
];

/**
 * ControlPanel 组件
 */
export function ControlPanel() {
  const {
    isPlaying,
    timeStep,
    playbackSpeed,
    setTimeStep,
    setPlaybackSpeed,
    simulationId,
    sceneConfig,
  } = useSimulationStore();

  const wsService = getWebSocketService();

  // 初始化参数（从场景配置或默认值）
  const [parameters, setParameters] = useState<Record<string, number>>(() => {
    const defaults = PARAMETER_DEFS.reduce((acc, param) => {
      acc[param.name] = sceneConfig[param.name] ?? param.default;
      return acc;
    }, {} as Record<string, number>);
    return defaults;
  });

  // 当场景配置变化时更新参数
  useEffect(() => {
    setParameters((prev) => {
      const updated = { ...prev };
      PARAMETER_DEFS.forEach((param) => {
        if (sceneConfig[param.name] !== undefined) {
          updated[param.name] = sceneConfig[param.name];
        }
      });
      return updated;
    });
  }, [sceneConfig]);

  // 更新参数并发送到后端
  const handleParameterChange = (name: string, value: number) => {
    setParameters((prev) => ({
      ...prev,
      [name]: value,
    }));

    // 发送 CMD_UPDATE_PARAM 消息
    if (simulationId) {
      wsService.send({
        type: MessageType.CMD_UPDATE_PARAM,
        timestamp: Date.now(),
        payload: {
          simulation_id: simulationId,
          param_id: name,
          value: value,
        },
      });
      console.log(`[ControlPanel] 参数更新: ${name} = ${value}`);
    } else {
      console.warn('[ControlPanel] 没有活动仿真，无法更新参数');
    }
  };

  // 重置参数
  const handleResetParameters = () => {
    const defaults = PARAMETER_DEFS.reduce((acc, param) => {
      acc[param.name] = param.default;
      return acc;
    }, {} as Record<string, number>);

    setParameters(defaults);

    // 发送重置后的参数
    Object.entries(defaults).forEach(([name, value]) => {
      handleParameterChange(name, value);
    });
  };

  return (
    <div className="flex flex-col h-full" data-testid="control-panel">
      
      {/* 仿真设置 - Global Settings */}
      <div className="p-3 border-b border-skin-border/10 space-y-4">
        <div className="flex items-center justify-between animate-cascade-in" style={{ animationDelay: '200ms' }}>
           <h3 className="label-text text-skin-primary">全局设置</h3>
           <StatusBadge isPlaying={isPlaying} />
        </div>

        {/* 时间步长 */}
        <div className="animate-cascade-in" style={{ animationDelay: '300ms' }}>
          <ParameterSlider
            label="时间步长"
            value={timeStep}
            min={0.001}
            max={0.1}
            step={0.001}
            unit="s"
            displayValue={(v) => v.toFixed(3)}
            onChange={setTimeStep}
          />
        </div>

        {/* 播放速度 */}
        <div className="animate-cascade-in" style={{ animationDelay: '400ms' }}>
          <ParameterSlider
            label="播放速度"
            value={playbackSpeed}
            min={0.1}
            max={5}
            step={0.1}
            unit="x"
            displayValue={(v) => v.toFixed(1)}
            onChange={setPlaybackSpeed}
          />
        </div>
      </div>

      {/* 参数调节 - Scene Parameters */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        <div className="flex items-center justify-between animate-cascade-in" style={{ animationDelay: '500ms' }}>
          <h3 className="label-text text-skin-primary">场景参数</h3>
          <button
            onClick={handleResetParameters}
            className="text-[10px] text-skin-muted hover:text-skin-text uppercase tracking-wider transition-colors border border-skin-border/20 px-1.5 py-0.5 rounded"
            disabled={!simulationId}
            title={!simulationId ? '需要先启动仿真' : '重置参数到默认值'}
          >
            重置默认
          </button>
        </div>

        {PARAMETER_DEFS.map((param, index) => (
          <div key={param.name} className="animate-cascade-in" style={{ animationDelay: `${600 + index * 100}ms` }}>
            <ParameterSlider
              label={param.label}
              value={parameters[param.name]}
              min={param.min}
              max={param.max}
              step={param.step}
              unit={param.unit}
              disabled={!simulationId}
              onChange={(value) => handleParameterChange(param.name, value)}
            />
          </div>
        ))}

        {!simulationId && (
          <div className="p-4 rounded-xl bg-skin-base/5 border border-skin-border/10 text-center animate-cascade-in" style={{ animationDelay: '700ms' }}>
             <p className="text-xs text-skin-muted">请选择一个场景以配置参数</p>
          </div>
        )}
        
        {/* Object Creator */}
        <div className="pt-4 border-t border-skin-border/10">
           <div className="animate-cascade-in" style={{ animationDelay: `${600 + PARAMETER_DEFS.length * 100}ms` }}>
             <h3 className="label-text text-skin-primary mb-2">物体管理</h3>
             <ObjectSelector baseDelay={600 + PARAMETER_DEFS.length * 100 + 100} />
           </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 状态徽章
 */
function StatusBadge({ isPlaying }: { isPlaying: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
       isPlaying 
       ? 'bg-success-500/10 border-success-500/20 text-success-400' 
       : 'bg-warning-500/10 border-warning-500/20 text-warning-400'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-success-500 animate-pulse' : 'bg-warning-500'}`} />
      <span>
        {isPlaying ? 'Running' : 'Paused'}
      </span>
    </div>
  );
}

/**
 * 参数滑块组件
 */
function ParameterSlider({
  label,
  value,
  min,
  max,
  step,
  unit,
  displayValue,
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  displayValue?: (value: number) => string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  const [inputValue, setInputValue] = useState(value.toString());

  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value);
    onChange(newValue);
    setInputValue(newValue.toString());
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    const newValue = parseFloat(e.target.value);
    if (!isNaN(newValue) && newValue >= min && newValue <= max) {
      onChange(newValue);
    }
  };

  // Calculate percentage for background gradient
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-skin-muted">{label}</label>
        <div className="flex items-center gap-1">
          <input
            type="number"
            value={inputValue}
            onChange={handleInputChange}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            className="w-16 px-1.5 py-0.5 text-xs bg-skin-base/10 border border-skin-border/20 rounded text-right font-mono text-skin-primary focus:outline-none focus:border-skin-primary/50 transition-colors"
          />
          {unit && <span className="text-[10px] text-skin-muted/50 font-mono w-4">{unit}</span>}
        </div>
      </div>

      <div className="relative h-4 flex items-center group">
         <div className="absolute inset-x-0 h-1 bg-skin-base/10 rounded-full overflow-hidden">
            <div 
               className="h-full bg-blue-400 transition-all duration-100" 
               style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
            />
         </div>
         <input
            type="range"
            value={value}
            onChange={handleSliderChange}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
         />
         <div 
            className="absolute h-3 w-3 bg-skin-text rounded-full shadow-lg pointer-events-none transition-all duration-100 group-hover:scale-125 border border-blue-400"
            style={{ left: `${Math.min(100, Math.max(0, percentage))}%`, transform: 'translateX(-50%)' }}
         >
            <div className="absolute inset-0 rounded-full bg-blue-400 opacity-20 animate-ping" />
         </div>
      </div>
    </div>
  );
}
