import type { ImageRequireSource } from 'react-native';

export type GameMode = 'campaign' | 'custom';

export type GridSize = 3 | 5 | 10;

export interface GridDimensions {
  readonly cols: number;
  readonly rows: number;
}

export interface CampaignLevelConfig extends GridDimensions {
  readonly point: number;
}

/**
 * Seviye Modu (Campaign) sabit ızgara yapısı:
 * Enlem 3 (3 sütun / yatay) × Boylam 6 (6 satır / dikey) = 18 parça (1:2 dikey oran).
 */
export const CAMPAIGN_GRID: GridDimensions = {
  cols: 3,
  rows: 6,
} as const;

/**
 * Klasik yapboz kenar tipi:
 *  0  = Flat (Düz dış çerçeve kenarı)
 * +1  = Tab (Dışa doğru yuvarlak başlı çıkıntı)
 * -1  = Blank (İçe doğru oyulmuş yuva)
 */
export type EdgeType = -1 | 0 | 1;

export interface PieceEdges {
  readonly top: EdgeType;
  readonly right: EdgeType;
  readonly bottom: EdgeType;
  readonly left: EdgeType;
}

export interface DifficultyOption {
  size: GridSize;
  label: string;
  pieceCount: number;
  description: string;
  accentColor: string;
}

export const DIFFICULTY_OPTIONS: readonly DifficultyOption[] = [
  {
    size: 3,
    label: 'Kolay',
    pieceCount: 9,
    description: '3×3 · Hızlı başlangıç',
    accentColor: '#10B981',
  },
  {
    size: 5,
    label: 'Orta',
    pieceCount: 25,
    description: '5×5 · Dengeli meydan okuma',
    accentColor: '#6366F1',
  },
  {
    size: 10,
    label: 'Zor',
    pieceCount: 100,
    description: '10×10 · Usta seviye (Zoom destekli)',
    accentColor: '#F59E0B',
  },
] as const;

export type PuzzleSource =
  | { kind: 'procedural'; seed?: number }
  | { kind: 'image'; uri: string }
  | { kind: 'asset'; asset: ImageRequireSource };

export interface PuzzlePiece {
  readonly id: string;
  readonly index: number;
  readonly row: number;
  readonly col: number;
  readonly edges: PieceEdges;
}

/**
 * Tahta üzerinde serbestçe duran veya birbirine kenetlenmiş parça grubu.
 * Gruptaki her (row, col) parçasının temel hücresi:
 *   x = offsetX + col * tileSize
 *   y = offsetY + row * tileSize
 * koordinatında çizilir. offsetX === 0 && offsetY === 0 && isLocked === true
 * olduğunda grup tahtanın doğru hedef çerçevesine kilitlenmiş olur.
 */
export interface BoardCluster {
  readonly id: string;
  readonly pieces: readonly PuzzlePiece[];
  readonly offsetX: number;
  readonly offsetY: number;
  readonly isLocked: boolean;
  readonly zOrder: number;
}

export interface BoardMetrics {
  readonly workspaceWidth: number;
  readonly workspaceHeight: number;
  readonly boardWidth: number;
  readonly boardHeight: number;
  readonly frameOriginX: number;
  readonly frameOriginY: number;
  readonly tileSize: number;
  readonly pageX: number;
  readonly pageY: number;
}

export interface BoardTransform {
  readonly scale: number;
  readonly translateX: number;
  readonly translateY: number;
}

export interface SnapResult {
  readonly snapped: boolean;
  readonly distance: number;
  readonly threshold: number;
  readonly localX: number;
  readonly localY: number;
}

export interface GameSession {
  readonly mode: GameMode;
  readonly themeId?: number;
  readonly levelId?: number;
  readonly cols: number;
  readonly rows: number;
  readonly source: PuzzleSource;
  readonly sessionId: number;
  readonly fallbackNotice?: string;
}

export interface ThemeProgress {
  readonly unlockedUpTo: number;
  readonly completedLevels: readonly number[];
}

export interface LevelProgressState {
  readonly points: number;
  readonly unlockedThemes: readonly number[];
  readonly byTheme: Readonly<Record<number, ThemeProgress>>;
  readonly isHydrated: boolean;
}
