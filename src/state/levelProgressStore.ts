import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { TOTAL_CAMPAIGN_LEVELS } from '../constants/levelImages';
import type { LevelProgressState } from '../types/puzzle';

const STORAGE_KEY = 'puzzle_shot_campaign_progress_v1';

interface PersistedProgressPayload {
  unlockedUpTo: number;
  completedLevels: number[];
}

const DEFAULT_PROGRESS: LevelProgressState = {
  unlockedUpTo: 1,
  completedLevels: [],
  isHydrated: false,
};

let progressState: LevelProgressState = DEFAULT_PROGRESS;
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

/**
 * Saf (pure) ilerleme güncelleme fonksiyonu:
 * - Tamamlanan seviyeyi listeye ekler (tekrarsız, sıralı),
 * - Bir sonraki seviyeyi (100 sınırını aşmadan) açar.
 */
export function applyLevelCompletion(
  state: LevelProgressState,
  levelId: number
): LevelProgressState {
  const validLevel = Math.max(
    1,
    Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(levelId))
  );
  const completedSet = new Set(state.completedLevels);
  completedSet.add(validLevel);
  const completedLevels = Array.from(completedSet).sort((a, b) => a - b);

  const nextUnlocked = Math.min(
    TOTAL_CAMPAIGN_LEVELS,
    Math.max(state.unlockedUpTo, validLevel + 1)
  );

  return {
    ...state,
    unlockedUpTo: nextUnlocked,
    completedLevels,
  };
}

async function persistProgress(state: LevelProgressState): Promise<void> {
  const payload: PersistedProgressPayload = {
    unlockedUpTo: state.unlockedUpTo,
    completedLevels: [...state.completedLevels],
  };
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Depolama geçici olarak erişilemezse oyun akışı kesintiye uğramaz.
  }
}

/**
 * Uygulama açılışında kayıtlı seviye ilerlemesini cihaz hafızasından yükler.
 */
export async function hydrateLevelProgress(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedProgressPayload>;
      const unlockedUpTo =
        typeof parsed.unlockedUpTo === 'number' && parsed.unlockedUpTo >= 1
          ? Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(parsed.unlockedUpTo))
          : 1;

      const completedLevels = Array.isArray(parsed.completedLevels)
        ? Array.from(
            new Set(
              parsed.completedLevels.filter(
                (n): n is number =>
                  typeof n === 'number' && n >= 1 && n <= TOTAL_CAMPAIGN_LEVELS
              )
            )
          ).sort((a, b) => a - b)
        : [];

      progressState = {
        unlockedUpTo,
        completedLevels,
        isHydrated: true,
      };
      emitChange();
      return;
    }
  } catch {
    // Bozuk veri veya depolama hatasında varsayılan (Seviye 1 açık) durumla devam et.
  }

  progressState = {
    ...progressState,
    isHydrated: true,
  };
  emitChange();
}

/**
 * Bir Campaign seviyesi tamamlandığında çağrılır:
 * bellekte anında günceller ve AsyncStorage'a kalıcı yazar.
 */
export function recordLevelCompletion(levelId: number): LevelProgressState {
  progressState = applyLevelCompletion(progressState, levelId);
  emitChange();
  void persistProgress(progressState);
  return progressState;
}

export function useLevelProgress(): LevelProgressState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
