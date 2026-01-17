/**
 * Slider - 滑块组件
 *
 * 用于数值调节的滑块控件，支持：
 * - 滑块拖动
 * - 数值输入
 * - 单位显示
 * - 禁用状态
 * - 自定义显示格式
 */

import React, { useState, useEffect } from 'react';
import './Slider.css';

export interface SliderProps {
  /** 滑块标签 */
  label?: string;
  /** 当前值 */
  value: number;
  /** 最小值 */
  min: number;
  /** 最大值 */
  max: number;
  /** 步长 */
  step: number;
  /** 单位 */
  unit?: string;
  /** 自定义值显示格式 */
  displayValue?: (value: number) => string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 值变化回调 */
  onChange: (value: number) => void;
  /** 是否显示数值输入框 */
  showInput?: boolean;
  /** 是否显示范围标签 */
  showRangeLabels?: boolean;
  /** 额外的 CSS 类名 */
  className?: string;
}

/**
 * Slider 滑块组件
 */
export function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  displayValue,
  disabled = false,
  onChange,
  showInput = true,
  showRangeLabels = true,
  className = '',
}: SliderProps) {
  const [inputValue, setInputValue] = useState(value.toString());

  // 同步外部值到输入框
  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  // 处理滑块变化
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value);
    onChange(newValue);
    setInputValue(newValue.toString());
  };

  // 处理输入框变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    const newValue = parseFloat(e.target.value);
    if (!isNaN(newValue) && newValue >= min && newValue <= max) {
      onChange(newValue);
    }
  };

  // 处理输入框失焦
  const handleInputBlur = () => {
    const newValue = parseFloat(inputValue);
    if (isNaN(newValue)) {
      setInputValue(value.toString());
    } else if (newValue < min) {
      onChange(min);
      setInputValue(min.toString());
    } else if (newValue > max) {
      onChange(max);
      setInputValue(max.toString());
    }
  };

  // 格式化显示值
  const formatValue = (val: number) => {
    return displayValue ? displayValue(val) : val.toString();
  };

  return (
    <div className={`space-y-2 ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className}`}>
      {/* 标签和输入框 */}
      {(label || showInput) && (
        <div className="flex items-center justify-between">
          {label && (
            <label className="text-sm text-white/70 select-none">{label}</label>
          )}
          {showInput && (
            <input
              type="number"
              value={inputValue}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              min={min}
              max={max}
              step={step}
              disabled={disabled}
              className="w-24 px-2 py-1 text-sm bg-white/10 border border-white/20 rounded text-white text-center focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:opacity-50 transition-colors"
            />
          )}
        </div>
      )}

      {/* 滑块 */}
      <div className="relative">
        <input
          type="range"
          value={value}
          onChange={handleSliderChange}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          className="slider-field w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-primary-500/50"
          style={{
            background: `linear-gradient(to right, #6366f1 0%, #6366f1 ${((value - min) / (max - min)) * 100}%, rgba(255,255,255,0.1) ${((value - min) / (max - min)) * 100}%, rgba(255,255,255,0.1) 100%)`,
          }}
        />

        {/* 当前值指示器 */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-primary-500 rounded-full shadow-lg pointer-events-none transition-all"
          style={{
            left: `calc(${((value - min) / (max - min)) * 100}% - 8px)`,
          }}
        />
      </div>

      {/* 范围标签 */}
      {showRangeLabels && (
        <div className="flex items-center justify-between text-xs text-white/50 select-none">
          <span>{formatValue(min)}</span>
          {unit && (
            <span className="text-white/70">
              {displayValue ? `${formatValue(value)}${unit}` : `${value}${unit}`}
            </span>
          )}
          <span>{formatValue(max)}</span>
        </div>
      )}
    </div>
  );
}

/**
 * SliderGroup - 滑块组组件
 * 用于组织多个相关的滑块
 */
export interface SliderGroupProps {
  /** 组标题 */
  title?: string;
  /** 滑块配置数组 */
  sliders: Array<{
    key: string;
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit?: string;
    displayValue?: (value: number) => string;
    disabled?: boolean;
  }>;
  /** 值变化回调 */
  onChange: (key: string, value: number) => void;
  /** 是否禁用所有滑块 */
  disabled?: boolean;
  /** 额外的 CSS 类名 */
  className?: string;
}

/**
 * SliderGroup 滑块组组件
 */
export function SliderGroup({
  title,
  sliders,
  onChange,
  disabled = false,
  className = '',
}: SliderGroupProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {title && (
        <h3 className="text-sm font-medium text-white select-none">{title}</h3>
      )}
      {sliders.map((slider) => (
        <Slider
          key={slider.key}
          label={slider.label}
          value={slider.value}
          min={slider.min}
          max={slider.max}
          step={slider.step}
          unit={slider.unit}
          displayValue={slider.displayValue}
          disabled={disabled || slider.disabled}
          onChange={(value) => onChange(slider.key, value)}
        />
      ))}
    </div>
  );
}

/**
 * SliderWithReset - 带重置按钮的滑块组件
 */
export interface SliderWithResetProps extends Omit<SliderProps, 'onChange'> {
  /** 默认值 */
  defaultValue: number;
  /** 值变化回调 */
  onChange: (value: number) => void;
  /** 重置按钮文本 */
  resetLabel?: string;
}

/**
 * SliderWithReset 带重置按钮的滑块
 */
export function SliderWithReset({
  defaultValue,
  onChange,
  resetLabel = '重置',
  ...sliderProps
}: SliderWithResetProps) {
  const [value, setValue] = useState(sliderProps.value);

  // 同步外部值
  useEffect(() => {
    setValue(sliderProps.value);
  }, [sliderProps.value]);

  const handleChange = (newValue: number) => {
    setValue(newValue);
    onChange(newValue);
  };

  const handleReset = () => {
    setValue(defaultValue);
    onChange(defaultValue);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        {sliderProps.label && (
          <label className="text-sm text-white/70 select-none">
            {sliderProps.label}
          </label>
        )}
        <button
          onClick={handleReset}
          disabled={sliderProps.disabled}
          className="text-xs text-primary-400 hover:text-primary-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {resetLabel}
        </button>
      </div>
      <Slider
        {...sliderProps}
        label={undefined}
        value={value}
        onChange={handleChange}
      />
    </div>
  );
}
