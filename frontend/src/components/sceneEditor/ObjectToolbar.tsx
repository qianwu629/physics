/**
 * ObjectToolbar - 物体创建工具栏组件
 *
 * 提供快速创建不同类型物体的工具栏
 */

import React from 'react';
import { ObjectType, EditMode } from '@/hooks/useSceneEditor';
import './ObjectToolbar.css';

// ============================================================================
// 类型定义
// ============================================================================

export interface ObjectToolbarProps {
  /** 当前编辑模式 */
  editMode: EditMode;
  /** 要创建的物体类型 */
  createObjectType: ObjectType;
  /** 禁用状态 */
  disabled?: boolean;
  /** 编辑模式变化回调 */
  onEditModeChange: (mode: EditMode) => void;
  /** 创建物体类型变化回调 */
  onCreateObjectTypeChange: (type: ObjectType) => void;
}

// ============================================================================
// 物体类型配置
// ============================================================================

const OBJECT_TYPES: Array<{
  type: ObjectType;
  label: string;
  icon: string;
  description: string;
}> = [
  { type: ObjectType.SPHERE, label: '球体', icon: '⚪', description: '创建球体' },
  { type: ObjectType.BOX, label: '立方体', icon: '⬜', description: '创建立方体' },
  { type: ObjectType.CYLINDER, label: '圆柱体', icon: '🔷', description: '创建圆柱体' },
  { type: ObjectType.PLANE, label: '平面', icon: '▬', description: '创建平面' },
  { type: ObjectType.CONE, label: '圆锥体', icon: '🔺', description: '创建圆锥体' },
  { type: ObjectType.TORUS, label: '圆环', icon: '⭕', description: '创建圆环' },
];

const EDIT_MODES: Array<{
  mode: EditMode;
  label: string;
  icon: string;
  description: string;
}> = [
  { mode: EditMode.SELECT, label: '选择', icon: '👆', description: '选择物体' },
  { mode: EditMode.CREATE, label: '创建', icon: '➕', description: '创建物体' },
  { mode: EditMode.TRANSLATE, label: '平移', icon: '✥', description: '平移物体' },
  { mode: EditMode.ROTATE, label: '旋转', icon: '🔄', description: '旋转物体' },
  { mode: EditMode.SCALE, label: '缩放', icon: '⤢', description: '缩放物体' },
];

// ============================================================================
// ObjectToolbar 组件
// ============================================================================

export const ObjectToolbar: React.FC<ObjectToolbarProps> = ({
  editMode,
  createObjectType,
  disabled = false,
  onEditModeChange,
  onCreateObjectTypeChange,
}) => {
  return (
    <div className="object-toolbar">
      {/* 编辑模式 */}
      <div className="toolbar-section">
        <div className="toolbar-label">编辑模式</div>
        <div className="toolbar-buttons">
          {EDIT_MODES.map((item) => (
            <button
              key={item.mode}
              className={`toolbar-button ${editMode === item.mode ? 'active' : ''}`}
              disabled={disabled}
              onClick={() => onEditModeChange(item.mode)}
              title={item.description}
            >
              <span className="toolbar-icon">{item.icon}</span>
              <span className="toolbar-text">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 物体类型 */}
      <div className="toolbar-section">
        <div className="toolbar-label">物体类型</div>
        <div className="toolbar-buttons">
          {OBJECT_TYPES.map((item) => (
            <button
              key={item.type}
              className={`toolbar-button ${createObjectType === item.type ? 'active' : ''}`}
              disabled={disabled}
              onClick={() => onCreateObjectTypeChange(item.type)}
              title={item.description}
            >
              <span className="toolbar-icon">{item.icon}</span>
              <span className="toolbar-text">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 提示信息 */}
      <div className="toolbar-hint">
        {editMode === EditMode.SELECT && '点击选择物体'}
        {editMode === EditMode.CREATE && `点击创建${OBJECT_TYPES.find(t => t.type === createObjectType)?.label}`}
        {editMode === EditMode.TRANSLATE && '拖拽平移物体'}
        {editMode === EditMode.ROTATE && '拖拽旋转物体'}
        {editMode === EditMode.SCALE && '拖拽缩放物体'}
      </div>
    </div>
  );
};

export default ObjectToolbar;
