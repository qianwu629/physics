import React, { useState, useRef, MouseEvent, ReactNode } from 'react';
import { classNames } from '@/utils/string';

export interface Tab {
  id: string;
  label: string;
  content: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  closable?: boolean;
}

export interface TabsProps {
  tabs: Tab[];
  defaultTabId?: string;
  variant?: 'line' | 'enclosed' | 'soft';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  onChange?: (tabId: string) => void;
  onClose?: (tabId: string) => void;
  dataTestId?: string;
}

/**
 * Tabs 标签页组件
 */
export function Tabs({
  tabs,
  defaultTabId,
  variant = 'line',
  size = 'md',
  className,
  onChange,
  onClose,
  dataTestId = 'tabs',
}: TabsProps) {
  const [activeTabId, setActiveTabId] = useState(() => {
    return defaultTabId || (tabs.length > 0 ? tabs[0].id : '');
  });

  const activeTab = tabs.find((tab) => tab.id === activeTabId);

  const handleTabClick = (tabId: string): void => {
    if (tabId === activeTabId) return;

    const tab = tabs.find((t) => t.id === tabId);
    if (tab && !tab.disabled) {
      setActiveTabId(tabId);
      onChange?.(tabId);
    }
  };

  const handleTabClose = (event: MouseEvent, tabId: string): void => {
    event.stopPropagation();
    onClose?.(tabId);
  };

  const variantStyles: Record<typeof variant, string> = {
    line: 'border-b border-gray-700',
    enclosed: 'bg-gray-800 p-1 rounded-lg',
    soft: 'space-x-2',
  };

  const tabStyles: Record<typeof variant, string> = {
    line: 'border-b-2 border-transparent',
    enclosed: 'rounded-md',
    soft: 'rounded-lg',
  };

  const activeTabStyles: Record<typeof variant, string> = {
    line: 'border-indigo-500 text-indigo-500',
    enclosed: 'bg-indigo-600 text-white shadow',
    soft: 'bg-indigo-600 text-white',
  };

  const sizeStyles: Record<typeof size, string> = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <div data-testid={dataTestId} className={classNames('flex flex-col', className)}>
      {/* 标签头 */}
      <div className={classNames('flex', variantStyles[variant])} role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            data-testid={`${dataTestId}-tab-${tab.id}`}
            onClick={() => handleTabClick(tab.id)}
            disabled={tab.disabled}
            className={classNames(
              'flex items-center gap-2 font-medium transition-colors relative',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-gray-900',
              tabStyles[variant],
              sizeStyles[size],
              activeTabId === tab.id
                ? activeTabStyles[variant]
                : 'text-gray-400 hover:text-white hover:bg-gray-700',
              tab.disabled && 'opacity-50 cursor-not-allowed',
            )}
            role="tab"
            aria-selected={activeTabId === tab.id}
            aria-disabled={tab.disabled}
          >
            {tab.icon && <span className="flex-shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>

            {tab.closable && (
              <span
                onClick={(e) => handleTabClose(e, tab.id)}
                className="ml-2 flex-shrink-0 p-0.5 rounded hover:bg-gray-600 transition-colors"
                aria-label="关闭标签"
              >
                ✕
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 标签内容 */}
      <div className="flex-1 overflow-auto" role="tabpanel">
        {activeTab ? activeTab.content : null}
      </div>
    </div>
  );
}

/**
 * TabPane 单个标签面板
 */
export interface TabPaneProps {
  tab: Tab;
  active?: boolean;
  onActivate?: () => void;
  onClose?: () => void;
}

export function TabPane({ tab, active, onActivate, onClose }: TabPaneProps) {
  return (
    <div
      className={classNames(
        'p-4',
        active ? 'block' : 'hidden',
      )}
      role="tabpanel"
      aria-labelledby={`tab-${tab.id}`}
    >
      {tab.content}
    </div>
  );
}
