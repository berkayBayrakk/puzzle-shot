import { useSyncExternalStore } from 'react';
import { getCampaignLevelGrid } from '../constants/levelConfig';
import {
  getLevelPuzzleSource,
  TOTAL_CAMPAIGN_LEVELS,
} from '../constants/levelImages';
import type { GameSession, GridSize, PuzzleSource } from '../types/puzzle';

const initialLevelGrid = getCampaignLevelGrid(1);

let currentSession: GameSession = {
  mode: 'campaign',
  levelId: 1,
  cols: initialLevelGrid.cols,
  rows: initialLevelGrid.rows,
  source: getLevelPuzzleSource(1),
  sessionId: 1,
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

function getSnapshot(): GameSession {
  return currentSession;
}

/**
 * Seviye Modu (Campaign) için `levelConfig.ts` içinde tanımlı statik ızgara boyutuyla
 * oyun oturumu başlatır.
 */
export function startCampaignLevel(levelId: number): GameSession {
  const clampedLevel = Math.max(
    1,
    Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(levelId))
  );
  const grid = getCampaignLevelGrid(clampedLevel);
  currentSession = {
    mode: 'campaign',
    levelId: clampedLevel,
    cols: grid.cols,
    rows: grid.rows,
    source: getLevelPuzzleSource(clampedLevel),
    sessionId: currentSession.sessionId + 1,
  };
  emitChange();
  return currentSession;
}

/**
 * Serbest Mod (Custom Puzzle) için seçilen NxN kare oyun oturumu başlatır.
 */
export function startCustomGame(params: {
  source: PuzzleSource;
  gridSize: GridSize;
  fallbackNotice?: string;
}): GameSession {
  currentSession = {
    mode: 'custom',
    cols: params.gridSize,
    rows: params.gridSize,
    source: params.source,
    sessionId: currentSession.sessionId + 1,
    fallbackNotice: params.fallbackNotice,
  };
  emitChange();
  return currentSession;
}

export function clearFallbackNotice(): void {
  if (!currentSession.fallbackNotice) return;
  currentSession = {
    ...currentSession,
    fallbackNotice: undefined,
  };
  emitChange();
}

export function restartCurrentSession(): GameSession {
  currentSession = {
    ...currentSession,
    sessionId: currentSession.sessionId + 1,
    fallbackNotice: undefined,
  };
  emitChange();
  return currentSession;
}

export function useGameSession(): GameSession {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
