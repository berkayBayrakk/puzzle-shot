import { useSyncExternalStore } from 'react';
import type { GameSession, GridSize, PuzzleSource } from '../types/puzzle';

let currentSession: GameSession = {
  source: { kind: 'procedural' },
  gridSize: 5,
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

export function startGameSession(params: {
  source: PuzzleSource;
  gridSize: GridSize;
  fallbackNotice?: string;
}): GameSession {
  currentSession = {
    source: params.source,
    gridSize: params.gridSize,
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
