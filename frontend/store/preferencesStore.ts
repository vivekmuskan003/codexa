import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Preferences {
  sidebarCollapsed: boolean;
  theme: 'dark' | 'light' | 'system';
  editorFontSize: number;
  editorFontFamily: string;
  defaultLanguage: string;
  defaultTestFramework: string;
  defaultSqlDialect: string;
}

interface PreferencesStore extends Preferences {
  setSidebarCollapsed: (v: boolean) => void;
  setTheme: (v: 'dark' | 'light' | 'system') => void;
  setEditorFontSize: (v: number) => void;
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
}

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      theme: 'dark',
      editorFontSize: 14,
      editorFontFamily: 'JetBrains Mono',
      defaultLanguage: 'javascript',
      defaultTestFramework: 'jest',
      defaultSqlDialect: 'postgresql',
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      setTheme: (v) => set({ theme: v }),
      setEditorFontSize: (v) => set({ editorFontSize: v }),
      setPreference: (key, value) => set({ [key]: value }),
    }),
    { name: 'codexa-prefs' }
  )
);
