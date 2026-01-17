import React from 'react';
import { useThemeStore, Theme } from '@/store/useThemeStore';

const THEMES: { id: Theme; name: string; icon: string }[] = [
  { id: 'deep-space', name: 'Deep Space', icon: '🌌' },
  { id: 'clean-lab', name: 'Clean Lab', icon: '🔬' },
  { id: 'ice-protocol', name: 'Ice Protocol', icon: '❄️' },
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useThemeStore();

  return (
    <div className="flex items-center bg-skin-text/5 p-1 rounded-lg border border-skin-border/10 backdrop-blur-md">
      {THEMES.map((t) => (
        <button
          key={t.id}
          onClick={() => setTheme(t.id)}
          className={`
            relative px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200
            flex items-center gap-1.5
            ${
              theme === t.id
                ? 'bg-skin-primary text-white shadow-sm'
                : 'text-skin-muted hover:text-skin-text hover:bg-skin-text/5'
            }
          `}
          title={`Switch to ${t.name} theme`}
        >
          <span>{t.icon}</span>
          <span className="hidden sm:inline">{t.name}</span>
        </button>
      ))}
    </div>
  );
}
