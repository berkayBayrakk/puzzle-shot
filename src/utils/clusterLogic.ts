import type { BoardCluster, PuzzlePiece } from '../types/puzzle';
import { SNAP_TOLERANCE_RATIO } from './puzzleLogic';

/**
 * İki komşu yapboz parçasının birbirine manyetik olarak kenetlenme toleransı
 * (temel hücre boyutunun %30'u — parmakla serbest birleştirmede akıcı his sağlar).
 */
export const PIECE_SNAP_TOLERANCE_RATIO = 0.3;

export interface ClusterDropOutcome {
  readonly clusters: BoardCluster[];
  readonly activeClusterId: string;
  readonly mergedPieceIds: readonly string[];
  readonly didSnapToNeighbor: boolean;
  readonly didLockToBoard: boolean;
  readonly isCompleted: boolean;
}

/**
 * İki parça grubunun ortogonal olarak (üst/sağ/alt/sol) komşu en az bir parça çiftine
 * sahip olup olmadığını kontrol eder.
 */
export function areClustersOrthogonalNeighbors(
  a: readonly PuzzlePiece[],
  b: readonly PuzzlePiece[]
): boolean {
  for (const pa of a) {
    for (const pb of b) {
      const manhattan = Math.abs(pa.row - pb.row) + Math.abs(pa.col - pb.col);
      if (manhattan === 1) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Bir kümenin tahta-içi eksen hizalı sınır kutusunu (temel hücreler üzerinden) hesaplar.
 */
export function getClusterBounds(
  pieces: readonly PuzzlePiece[],
  offsetX: number,
  offsetY: number,
  tileSize: number
): { minX: number; minY: number; maxX: number; maxY: number } {
  let minCol = Infinity;
  let maxCol = -Infinity;
  let minRow = Infinity;
  let maxRow = -Infinity;

  for (const p of pieces) {
    if (p.col < minCol) minCol = p.col;
    if (p.col > maxCol) maxCol = p.col;
    if (p.row < minRow) minRow = p.row;
    if (p.row > maxRow) maxRow = p.row;
  }

  return {
    minX: offsetX + minCol * tileSize,
    minY: offsetY + minRow * tileSize,
    maxX: offsetX + (maxCol + 1) * tileSize,
    maxY: offsetY + (maxRow + 1) * tileSize,
  };
}

/**
 * Serbest bırakılan bir grubun geniş çalışma masası dışına kaçıp erişilemez olmasını
 * önlemek için ofsetini görünür çalışma alanı sınırları içinde tutar.
 */
export function clampClusterOffsetToBoard(
  pieces: readonly PuzzlePiece[],
  offsetX: number,
  offsetY: number,
  tileSize: number,
  boardWidth: number,
  boardHeight: number,
  frameOriginX: number = 0,
  frameOriginY: number = 0
): { offsetX: number; offsetY: number } {
  const bounds = getClusterBounds(pieces, offsetX, offsetY, tileSize);
  const margin = tileSize * 0.15;

  const minAllowedX = -frameOriginX - margin;
  const maxAllowedX = boardWidth + frameOriginX + margin;
  const minAllowedY = -frameOriginY - margin;
  const maxAllowedY = boardHeight + frameOriginY + margin;

  let nextX = offsetX;
  let nextY = offsetY;

  if (bounds.minX < minAllowedX) {
    nextX += minAllowedX - bounds.minX;
  } else if (bounds.maxX > maxAllowedX) {
    nextX -= bounds.maxX - maxAllowedX;
  }

  if (bounds.minY < minAllowedY) {
    nextY += minAllowedY - bounds.minY;
  } else if (bounds.maxY > maxAllowedY) {
    nextY -= bounds.maxY - maxAllowedY;
  }

  return { offsetX: nextX, offsetY: nextY };
}

/**
 * Verilen aktif parça grubu bırakıldığında:
 * 1) Tahtanın doğru hedef çerçevesine (0, 0) %25 tolerans içindeyse kilitler.
 * 2) Tahtadaki ortogonal komşu gruplarla ofset farkı %30 tolerans içindeyse
 *    zincirleme (transitive) olarak tek bir bütün grupta birleştirir.
 * 3) Tüm parçalar tek bir bütün grupta toplandıysa otomatik olarak (0, 0)'a kilitler
 *    ve oyunu tamamlandı olarak işaretler.
 */
export function resolveClusterDrop(params: {
  existingClusters: readonly BoardCluster[];
  droppedCluster: BoardCluster;
  tileSize: number;
  boardWidth: number;
  boardHeight: number;
  frameOriginX?: number;
  frameOriginY?: number;
  totalPieces: number;
  nextZOrder: number;
  boardSnapRatio?: number;
  pieceSnapRatio?: number;
}): ClusterDropOutcome {
  const {
    existingClusters,
    droppedCluster,
    tileSize,
    boardWidth,
    boardHeight,
    frameOriginX = 0,
    frameOriginY = 0,
    totalPieces,
    nextZOrder,
    boardSnapRatio = SNAP_TOLERANCE_RATIO,
    pieceSnapRatio = PIECE_SNAP_TOLERANCE_RATIO,
  } = params;

  const boardThreshold = tileSize * boardSnapRatio;
  const pieceThreshold = tileSize * pieceSnapRatio;

  let active: BoardCluster = {
    ...droppedCluster,
    offsetX: droppedCluster.isLocked ? 0 : droppedCluster.offsetX,
    offsetY: droppedCluster.isLocked ? 0 : droppedCluster.offsetY,
    zOrder: nextZOrder,
  };

  let others: BoardCluster[] = existingClusters.filter(
    (c) => c.id !== active.id
  );

  let didSnapToNeighbor = false;
  let didLockToBoard = active.isLocked;
  const mergedIds = new Set<string>();

  // 1) Tahtanın doğru hedef konumuna (0, 0) yakınsa doğrudan kilitle
  if (!active.isLocked) {
    const distToBoard = Math.hypot(active.offsetX, active.offsetY);
    if (distToBoard <= boardThreshold) {
      active = {
        ...active,
        offsetX: 0,
        offsetY: 0,
        isLocked: true,
        zOrder: 0,
      };
      didLockToBoard = true;
      for (const p of active.pieces) mergedIds.add(p.id);
    }
  }

  // 2) Zincirleme (transitive) komşu parça/grup birleştirme döngüsü
  //    (Clamp işlemi döngü bitiminde yapılır ki çoklu köprü birleşmeleri kaymasın)
  let mergedInPass = true;
  while (mergedInPass) {
    mergedInPass = false;
    const remaining: BoardCluster[] = [];

    for (const candidate of others) {
      const isNeighbor = areClustersOrthogonalNeighbors(
        active.pieces,
        candidate.pieces
      );
      const offsetDistance = Math.hypot(
        active.offsetX - candidate.offsetX,
        active.offsetY - candidate.offsetY
      );

      // İki grup da tahtaya kilitliyse (0,0) veya komşu olup tolerans içindeyse birleştir
      const shouldMerge =
        (active.isLocked && candidate.isLocked) ||
        (isNeighbor && offsetDistance <= pieceThreshold);

      if (shouldMerge) {
        const locked = active.isLocked || candidate.isLocked;
        // Bırakılan parça, sabit duran komşunun (veya kilitli tahtanın) konumuna oturur
        const anchorX = locked ? 0 : candidate.offsetX;
        const anchorY = locked ? 0 : candidate.offsetY;

        const dedupMap = new Map<string, PuzzlePiece>();
        for (const p of candidate.pieces) dedupMap.set(p.id, p);
        for (const p of active.pieces) dedupMap.set(p.id, p);

        const combinedPieces = Array.from(dedupMap.values());

        active = {
          id: locked ? 'locked-board-cluster' : candidate.id,
          pieces: combinedPieces,
          offsetX: anchorX,
          offsetY: anchorY,
          isLocked: locked,
          zOrder: locked ? 0 : nextZOrder,
        };

        if (isNeighbor) didSnapToNeighbor = true;
        if (locked) didLockToBoard = true;
        for (const p of combinedPieces) mergedIds.add(p.id);
        mergedInPass = true;
      } else {
        remaining.push(candidate);
      }
    }

    others = remaining;
  }

  // 3) Serbest kalan son grubu görünür çalışma masası sınırları içine güvenle sabitle
  if (!active.isLocked) {
    const clampedFinal = clampClusterOffsetToBoard(
      active.pieces,
      active.offsetX,
      active.offsetY,
      tileSize,
      boardWidth,
      boardHeight,
      frameOriginX,
      frameOriginY
    );
    active = {
      ...active,
      offsetX: clampedFinal.offsetX,
      offsetY: clampedFinal.offsetY,
    };
  }

  // 4) Tahta hedefine (0, 0) yaklaştıysa kilitle ve varsa mevcut kilitli grupla birleştir
  if (!active.isLocked) {
    const finalDistToBoard = Math.hypot(active.offsetX, active.offsetY);
    if (finalDistToBoard <= boardThreshold) {
      const existingLocked = others.find((c) => c.isLocked);
      if (existingLocked) {
        const dedupMap = new Map<string, PuzzlePiece>();
        for (const p of existingLocked.pieces) dedupMap.set(p.id, p);
        for (const p of active.pieces) dedupMap.set(p.id, p);
        active = {
          id: 'locked-board-cluster',
          pieces: Array.from(dedupMap.values()),
          offsetX: 0,
          offsetY: 0,
          isLocked: true,
          zOrder: 0,
        };
        others = others.filter((c) => !c.isLocked);
      } else {
        active = {
          ...active,
          id: 'locked-board-cluster',
          offsetX: 0,
          offsetY: 0,
          isLocked: true,
          zOrder: 0,
        };
      }
      didLockToBoard = true;
      for (const p of active.pieces) mergedIds.add(p.id);
    }
  }

  // 4) Tüm parçalar tek bir bütün grupta toplandıysa tahtaya oturt ve tamamla!
  const isCompleted =
    others.length === 0 &&
    active.pieces.length === totalPieces &&
    totalPieces > 0;

  if (isCompleted && !active.isLocked) {
    active = {
      ...active,
      id: 'locked-board-cluster',
      offsetX: 0,
      offsetY: 0,
      isLocked: true,
      zOrder: 0,
    };
    didLockToBoard = true;
    for (const p of active.pieces) mergedIds.add(p.id);
  }

  const finalClusters = [...others, active].sort((a, b) => {
    if (a.isLocked !== b.isLocked) return a.isLocked ? -1 : 1;
    return a.zOrder - b.zOrder;
  });

  return {
    clusters: finalClusters,
    activeClusterId: active.id,
    mergedPieceIds: Array.from(mergedIds),
    didSnapToNeighbor,
    didLockToBoard,
    isCompleted,
  };
}

/**
 * İlerleme sayacı:
 * - Kilitli parçalar + serbest birleştirilmiş bağlantılar (grup boyutu - 1).
 * - Tüm parçalar tek bir bütün olana kadar asla totalPieces'e ulaşmaz.
 */
export function computePuzzleProgressCount(
  clusters: readonly BoardCluster[],
  totalPieces: number
): number {
  if (totalPieces <= 0) return 0;

  const isSingleCompletedCluster =
    clusters.length === 1 && clusters[0].pieces.length === totalPieces;
  if (isSingleCompletedCluster) {
    return totalPieces;
  }

  let score = 0;
  for (const cluster of clusters) {
    if (cluster.isLocked) {
      score += cluster.pieces.length;
    } else if (cluster.pieces.length > 1) {
      score += cluster.pieces.length - 1;
    }
  }

  return Math.min(totalPieces - 1, score);
}

/**
 * Tek bir parçanın ekran bırakma koordinatından tahta-içi BoardCluster başlangıç
 * ofsetini hesaplar.
 */
export function createClusterAtLocalPoint(params: {
  piece: PuzzlePiece;
  localX: number;
  localY: number;
  tileSize: number;
  zOrder: number;
}): BoardCluster {
  const { piece, localX, localY, tileSize, zOrder } = params;
  const offsetX = localX - (piece.col + 0.5) * tileSize;
  const offsetY = localY - (piece.row + 0.5) * tileSize;

  return {
    id: `cluster-${piece.id}-${zOrder}`,
    pieces: [piece],
    offsetX,
    offsetY,
    isLocked: false,
    zOrder,
  };
}
