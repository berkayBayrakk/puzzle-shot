import { useSyncExternalStore } from 'react';
import {
  getCampaignLevelGrid,
  getThemeLevelCount,
} from '../constants/levelConfig';
import { getLevelPuzzleSource } from '../constants/levelImages';
import type { GameSession, GridSize, PuzzleSource } from '../types/puzzle';

const initialLevelGrid = getCampaignLevelGrid(1, 1);

let currentSession: GameSession = {
  mode: 'campaign',
  themeId: 1,
  levelId: 1,
  cols: initialLevelGrid.cols,
  rows: initialLevelGrid.rows,
  source: getLevelPuzzleSource(1, 1),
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
 * Seçilen alt Campaign teması ve seviyesi için statik ızgara boyutuyla oyun başlatır.
 */
export function startCampaignLevel(
  themeId: number,
  levelId: number
): GameSession {
  const maxLevels = Math.max(1, getThemeLevelCount(themeId));
  const clampedLevel = Math.max(1, Math.min(maxLevels, Math.floor(levelId)));
  const grid = getCampaignLevelGrid(themeId, clampedLevel);

  currentSession = {
    mode: 'campaign',
    themeId,
    levelId: clampedLevel,
    cols: grid.cols,
    rows: grid.rows,
    source: getLevelPuzzleSource(themeId, clampedLevel),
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
