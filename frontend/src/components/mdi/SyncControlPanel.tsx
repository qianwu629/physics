/**
 * SyncControlPanel - 多场景同步控制面板组件
 *
 * 提供多场景同步控制的可视化界面
 */

import React from 'react';
import { useMultiSceneSync, SyncEventType } from '@/hooks/useMultiSceneSync';
import { SceneWindow } from '@/hooks/useMDIManager';
import './SyncControlPanel.css';

// ============================================================================
// 类型定义
// ============================================================================

export interface SyncControlPanelProps {
  /** 场景窗口列表 */
  windows: SceneWindow[];
  /** 面板类名 */
  className?: string;
  /** 面板样式 */
  style?: React.CSSProperties;
}

// ============================================================================
// 辅助组件
// ============================================================================

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, label, description }) => {
  return (
    <div className="sync-toggle">
      <div className="sync-toggle-info">
        <span className="sync-toggle-label">{label}</span>
        {description && <span className="sync-toggle-description">{description}</span>}
      </div>
      <label className="sync-toggle-switch">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="sync-toggle-slider"></span>
      </label>
    </div>
  );
};

interface MasterSelectorProps {
  windows: SceneWindow[];
  masterWindowId: string | null;
  onSelect: (windowId: string) => void;
}

const MasterSelector: React.FC<MasterSelectorProps> = ({ windows, masterWindowId, onSelect }) => {
  const visibleWindows = windows.filter((w) => w.isVisible);

  return (
    <div className="master-selector">
      <label className="master-selector-label">主窗口（同步源）</label>
      <select
        className="master-selector-select"
        value={masterWindowId || ''}
        onChange={(e) => e.target.value && onSelect(e.target.value)}
      >
        <option value="">无主窗口（所有窗口可同步）</option>
        {visibleWindows.map((window) => (
          <option key={window.id} value={window.id}>
            {window.title}
          </option>
        ))}
      </select>
    </div>
  );
};

// ============================================================================
// SyncControlPanel 组件
// ============================================================================

export const SyncControlPanel: React.FC<SyncControlPanelProps> = ({
  windows,
  className = '',
  style,
}) => {
  const {
    syncConfig,
    masterWindowId,
    updateSyncConfig,
    setMasterWindow,
    addEventListener,
  } = useMultiSceneSync(windows, {
    syncPlayback: false,
    syncTimeStep: false,
    syncParameters: false,
  });

  const [eventLog, setEventLog] = React<Array<{ type: string; time: string; data: any }>>([]);

  // 监听同步事件
  React.useEffect(() => {
    const unsubscribe = addEventListener((event) => {
      setEventLog((prev) => [
        {
          type: event.type,
          time: new Date(event.timestamp).toLocaleTimeString(),
          data: event.data,
        },
        ...prev,
      ].slice(0, 50)); // 保留最近 50 条事件
    });

    return unsubscribe;
  }, [addEventListener]);

  const visibleWindows = windows.filter((w) => w.isVisible);
  const syncEnabled = visibleWindows.length > 1;

  return (
    <div className={`sync-control-panel ${className}`} style={style}>
      <div className="sync-panel-header">
        <h3 className="sync-panel-title">多场景同步控制</h3>
        <div className="sync-panel-status">
          {syncEnabled ? (
            <span className="sync-status enabled">✓ {visibleWindows.length} 个窗口</span>
          ) : (
            <span className="sync-status disabled">需要至少 2 个窗口</span>
          )}
        </div>
      </div>

      <div className="sync-panel-content">
        {/* 同步选项 */}
        <div className="sync-section">
          <h4 className="sync-section-title">同步选项</h4>

          <ToggleSwitch
            checked={syncConfig.syncPlayback}
            onChange={(checked) => updateSyncConfig({ syncPlayback: checked })}
            label="同步播放状态"
            description="所有窗口同步播放/暂停和当前时间"
          />

          <ToggleSwitch
            checked={syncConfig.syncTimeStep}
            onChange={(checked) => updateSyncConfig({ syncTimeStep: checked })}
            label="同步时间步长"
            description="所有窗口使用相同的时间步长"
          />

          <ToggleSwitch
            checked={syncConfig.syncParameters}
            onChange={(checked) => updateSyncConfig({ syncParameters: checked })}
            label="同步参数变化"
            description="参数变化同步到所有窗口"
          />
        </div>

        {/* 主窗口选择 */}
        <div className="sync-section">
          <h4 className="sync-section-title">主窗口设置</h4>
          <MasterSelector
            windows={windows}
            masterWindowId={masterWindowId}
            onSelect={setMasterWindow}
          />
          <p className="sync-section-hint">
            主窗口是同步操作的源，只有主窗口的操作会同步到其他窗口
          </p>
        </div>

        {/* 同步状态 */}
        <div className="sync-section">
          <h4 className="sync-section-title">同步状态</h4>
          <div className="sync-status-grid">
            <div className="sync-status-item">
              <span className="sync-status-label">播放同步</span>
              <span className={`sync-status-value ${syncConfig.syncPlayback ? 'active' : 'inactive'}`}>
                {syncConfig.syncPlayback ? '已启用' : '已禁用'}
              </span>
            </div>
            <div className="sync-status-item">
              <span className="sync-status-label">步长同步</span>
              <span className={`sync-status-value ${syncConfig.syncTimeStep ? 'active' : 'inactive'}`}>
                {syncConfig.syncTimeStep ? '已启用' : '已禁用'}
              </span>
            </div>
            <div className="sync-status-item">
              <span className="sync-status-label">参数同步</span>
              <span className={`sync-status-value ${syncConfig.syncParameters ? 'active' : 'inactive'}`}>
                {syncConfig.syncParameters ? '已启用' : '已禁用'}
              </span>
            </div>
            <div className="sync-status-item">
              <span className="sync-status-label">主窗口</span>
              <span className="sync-status-value">
                {masterWindowId
                  ? windows.find((w) => w.id === masterWindowId)?.title || '未知'
                  : '未设置'}
              </span>
            </div>
          </div>
        </div>

        {/* 事件日志 */}
        <div className="sync-section">
          <div className="sync-section-header">
            <h4 className="sync-section-title">事件日志</h4>
            <button
              className="sync-section-action"
              onClick={() => setEventLog([])}
            >
              清空
            </button>
          </div>
          <div className="sync-event-log">
            {eventLog.length === 0 ? (
              <div className="sync-event-empty">暂无同步事件</div>
            ) : (
              <div className="sync-event-list">
                {eventLog.map((event, index) => (
                  <div key={index} className="sync-event-item">
                    <span className="sync-event-time">{event.time}</span>
                    <span className="sync-event-type">{event.type}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SyncControlPanel;
