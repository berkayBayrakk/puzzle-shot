import type { EdgeType, GridSize, PieceEdges } from '../types/puzzle';

/**
 * Çıkıntıların (+1) temel ızgara karesinden taşma payı (tek yönde %25).
 * Gerçek Bezier tepe yüksekliği %22 olduğundan %25 dolgu tüm çıkıntıları güvenle kapsar
 * ve temel ızgara hücresinin merkezini her zaman tuvalin tam ortasında tutar.
 */
export const JIGSAW_TAB_OVERHANG_RATIO = 0.25;

/** Maksimum kulakçık çıkıntı oranı (temel hücre kenarının %22'si). */
export const JIGSAW_TAB_DEPTH_RATIO = 0.22;

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface CubicBezierSegment {
  readonly cp1: Point2D;
  readonly cp2: Point2D;
  readonly end: Point2D;
}

export type JigsawPathCommand =
  | { readonly type: 'move'; readonly to: Point2D }
  | { readonly type: 'line'; readonly to: Point2D }
  | {
      readonly type: 'cubic';
      readonly cp1: Point2D;
      readonly cp2: Point2D;
      readonly end: Point2D;
    }
  | { readonly type: 'close' };

/**
 * Normalize edilmiş [0..1] kenar boyunca u=0.5 eksenine göre TAM SİMETRİK
 * 4 parçalı Kübik Bezier klasik yapboz kulakçık profili.
 *
 * Simetri özelliği sayesinde bir parçanın +1 (Tab) kenarı ileri yönde,
 * komşusunun -1 (Blank) kenarı ters yönde çizildiğinde iki eğri matematiksel
 * olarak birebir örtüşür (0 piksel boşluk / çakışma).
 */
export const NORMALIZED_TAB_BEZIER_SEGMENTS: readonly [
  readonly [number, number, number, number, number, number],
  readonly [number, number, number, number, number, number],
  readonly [number, number, number, number, number, number],
  readonly [number, number, number, number, number, number],
] = [
  // 1) Sol omuz -> dar boyun girişi (hafif klasik iç bükey geçiş)
  [0.2, 0.0, 0.34, -0.04, 0.39, 0.03],
  // 2) Dar boyun -> yuvarlak kulakçık tepesi (C1 sürekli, %22 yükseklik)
  [0.44, 0.1, 0.32, JIGSAW_TAB_DEPTH_RATIO, 0.5, JIGSAW_TAB_DEPTH_RATIO],
  // 3) Yuvarlak kulakçık tepesi -> sağ boyun çıkışı (2. segmentin tam aynası)
  [0.68, JIGSAW_TAB_DEPTH_RATIO, 0.56, 0.1, 0.61, 0.03],
  // 4) Sağ boyun -> sağ omuz (1. segmentin tam aynası)
  [0.66, -0.04, 0.8, 0.0, 1.0, 0.0],
] as const;

/**
 * Seçilen NxN ızgara için kenar matrisini üretir:
 * - Dış sınır kenarları her zaman 0 (Flat).
 * - Komşu iki parçanın ortak kenarı her zaman birbirinin zıttıdır (+1 <-> -1).
 */
export function generateEdgeMatrix(
  gridSize: GridSize,
  rng: () => number = Math.random
): PieceEdges[][] {
  const randomNonZeroEdge = (): EdgeType => (rng() < 0.5 ? 1 : -1);

  // horizontalEdges[r][c] = (r, c) parçasının ALT kenarı (0 <= r < N - 1)
  const horizontalEdges: EdgeType[][] = Array.from(
    { length: gridSize - 1 },
    () => Array.from({ length: gridSize }, randomNonZeroEdge)
  );

  // verticalEdges[r][c] = (r, c) parçasının SAĞ kenarı (0 <= c < N - 1)
  const verticalEdges: EdgeType[][] = Array.from({ length: gridSize }, () =>
    Array.from({ length: gridSize - 1 }, randomNonZeroEdge)
  );

  const matrix: PieceEdges[][] = Array.from({ length: gridSize }, (_, row) =>
    Array.from({ length: gridSize }, (_, col) => {
      const top: EdgeType =
        row === 0 ? 0 : ((-horizontalEdges[row - 1][col]) as EdgeType);
      const bottom: EdgeType =
        row === gridSize - 1 ? 0 : horizontalEdges[row][col];
      const left: EdgeType =
        col === 0 ? 0 : ((-verticalEdges[row][col - 1]) as EdgeType);
      const right: EdgeType =
        col === gridSize - 1 ? 0 : verticalEdges[row][col];

      return { top, right, bottom, left };
    })
  );

  return matrix;
}

/**
 * Bir kenarı (start -> end) verilen edgeType'a (0, +1, -1) göre
 * Kübik Bezier komutlarına dönüştürür.
 *
 * Ekran koordinatlarında (+x sağ, +y aşağı) saat yönünde çizilen bir kenar için
 * dışa bakan birim normal vektör her zaman N_out = (dy / L, -dx / L) olur.
 */
export function buildEdgeCommands(
  start: Point2D,
  end: Point2D,
  edgeType: EdgeType
): JigsawPathCommand[] {
  if (edgeType === 0) {
    return [{ type: 'line', to: end }];
  }

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  // Saat yönü (CW) çevre için dışa doğru normal: (dy, -dx)
  const nx = dy * edgeType;
  const ny = -dx * edgeType;

  const mapPoint = (u: number, v: number): Point2D => ({
    x: start.x + dx * u + nx * v,
    y: start.y + dy * u + ny * v,
  });

  return NORMALIZED_TAB_BEZIER_SEGMENTS.map(
    ([u1, v1, u2, v2, u3, v3]): JigsawPathCommand => ({
      type: 'cubic',
      cp1: mapPoint(u1, v1),
      cp2: mapPoint(u2, v2),
      end: mapPoint(u3, v3),
    })
  );
}

/**
 * Tek bir yapboz parçasının kapalı çevre komutlarını üretir.
 * Temel ızgara karesi [originX, originY] -> [originX + tileSize, originY + tileSize]
 * aralığındadır; çıkıntılar bu karenin dışına doğru (±0.22 * tileSize) taşar.
 */
export function buildJigsawPieceCommands(
  edges: PieceEdges,
  tileSize: number,
  originX: number = 0,
  originY: number = 0
): JigsawPathCommand[] {
  const tl: Point2D = { x: originX, y: originY };
  const tr: Point2D = { x: originX + tileSize, y: originY };
  const br: Point2D = { x: originX + tileSize, y: originY + tileSize };
  const bl: Point2D = { x: originX, y: originY + tileSize };

  return [
    { type: 'move', to: tl },
    ...buildEdgeCommands(tl, tr, edges.top),
    ...buildEdgeCommands(tr, br, edges.right),
    ...buildEdgeCommands(br, bl, edges.bottom),
    ...buildEdgeCommands(bl, tl, edges.left),
    { type: 'close' },
  ];
}

/**
 * Tek bir parçanın SVG Path string temsilini üretir (test ve uyumluluk amaçlı).
 */
export function buildJigsawSvgPath(
  edges: PieceEdges,
  tileSize: number,
  originX: number = 0,
  originY: number = 0
): string {
  const fmt = (n: number) => Number(n.toFixed(3));
  const cmds = buildJigsawPieceCommands(edges, tileSize, originX, originY);
  const parts: string[] = [];

  for (const cmd of cmds) {
    switch (cmd.type) {
      case 'move':
        parts.push(`M ${fmt(cmd.to.x)} ${fmt(cmd.to.y)}`);
        break;
      case 'line':
        parts.push(`L ${fmt(cmd.to.x)} ${fmt(cmd.to.y)}`);
        break;
      case 'cubic':
        parts.push(
          `C ${fmt(cmd.cp1.x)} ${fmt(cmd.cp1.y)}, ${fmt(cmd.cp2.x)} ${fmt(cmd.cp2.y)}, ${fmt(cmd.end.x)} ${fmt(cmd.end.y)}`
        );
        break;
      case 'close':
        parts.push('Z');
        break;
    }
  }

  return parts.join(' ');
}

/**
 * Bağımsız parça (havuz veya sürükleme katmanı) için simetrik dolgulu tuval metriklerini hesaplar.
 * Temel hücre merkezi her zaman tuvalin tam ortasındadır: (canvasSize / 2, canvasSize / 2).
 */
export function getPaddedPieceCanvasMetrics(baseTileSize: number): {
  readonly baseTileSize: number;
  readonly pad: number;
  readonly canvasSize: number;
} {
  const pad = baseTileSize * JIGSAW_TAB_OVERHANG_RATIO;
  const canvasSize = baseTileSize + pad * 2;
  return { baseTileSize, pad, canvasSize };
}
