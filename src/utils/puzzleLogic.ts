import type {
  BoardMetrics,
  BoardTransform,
  GridSize,
  PuzzlePiece,
  SnapResult,
} from '../types/puzzle';
import { generateEdgeMatrix } from './jigsawPath';

/** Snap toleransı: hedef temel ızgara hücre boyutunun %25'i. */
export const SNAP_TOLERANCE_RATIO = 0.25;

/** Tahta yakınlaştırma (Pinch-to-Zoom) sınırları. */
export const MIN_BOARD_SCALE = 1;
export const MAX_BOARD_SCALE = 3.5;

/**
 * Seçilen cols × rows ızgara (örn. Campaign: 3×6 = 18 parça, Custom: 3×3 / 5×5 / 10×10)
 * için birbirine geçmeli (interlocking) kenar matrisine sahip tüm parçaları üretir.
 */
export function createPuzzlePieces(
  cols: number,
  rows: number,
  rng: () => number = Math.random
): PuzzlePiece[] {
  const edgeMatrix = generateEdgeMatrix(cols, rows, rng);
  const total = cols * rows;
  const pieces: PuzzlePiece[] = new Array(total);

  for (let index = 0; index < total; index += 1) {
    const row = Math.floor(index / cols);
    const col = index % cols;
    pieces[index] = {
      id: `${cols}x${rows}-${row}-${col}`,
      index,
      row,
      col,
      edges: edgeMatrix[row][col],
    };
  }

  return pieces;
}

/**
 * Parçaları Fisher-Yates algoritmasıyla karıştırılmış yeni bir dizi olarak döndürür.
 */
export function shufflePieces(
  pieces: readonly PuzzlePiece[],
  rng: () => number = Math.random
): PuzzlePiece[] {
  const result = [...pieces];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

/**
 * Verilen ekran boşluğuna tam sığan ve cols:rows oranını birebir koruyan
 * (örn. 3×6 için 1:2 dikey, N×N için 1:1 kare) tahta ve hücre boyutlarını hesaplar.
 */
export function computeResponsiveBoardSize(
  cols: number,
  rows: number,
  maxWidth: number,
  maxHeight: number
): {
  readonly tileSize: number;
  readonly boardWidth: number;
  readonly boardHeight: number;
} {
  const safeMaxW = Math.max(120, maxWidth);
  const safeMaxH = Math.max(180, maxHeight);
  const tileSize = Math.max(
    18,
    Math.floor(Math.min(safeMaxW / cols, safeMaxH / rows))
  );
  return {
    tileSize,
    boardWidth: tileSize * cols,
    boardHeight: tileSize * rows,
  };
}

/**
 * Yakınlaştırılmış tahtanın tek bir eksendeki (X veya Y) kaydırma mesafesini
 * güvenli sınırlarda tutar.
 */
export function clampBoardTranslation(
  translate: number,
  scale: number,
  axisBoardSize: number
): number {
  'worklet';
  if (scale <= 1 || axisBoardSize <= 0) {
    return 0;
  }
  const maxOffset = ((scale - 1) * axisBoardSize) / 2;
  if (translate > maxOffset) return maxOffset;
  if (translate < -maxOffset) return -maxOffset;
  return translate;
}

/**
 * Yakınlaştırma değerini izin verilen [MIN_BOARD_SCALE, MAX_BOARD_SCALE] aralığına sabitler.
 */
export function clampBoardScale(scale: number): number {
  'worklet';
  if (scale < MIN_BOARD_SCALE) return MIN_BOARD_SCALE;
  if (scale > MAX_BOARD_SCALE) return MAX_BOARD_SCALE;
  return scale;
}

/**
 * Ekran koordinatını (screenX, screenY), dikdörtgen veya kare tahtanın mevcut
 * zoom/pan dönüşümüne göre ölçeklenmemiş tahta-içi koordinata
 * ([0..boardWidth], [0..boardHeight]) dönüştürür.
 */
export function screenToBoardLocal(
  screenX: number,
  screenY: number,
  boardMetrics: BoardMetrics,
  transform: BoardTransform
): { localX: number; localY: number } {
  const safeScale = transform.scale > 0 ? transform.scale : 1;
  const workspaceCenterX =
    boardMetrics.pageX + boardMetrics.workspaceWidth / 2;
  const workspaceCenterY =
    boardMetrics.pageY + boardMetrics.workspaceHeight / 2;

  const localX =
    (screenX - workspaceCenterX - transform.translateX) / safeScale +
    boardMetrics.boardWidth / 2;
  const localY =
    (screenY - workspaceCenterY - transform.translateY) / safeScale +
    boardMetrics.boardHeight / 2;

  return { localX, localY };
}

/**
 * Bırakılan parçanın (çıkıntılara göre değil, temel ızgara hücresinin merkezine göre)
 * doğru hedef hücresine %25 tolerans mesafesi içinde olup olmadığını hesaplar.
 */
export function evaluateSnap(
  piece: Pick<PuzzlePiece, 'row' | 'col'>,
  dropBaseCenterX: number,
  dropBaseCenterY: number,
  boardMetrics: BoardMetrics,
  transform: BoardTransform,
  toleranceRatio: number = SNAP_TOLERANCE_RATIO
): SnapResult {
  const { localX, localY } = screenToBoardLocal(
    dropBaseCenterX,
    dropBaseCenterY,
    boardMetrics,
    transform
  );

  // Hedef merkez: parçanın kulakçık çıkıntılarından bağımsız temel ızgara hücresi merkezi
  const targetX = (piece.col + 0.5) * boardMetrics.tileSize;
  const targetY = (piece.row + 0.5) * boardMetrics.tileSize;

  const dx = localX - targetX;
  const dy = localY - targetY;
  const distance = Math.hypot(dx, dy);
  const threshold = boardMetrics.tileSize * toleranceRatio;

  return {
    snapped: distance <= threshold,
    distance,
    threshold,
    localX,
    localY,
  };
}

/**
 * Serbest Mod zorluk boyutunun mobil sınırlar içinde (3, 5 veya 10) geçerli olduğunu doğrular.
 */
export function isValidGridSize(value: number): value is GridSize {
  return value === 3 || value === 5 || value === 10;
}
