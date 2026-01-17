/**
 * Switch - 开关组件
 *
 * 用于布尔值切换的开关控件，支持：
 * - 开关切换
 * - 自定义颜色
 * - 禁用状态
 * - 标签显示
 */

import React from 'react';

export interface SwitchProps {
  /** 当前状态 */
  checked: boolean;
  /** 状态变化回调 */
  onChange: (checked: boolean) => void;
  /** 开关标签 */
  label?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 主题颜色 */
  color?: 'primary' | 'success' | 'warning' | 'error';
  /** 尺寸 */
  size?: 'sm' | 'md' | 'lg';
  /** 额外的 CSS 类名 */
  className?: string;
  /** 开关打开时的文本 */
  checkedText?: string;
  /** 开关关闭时的文本 */
  uncheckedText?: string;
}

/**
 * Switch 开关组件
 */
export function Switch({
  checked,
  onChange,
  label,
  disabled = false,
  color = 'primary',
  size = 'md',
  className = '',
  checkedText,
  uncheckedText,
}: SwitchProps) {
  // 颜色映射
  const colorClasses = {
    primary: {
      checked: 'bg-primary-500',
      thumb: 'bg-white',
    },
    success: {
      checked: 'bg-success-500',
      thumb: 'bg-white',
    },
    warning: {
      checked: 'bg-warning-500',
      thumb: 'bg-white',
    },
    error: {
      checked: 'bg-error-500',
      thumb: 'bg-white',
    },
  };

  // 尺寸映射
  const sizeClasses = {
    sm: {
      track: 'w-10 h-5',
      thumb: 'w-4 h-4',
      translate: 'translate-x-5',
    },
    md: {
      track: 'w-12 h-6',
      thumb: 'w-5 h-5',
      translate: 'translate-x-6',
    },
    lg: {
      track: 'w-14 h-7',
      thumb: 'w-6 h-6',
      translate: 'translate-x-7',
    },
  };

  const colors = colorClasses[color];
  const sizes = sizeClasses[size];

  const handleClick = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <div className={`flex items-center gap-3 ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}>
      {/* 开关 */}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-disabled={disabled}
        onClick={handleClick}
        onKeyPress={handleKeyPress}
        disabled={disabled}
        className={`
          relative inline-flex flex-shrink-0 rounded-full
          border-2 border-transparent
          transition-colors duration-200 ease-in-out
          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-gray-900
          ${sizes.track}
          ${checked ? colors.checked : 'bg-gray-600'}
        `}
        tabIndex={disabled ? -1 : 0}
      >
        {/* 滑块 */}
        <span
          aria-hidden="true"
          className={`
            ${sizes.thumb}
            ${colors.thumb}
            rounded-full shadow-lg
            transform transition-transform duration-200 ease-in-out
            pointer-events-none
            ${checked ? sizes.translate : 'translate-x-0.5'}
          `}
        />

        {/* 文本标签（可选） */}
        {checkedText || uncheckedText ? (
          <span className="sr-only">{checked ? checkedText : uncheckedText}</span>
        ) : null}
      </button>

      {/* 标签 */}
      {label && (
        <span
          className={`text-sm select-none ${
            disabled ? 'text-white/40' : 'text-white/70'
          }`}
        >
          {label}
        </span>
      )}

      {/* 状态文本（可选） */}
      {(checkedText || uncheckedText) && (
        <span className="text-xs text-white/50 select-none">
          {checked ? (checkedText || '开') : (uncheckedText || '关')}
        </span>
      )}
    </div>
  );
}

/**
 * SwitchGroup - 开关组组件
 * 用于组织多个相关的开关
 */
export interface SwitchGroupProps {
  /** 组标题 */
  title?: string;
  /** 开关配置数组 */
  switches: Array<{
    key: string;
    label: string;
    checked: boolean;
    disabled?: boolean;
    checkedText?: string;
    uncheckedText?: string;
  }>;
  /** 状态变化回调 */
  onChange: (key: string, checked: boolean) => void;
  /** 是否禁用所有开关 */
  disabled?: boolean;
  /** 额外的 CSS 类名 */
  className?: string;
}

/**
 * SwitchGroup 开关组组件
 */
export function SwitchGroup({
  title,
  switches,
  onChange,
  disabled = false,
  className = '',
}: SwitchGroupProps) {
  return (
    <div className={`space-y-3 ${className}`}>
      {title && (
        <h3 className="text-sm font-medium text-white select-none">{title}</h3>
      )}
      {switches.map((sw) => (
        <Switch
          key={sw.key}
          label={sw.label}
          checked={sw.checked}
          disabled={disabled || sw.disabled}
          checkedText={sw.checkedText}
          uncheckedText={sw.uncheckedText}
          onChange={(checked) => onChange(sw.key, checked)}
        />
      ))}
    </div>
  );
}
