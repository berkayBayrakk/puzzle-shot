export type GridSize = 3 | 5 | 10;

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
  | { kind: 'procedural' }
  | { kind: 'image'; uri: string };

export interface PuzzlePiece {
  readonly id: string;
  readonly index: number;
  readonly row: number;
  readonly col: number;
  readonly edges: PieceEdges;
}

export interface BoardMetrics {
  readonly boardSize: number;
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
  readonly source: PuzzleSource;
  readonly gridSize: GridSize;
  readonly sessionId: number;
  readonly fallbackNotice?: string;
}
