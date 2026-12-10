import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import {
  CAMPAIGN_THEMES,
  getCampaignLevelConfig,
  getCampaignThemeById,
  getThemeLevelCount,
} from '../constants/levelConfig';
import type { LevelProgressState, ThemeProgress } from '../types/puzzle';

const STORAGE_KEY = 'puzzle_shot_campaign_progress_v4';

interface PersistedCampaignData {
  points: number;
  unlockedThemes: number[];
  byTheme: Record<string, { unlockedUpTo: number; completedLevels: number[] }>;
}

const DEFAULT_THEME_PROGRESS: ThemeProgress = {
  unlockedUpTo: 1,
  completedLevels: [],
};

function createInitialByTheme(): Record<number, ThemeProgress> {
  const map: Record<number, ThemeProgress> = {};
  for (const theme of CAMPAIGN_THEMES) {
    map[theme.id] = { unlockedUpTo: 1, completedLevels: [] };
  }
  return map;
}

function getDefaultUnlockedThemeIds(): number[] {
  return CAMPAIGN_THEMES.filter((t) => t.requiredPoint <= 0).map((t) => t.id);
}

let progressState: LevelProgressState = {
  points: 10,
  unlockedThemes: getDefaultUnlockedThemeIds(),
  byTheme: createInitialByTheme(),
  isHydrated: false,
};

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

function getSnapshot(): LevelProgressState {
  return progressState;
}

export function getThemeProgress(
  state: LevelProgressState,
  themeId: number
): ThemeProgress {
  return state.byTheme[themeId] ?? DEFAULT_THEME_PROGRESS;
}

export function isThemeUnlocked(
  state: LevelProgressState,
  themeId: number
): boolean {
  const meta = getCampaignThemeById(themeId);
  if (meta && meta.requiredPoint <= 0) {
    return true;
  }
  return state.unlockedThemes.includes(themeId);
}

/**
 * Belirli bir tema içindeki seviye tamamlandığında o temanın ilerlemesini günceller.
 * Bölüm ilk kez tamamlandıysa `rewardPoint` kadar yıldız puanı ekler.
 */
export function applyLevelCompletion(
  state: LevelProgressState,
  themeId: number,
  levelId: number,
  rewardPoint: number
): { state: LevelProgressState; earnedPoints: number } {
  const maxLevels = Math.max(1, getThemeLevelCount(themeId));
  const validLevel = Math.max(1, Math.min(maxLevels, Math.floor(levelId)));
  const prevTheme = getThemeProgress(state, themeId);

  const alreadyCompleted = prevTheme.completedLevels.includes(validLevel);
  const completedSet = new Set(prevTheme.completedLevels);
  completedSet.add(validLevel);
  const completedLevels = Array.from(completedSet).sort((a, b) => a - b);

  const unlockedUpTo = Math.min(
    maxLevels,
    Math.max(prevTheme.unlockedUpTo, validLevel + 1)
  );

  const earnedPoints = alreadyCompleted ? 0 : Math.max(0, Math.floor(rewardPoint));

  return {
    earnedPoints,
    state: {
      ...state,
      points: state.points + earnedPoints,
      byTheme: {
        ...state.byTheme,
        [themeId]: {
          unlockedUpTo,
          completedLevels,
        },
      },
    },
  };
}

/**
 * Kilitli bir temayı gerekli yıldız puanını harcayarak kalıcı olarak açar.
 */
export function applyUnlockTheme(
  state: LevelProgressState,
  themeId: number,
  requiredPoint: number
): { state: LevelProgressState; unlocked: boolean } {
  if (requiredPoint <= 0 || state.unlockedThemes.includes(themeId)) {
    return { state, unlocked: true };
  }
  if (state.points < requiredPoint) {
    return { state, unlocked: false };
  }
  return {
    unlocked: true,
    state: {
      ...state,
      points: state.points - requiredPoint,
      unlockedThemes: [...state.unlockedThemes, themeId],
    },
  };
}

/**
 * Serbest mod fotoğraf ekleme gibi işlemler için yıldız puanı harcar.
 */
export function applySpendPoints(
  state: LevelProgressState,
  cost: number
): { state: LevelProgressState; spent: boolean } {
  const safeCost = Math.max(0, Math.floor(cost));
  if (safeCost === 0) return { state, spent: true };
  if (state.points < safeCost) {
    return { state, spent: false };
  }
  return {
    spent: true,
    state: {
      ...state,
      points: state.points - safeCost,
    },
  };
}

async function persistProgress(state: LevelProgressState): Promise<void> {
  const byThemeObj: PersistedCampaignData['byTheme'] = {};
  for (const [key, val] of Object.entries(state.byTheme)) {
    byThemeObj[key] = {
      unlockedUpTo: val.unlockedUpTo,
      completedLevels: [...val.completedLevels],
    };
  }
  const payload: PersistedCampaignData = {
    points: state.points,
    unlockedThemes: [...state.unlockedThemes],
    byTheme: byThemeObj,
  };
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Depolama erişilemezse bellek içi ilerleme devam eder.
  }
}

export async function hydrateLevelProgress(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedCampaignData>;
      const nextByTheme = createInitialByTheme();

      for (const theme of CAMPAIGN_THEMES) {
        const entry = parsed.byTheme?.[String(theme.id)];
        if (!entry) continue;
        const maxLevels = Math.max(1, getThemeLevelCount(theme.id));

        const unlockedUpTo =
          typeof entry.unlockedUpTo === 'number' && entry.unlockedUpTo >= 1
            ? Math.min(maxLevels, Math.floor(entry.unlockedUpTo))
            : 1;

        const completedLevels = Array.isArray(entry.completedLevels)
          ? Array.from(
              new Set(
                entry.completedLevels.filter(
                  (n): n is number =>
                    typeof n === 'number' && n >= 1 && n <= maxLevels
                )
              )
            ).sort((a, b) => a - b)
          : [];

        nextByTheme[theme.id] = { unlockedUpTo, completedLevels };
      }

      const defaultUnlocked = getDefaultUnlockedThemeIds();
      const savedUnlocked = Array.isArray(parsed.unlockedThemes)
        ? parsed.unlockedThemes.filter((n): n is number => typeof n === 'number')
        : [];
      const unlockedThemes = Array.from(
        new Set([...defaultUnlocked, ...savedUnlocked])
      );

      const points =
        typeof parsed.points === 'number' && parsed.points >= 0
          ? Math.floor(parsed.points)
          : 0;

      progressState = {
        points,
        unlockedThemes,
        byTheme: nextByTheme,
        isHydrated: true,
      };
      emitChange();
      return;
    }
  } catch {
    // Bozuk veri durumunda varsayılan başlangıç durumu korunur.
  }

  progressState = {
    ...progressState,
    isHydrated: true,
  };
  emitChange();
}

export function recordLevelCompletion(
  themeId: number,
  levelId: number
): number {
  const { point } = getCampaignLevelConfig(themeId, levelId);
  const result = applyLevelCompletion(progressState, themeId, levelId, point);
  progressState = result.state;
  emitChange();
  void persistProgress(progressState);
  return result.earnedPoints;
}

export function unlockCampaignTheme(themeId: number): boolean {
  const meta = getCampaignThemeById(themeId);
  const requiredPoint = meta?.requiredPoint ?? 0;
  const result = applyUnlockTheme(progressState, themeId, requiredPoint);
  if (!result.unlocked) {
    return false;
  }
  progressState = result.state;
  emitChange();
  void persistProgress(progressState);
  return true;
}

export function spendPoints(cost: number): boolean {
  const result = applySpendPoints(progressState, cost);
  if (!result.spent) {
    return false;
  }
  progressState = result.state;
  emitChange();
  void persistProgress(progressState);
  return true;
}

/**
 * Ödüllü reklam izleme gibi kaynaklardan oyuncuya yıldız ekler ve kalıcı kaydeder.
 */
export function addPoints(amount: number): number {
  const safeAmount = Math.max(0, Math.floor(amount));
  if (safeAmount === 0) return progressState.points;
  progressState = {
    ...progressState,
    points: progressState.points + safeAmount,
  };
  emitChange();
  void persistProgress(progressState);
  return progressState.points;
}

export function useLevelProgress(): LevelProgressState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
