/**
 * PropertiesPanel - 参数编辑面板组件
 *
 * 用于编辑选中物体的参数，包括变换、物理属性和外观
 */

import React, { useState, useEffect } from 'react';
import { SceneObject, Transform, PhysicsProperties, ObjectType } from '@/hooks/useSceneEditor';
import { Slider } from '@/components/ui/slider';
import './PropertiesPanel.css';

// ============================================================================
// 类型定义
// ============================================================================

export interface PropertiesPanelProps {
  /** 选中的物体 */
  selectedObject: SceneObject | null;
  /** 禁用状态 */
  disabled?: boolean;
  /** 更新物体变换回调 */
  onUpdateTransform: (transform: Partial<Transform>) => void;
  /** 更新物体物理属性回调 */
  onUpdatePhysics: (physics: Partial<PhysicsProperties>) => void;
  /** 更新物体颜色回调 */
  onUpdateColor: (color: string) => void;
  /** 删除物体回调 */
  onDelete: () => void;
  /** 复制物体回调 */
  onDuplicate: () => void;
  /** 切换可见性回调 */
  onToggleVisibility: () => void;
  /** 切换锁定回调 */
  onToggleLock: () => void;
}

// ============================================================================
// TransformSection - 变换属性编辑
// ============================================================================

interface TransformSectionProps {
  transform: Transform;
  disabled: boolean;
  onChange: (transform: Partial<Transform>) => void;
}

const TransformSection: React.FC<TransformSectionProps> = ({ transform, disabled, onChange }) => {
  return (
    <div className="properties-section">
      <h4 className="properties-section-title">变换</h4>

      {/* 位置 */}
      <div className="properties-group">
        <label className="properties-label">位置</label>
        <div className="properties-vector">
          {['x', 'y', 'z'].map((axis, index) => (
            <div key={axis} className="properties-vector-item">
              <span className="properties-vector-label">{axis.toUpperCase()}</span>
              <input
                type="number"
                className="properties-input"
                value={transform.position[index]}
                step={0.1}
                disabled={disabled}
                onChange={(e) => {
                  const newPosition = [...transform.position] as [number, number, number];
                  newPosition[index] = parseFloat(e.target.value) || 0;
                  onChange({ position: newPosition });
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 旋转 */}
      <div className="properties-group">
        <label className="properties-label">旋转（度）</label>
        <div className="properties-vector">
          {['x', 'y', 'z'].map((axis, index) => (
            <div key={axis} className="properties-vector-item">
              <span className="properties-vector-label">{axis.toUpperCase()}</span>
              <input
                type="number"
                className="properties-input"
                value={transform.rotation[index]}
                step={1}
                disabled={disabled}
                onChange={(e) => {
                  const newRotation = [...transform.rotation] as [number, number, number];
                  newRotation[index] = parseFloat(e.target.value) || 0;
                  onChange({ rotation: newRotation });
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 缩放 */}
      <div className="properties-group">
        <label className="properties-label">缩放</label>
        <div className="properties-vector">
          {['x', 'y', 'z'].map((axis, index) => (
            <div key={axis} className="properties-vector-item">
              <span className="properties-vector-label">{axis.toUpperCase()}</span>
              <input
                type="number"
                className="properties-input"
                value={transform.scale[index]}
                step={0.1}
                min={0.1}
                disabled={disabled}
                onChange={(e) => {
                  const newScale = [...transform.scale] as [number, number, number];
                  newScale[index] = Math.max(0.1, parseFloat(e.target.value) || 0.1);
                  onChange({ scale: newScale });
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PhysicsSection - 物理属性编辑
// ============================================================================

interface PhysicsSectionProps {
  physics: PhysicsProperties;
  disabled: boolean;
  onChange: (physics: Partial<PhysicsProperties>) => void;
}

const PhysicsSection: React.FC<PhysicsSectionProps> = ({ physics, disabled, onChange }) => {
  return (
    <div className="properties-section">
      <h4 className="properties-section-title">物理属性</h4>

      {/* 质量 */}
      <div className="properties-group">
        <label className="properties-label">质量 (kg)</label>
        <Slider
          value={physics.mass}
          min={0.1}
          max={100}
          step={0.1}
          unit="kg"
          disabled={disabled}
          onChange={(value) => onChange({ mass: value })}
        />
      </div>

      {/* 弹性系数 */}
      <div className="properties-group">
        <label className="properties-label">弹性系数</label>
        <Slider
          value={physics.restitution}
          min={0}
          max={1}
          step={0.01}
          disabled={disabled}
          onChange={(value) => onChange({ restitution: value })}
        />
      </div>

      {/* 摩擦系数 */}
      <div className="properties-group">
        <label className="properties-label">摩擦系数</label>
        <Slider
          value={physics.friction}
          min={0}
          max={1}
          step={0.01}
          disabled={disabled}
          onChange={(value) => onChange({ friction: value })}
        />
      </div>

      {/* 开关选项 */}
      <div className="properties-toggles">
        <label className="properties-toggle">
          <input
            type="checkbox"
            checked={physics.collisionEnabled}
            disabled={disabled}
            onChange={(e) => onChange({ collisionEnabled: e.target.checked })}
          />
          <span>启用碰撞</span>
        </label>

        <label className="properties-toggle">
          <input
            type="checkbox"
            checked={physics.gravityEnabled}
            disabled={disabled}
            onChange={(e) => onChange({ gravityEnabled: e.target.checked })}
          />
          <span>启用重力</span>
        </label>
      </div>
    </div>
  );
};

// ============================================================================
// AppearanceSection - 外观属性编辑
// ============================================================================

interface AppearanceSectionProps {
  color: string;
  disabled: boolean;
  onChange: (color: string) => void;
}

const AppearanceSection: React.FC<AppearanceSectionProps> = ({ color, disabled, onChange }) => {
  const [customColor, setCustomColor] = useState(color);

  useEffect(() => {
    setCustomColor(color);
  }, [color]);

  const presetColors = [
    '#6366f1', // Indigo
    '#8b5cf6', // Purple
    '#ec4899', // Pink
    '#ef4444', // Red
    '#f59e0b', // Orange
    '#fbbf24', // Yellow
    '#10b981', // Green
    '#06b6d4', // Cyan
    '#3b82f6', // Blue
    '#6b7280', // Gray
    '#1f2937', // Dark Gray
    '#ffffff', // White
  ];

  return (
    <div className="properties-section">
      <h4 className="properties-section-title">外观</h4>

      {/* 预设颜色 */}
      <div className="properties-group">
        <label className="properties-label">预设颜色</label>
        <div className="properties-color-grid">
          {presetColors.map((presetColor) => (
            <button
              key={presetColor}
              className={`properties-color-button ${customColor === presetColor ? 'active' : ''}`}
              disabled={disabled}
              style={{ backgroundColor: presetColor }}
              onClick={() => onChange(presetColor)}
              title={presetColor}
            />
          ))}
        </div>
      </div>

      {/* 自定义颜色 */}
      <div className="properties-group">
        <label className="properties-label">自定义颜色</label>
        <div className="properties-color-picker">
          <input
            type="color"
            value={customColor}
            disabled={disabled}
            onChange={(e) => {
              setCustomColor(e.target.value);
              onChange(e.target.value);
            }}
          />
          <input
            type="text"
            className="properties-input"
            value={customColor}
            disabled={disabled}
            onChange={(e) => {
              setCustomColor(e.target.value);
              onChange(e.target.value);
            }}
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PropertiesPanel 组件
// ============================================================================

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedObject,
  disabled = false,
  onUpdateTransform,
  onUpdatePhysics,
  onUpdateColor,
  onDelete,
  onDuplicate,
  onToggleVisibility,
  onToggleLock,
}) => {
  if (!selectedObject) {
    return (
      <div className="properties-panel empty">
        <div className="properties-empty-icon">📦</div>
        <p>未选择物体</p>
        <p className="properties-empty-hint">点击场景中的物体进行编辑</p>
      </div>
    );
  }

  return (
    <div className="properties-panel">
      {/* 物体信息 */}
      <div className="properties-header">
        <div className="properties-info">
          <span className="properties-icon">
            {selectedObject.type === ObjectType.SPHERE && '⚪'}
            {selectedObject.type === ObjectType.BOX && '⬜'}
            {selectedObject.type === ObjectType.CYLINDER && '🔷'}
            {selectedObject.type === ObjectType.PLANE && '▬'}
            {selectedObject.type === ObjectType.CONE && '🔺'}
            {selectedObject.type === ObjectType.TORUS && '⭕'}
          </span>
          <div className="properties-name">
            <input
              type="text"
              className="properties-name-input"
              value={selectedObject.name}
              disabled={disabled}
              onChange={(_e) => {
                // TODO: 实现物体名称更新功能
              }}
            />
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="properties-actions">
          <button
            className="properties-action-btn"
            disabled={disabled}
            onClick={onToggleVisibility}
            title={selectedObject.isVisible ? '隐藏' : '显示'}
          >
            {selectedObject.isVisible ? '👁️' : '👁️‍🗨️'}
          </button>
          <button
            className="properties-action-btn"
            disabled={disabled}
            onClick={onToggleLock}
            title={selectedObject.isLocked ? '解锁' : '锁定'}
          >
            {selectedObject.isLocked ? '🔒' : '🔓'}
          </button>
          <button
            className="properties-action-btn"
            disabled={disabled}
            onClick={onDuplicate}
            title="复制"
          >
            📋
          </button>
          <button
            className="properties-action-btn danger"
            disabled={disabled}
            onClick={onDelete}
            title="删除"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* 变换属性 */}
      <TransformSection
        transform={selectedObject.transform}
        disabled={disabled || selectedObject.isLocked}
        onChange={onUpdateTransform}
      />

      {/* 物理属性 */}
      <PhysicsSection
        physics={selectedObject.physics}
        disabled={disabled || selectedObject.isLocked}
        onChange={onUpdatePhysics}
      />

      {/* 外观属性 */}
      <AppearanceSection
        color={selectedObject.color}
        disabled={disabled || selectedObject.isLocked}
        onChange={onUpdateColor}
      />
    </div>
  );
};

export default PropertiesPanel;
