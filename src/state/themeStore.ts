import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import {
  getThemeColors,
  type AppThemeColors,
  type ThemeMode,
} from '../constants/theme';

const THEME_STORAGE_KEY = 'puzzle_shot_theme_mode_v1';

/** Varsayılan tema: Açık ton (light). */
let currentMode: ThemeMode = 'light';

const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ThemeMode {
  return currentMode;
}

export async function hydrateThemeMode(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      if (saved !== currentMode) {
        currentMode = saved;
        emitChange();
      }
    }
  } catch {
    // Depolama erişilemezse varsayılan açık tonla devam edilir.
  }
}

export function setThemeMode(mode: ThemeMode): void {
  if (mode === currentMode) return;
  currentMode = mode;
  emitChange();
  void AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(() => {});
}

export function useTheme(): {
  mode: ThemeMode;
  isDark: boolean;
  colors: AppThemeColors;
  setThemeMode: (mode: ThemeMode) => void;
} {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return {
    mode,
    isDark: mode === 'dark',
    colors: getThemeColors(mode),
    setThemeMode,
  };
}
