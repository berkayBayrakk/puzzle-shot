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
 * Seçilen NxN ızgara için birbirine geçmeli (interlocking) kenar matrisine sahip
 * tüm yapboz parçalarını üretir.
 */
export function createPuzzlePieces(
  gridSize: GridSize,
  rng: () => number = Math.random
): PuzzlePiece[] {
  const edgeMatrix = generateEdgeMatrix(gridSize, rng);
  const total = gridSize * gridSize;
  const pieces: PuzzlePiece[] = new Array(total);

  for (let index = 0; index < total; index += 1) {
    const row = Math.floor(index / gridSize);
    const col = index % gridSize;
    pieces[index] = {
      id: `${gridSize}-${row}-${col}`,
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
 * Yakınlaştırılmış tahtanın kaydırma (Pan) mesafesini güvenli sınırlarda tutar.
 */
export function clampBoardTranslation(
  translate: number,
  scale: number,
  boardSize: number
): number {
  'worklet';
  if (scale <= 1 || boardSize <= 0) {
    return 0;
  }
  const maxOffset = ((scale - 1) * boardSize) / 2;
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
 * Ekran koordinatını (dropX, dropY), tahtanın mevcut zoom/pan dönüşümüne göre
 * ölçeklenmemiş tahta-içi koordinata [0..boardSize] dönüştürür.
 */
export function screenToBoardLocal(
  screenX: number,
  screenY: number,
  boardMetrics: BoardMetrics,
  transform: BoardTransform
): { localX: number; localY: number } {
  const safeScale = transform.scale > 0 ? transform.scale : 1;
  const boardCenterX = boardMetrics.pageX + boardMetrics.boardSize / 2;
  const boardCenterY = boardMetrics.pageY + boardMetrics.boardSize / 2;

  const localX =
    (screenX - boardCenterX - transform.translateX) / safeScale +
    boardMetrics.boardSize / 2;
  const localY =
    (screenY - boardCenterY - transform.translateY) / safeScale +
    boardMetrics.boardSize / 2;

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
 * Saniye cinsinden süreyi "MM:SS" formatına çevirir.
 */
export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  const mm = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const ss = seconds < 10 ? `0${seconds}` : `${seconds}`;
  return `${mm}:${ss}`;
}

/**
 * Zorluk boyutunun mobil sınırlar içinde (3, 5 veya 10) geçerli olduğunu doğrular.
 */
export function isValidGridSize(value: number): value is GridSize {
  return value === 3 || value === 5 || value === 10;
}
