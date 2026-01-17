/**
 * Switch 开关组件使用示例
 *
 * 展示 Switch 组件的各种使用方式
 */

import React, { useState } from 'react';
import { Switch, SwitchGroup } from '@/components/ui/switch';

/**
 * 示例 1: 基础开关
 * 展示开关的基本用法
 */
export function BasicSwitchExample() {
  const [enabled, setEnabled] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);

  return (
    <div className="w-full max-w-md p-6 space-y-6 bg-gray-900/50 rounded-lg">
      <h2 className="text-xl font-bold text-white mb-4">基础开关示例</h2>

      <Switch
        label="启用功能"
        checked={enabled}
        onChange={setEnabled}
      />

      <Switch
        label="显示网格"
        checked={showGrid}
        onChange={setShowGrid}
      />

      <Switch
        label="自动播放"
        checked={autoPlay}
        onChange={setAutoPlay}
      />

      {/* 状态显示 */}
      <div className="p-4 bg-white/5 rounded-lg space-y-2 text-sm text-white/80">
        <div>启用功能: {enabled ? '开' : '关'}</div>
        <div>显示网格: {showGrid ? '开' : '关'}</div>
        <div>自动播放: {autoPlay ? '开' : '关'}</div>
      </div>
    </div>
  );
}

/**
 * 示例 2: 不同颜色
 * 展示不同主题颜色的开关
 */
export function ColorSwitchExample() {
  const [primary, setPrimary] = useState(true);
  const [success, setSuccess] = useState(false);
  const [warning, setWarning] = useState(false);
  const [error, setError] = useState(false);

  return (
    <div className="w-full max-w-md p-6 space-y-6 bg-gray-900/50 rounded-lg">
      <h2 className="text-xl font-bold text-white mb-4">不同颜色示例</h2>

      <Switch
        label="主要色（Primary）"
        checked={primary}
        onChange={setPrimary}
        color="primary"
      />

      <Switch
        label="成功色（Success）"
        checked={success}
        onChange={setSuccess}
        color="success"
      />

      <Switch
        label="警告色（Warning）"
        checked={warning}
        onChange={setWarning}
        color="warning"
      />

      <Switch
        label="错误色（Error）"
        checked={error}
        onChange={setError}
        color="error"
      />
    </div>
  );
}

/**
 * 示例 3: 不同尺寸
 * 展示不同尺寸的开关
 */
export function SizeSwitchExample() {
  const [small, setSmall] = useState(false);
  const [medium, setMedium] = useState(true);
  const [large, setLarge] = useState(false);

  return (
    <div className="w-full max-w-md p-6 space-y-6 bg-gray-900/50 rounded-lg">
      <h2 className="text-xl font-bold text-white mb-4">不同尺寸示例</h2>

      <Switch
        label="小尺寸（Small）"
        checked={small}
        onChange={setSmall}
        size="sm"
      />

      <Switch
        label="中等尺寸（Medium）"
        checked={medium}
        onChange={setMedium}
        size="md"
      />

      <Switch
        label="大尺寸（Large）"
        checked={large}
        onChange={setLarge}
        size="lg"
      />
    </div>
  );
}

/**
 * 示例 4: 带状态文本
 * 展示带状态文本的开关
 */
export function SwitchWithTextExample() {
  const [online, setOnline] = useState(true);
  const [notification, setNotification] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  return (
    <div className="w-full max-w-md p-6 space-y-6 bg-gray-900/50 rounded-lg">
      <h2 className="text-xl font-bold text-white mb-4">带状态文本示例</h2>

      <Switch
        label="在线状态"
        checked={online}
        onChange={setOnline}
        checkedText="在线"
        uncheckedText="离线"
        color="success"
      />

      <Switch
        label="通知"
        checked={notification}
        onChange={setNotification}
        checkedText="已开启"
        uncheckedText="已关闭"
        color="primary"
      />

      <Switch
        label="深色模式"
        checked={darkMode}
        onChange={setDarkMode}
        checkedText="深色"
        uncheckedText="浅色"
        color="warning"
      />
    </div>
  );
}

/**
 * 示例 5: 开关组
 * 展示如何使用 SwitchGroup 组织多个相关开关
 */
export function SwitchGroupExample() {
  const [settings, setSettings] = useState({
    showGrid: true,
    showAxes: true,
    showLabels: false,
    enableShadows: true,
    enableAntialiasing: true,
    enablePostProcessing: false,
  });

  const handleChange = (key: string, checked: boolean) => {
    setSettings((prev) => ({
      ...prev,
      [key]: checked,
    }));
  };

  return (
    <div className="w-full max-w-md p-6 bg-gray-900/50 rounded-lg space-y-6">
      <h2 className="text-xl font-bold text-white mb-4">开关组示例</h2>

      {/* 显示设置 */}
      <SwitchGroup
        title="显示设置"
        switches={[
          {
            key: 'showGrid',
            label: '显示网格',
            checked: settings.showGrid,
          },
          {
            key: 'showAxes',
            label: '显示坐标轴',
            checked: settings.showAxes,
          },
          {
            key: 'showLabels',
            label: '显示标签',
            checked: settings.showLabels,
          },
        ]}
        onChange={handleChange}
      />

      {/* 渲染设置 */}
      <SwitchGroup
        title="渲染设置"
        switches={[
          {
            key: 'enableShadows',
            label: '启用阴影',
            checked: settings.enableShadows,
          },
          {
            key: 'enableAntialiasing',
            label: '抗锯齿',
            checked: settings.enableAntialiasing,
          },
          {
            key: 'enablePostProcessing',
            label: '后处理效果',
            checked: settings.enablePostProcessing,
          },
        ]}
        onChange={handleChange}
      />

      {/* 状态显示 */}
      <div className="p-4 bg-white/5 rounded-lg">
        <pre className="text-xs text-white/80 overflow-auto">
          {JSON.stringify(settings, null, 2)}
        </pre>
      </div>
    </div>
  );
}

/**
 * 示例 6: 禁用状态
 * 展示禁用状态的开关
 */
export function DisabledSwitchExample() {
  const [parentEnabled, setParentEnabled] = useState(true);
  const [childEnabled, setChildEnabled] = useState(true);
  const [autoSave, setAutoSave] = useState(false);

  return (
    <div className="w-full max-w-md p-6 space-y-6 bg-gray-900/50 rounded-lg">
      <h2 className="text-xl font-bold text-white mb-4">禁用状态示例</h2>

      {/* 父开关 */}
      <Switch
        label="启用子功能"
        checked={parentEnabled}
        onChange={setParentEnabled}
        color="primary"
      />

      <div className="space-y-3 pl-4 border-l-2 border-white/10">
        {/* 子开关（依赖父开关） */}
        <Switch
          label="子功能 1"
          checked={childEnabled}
          onChange={setChildEnabled}
          disabled={!parentEnabled}
        />

        <Switch
          label="子功能 2"
          checked={autoSave}
          onChange={setAutoSave}
          disabled={!parentEnabled}
        />
      </div>

      {/* 状态显示 */}
      <div className="text-sm text-white/60">
        父功能状态: {parentEnabled ? '启用' : '禁用'}
        {!parentEnabled && '（所有子功能已禁用）'}
      </div>
    </div>
  );
}

/**
 * 示例 7: 3D 场景控制
 * 展示如何在 3D 场景中使用开关控制渲染选项
 */
export function SceneControlExample() {
  const [settings, setSettings] = useState({
    wireframe: false,
    showGrid: true,
    showAxes: true,
    autoRotate: false,
  });

  const handleChange = (key: string, checked: boolean) => {
    setSettings((prev) => ({
      ...prev,
      [key]: checked,
    }));
  };

  return (
    <div className="w-full max-w-md p-6 bg-gray-900/50 rounded-lg space-y-6">
      <h2 className="text-xl font-bold text-white mb-4">3D 场景控制</h2>

      <SwitchGroup
        switches={[
          {
            key: 'wireframe',
            label: '线框模式',
            checked: settings.wireframe,
            checkedText: '线框',
            uncheckedText: '实体',
          },
          {
            key: 'showGrid',
            label: '显示网格',
            checked: settings.showGrid,
          },
          {
            key: 'showAxes',
            label: '显示坐标轴',
            checked: settings.showAxes,
          },
          {
            key: 'autoRotate',
            label: '自动旋转',
            checked: settings.autoRotate,
            checkedText: '开',
            uncheckedText: '关',
          },
        ]}
        onChange={handleChange}
      />

      {/* 说明 */}
      <div className="text-xs text-white/50 p-3 bg-white/5 rounded-lg">
        这些开关可以用来控制 3D 场景的渲染选项和显示设置。
      </div>
    </div>
  );
}
