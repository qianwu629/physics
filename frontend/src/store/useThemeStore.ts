import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'deep-space' | 'clean-lab' | 'ice-protocol';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'deep-space',
      setTheme: (theme) => {
        // Update DOM attribute for CSS variables
        document.documentElement.setAttribute('data-theme', theme);
        set({ theme });
      },
    }),
    {
      name: 'physis-theme-storage',
      onRehydrateStorage: () => (state) => {
        if (state) {
          document.documentElement.setAttribute('data-theme', state.theme);
        }
      },
    }
  )
);
