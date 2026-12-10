import { Skia, type SkPath } from '@shopify/react-native-skia';
import type { PieceEdges, PuzzlePiece } from '../types/puzzle';
import {
  buildEdgeCommands,
  buildJigsawPieceCommands,
  type JigsawPathCommand,
} from './jigsawPath';

function applyCommandsToBuilder(
  builder: ReturnType<typeof Skia.PathBuilder.Make>,
  commands: readonly JigsawPathCommand[]
): void {
  for (const cmd of commands) {
    switch (cmd.type) {
      case 'move':
        builder.moveTo(cmd.to.x, cmd.to.y);
        break;
      case 'line':
        builder.lineTo(cmd.to.x, cmd.to.y);
        break;
      case 'cubic':
        builder.cubicTo(
          cmd.cp1.x,
          cmd.cp1.y,
          cmd.cp2.x,
          cmd.cp2.y,
          cmd.end.x,
          cmd.end.y
        );
        break;
      case 'close':
        builder.close();
        break;
    }
  }
}

/**
 * Tek bir yapboz parçası için Kübik Bezier eğrileriyle dinamik native Skia Path üretir.
 */
export function createSkiaPiecePath(
  edges: PieceEdges,
  tileSize: number,
  originX: number = 0,
  originY: number = 0
): SkPath {
  const builder = Skia.PathBuilder.Make();
  const commands = buildJigsawPieceCommands(edges, tileSize, originX, originY);
  applyCommandsToBuilder(builder, commands);
  return builder.detach();
}

/**
 * Dikdörtgen (cols × rows) veya kare tahtadaki tüm iç yapboz kılavuz çizgilerini
 * (tüm ortak kenarları birer kez çizerek) tek bir birleşik Skia Path olarak üretir.
 */
export function createSkiaBoardGuidePath(
  pieces: readonly PuzzlePiece[],
  cols: number,
  rows: number,
  tileSize: number
): SkPath {
  const builder = Skia.PathBuilder.Make();

  for (const piece of pieces) {
    const x = piece.col * tileSize;
    const y = piece.row * tileSize;

    // Her iç sınırı sadece bir kez çiz: sağ kenar (col < cols - 1) ve alt kenar (row < rows - 1)
    if (piece.col < cols - 1) {
      const tr = { x: x + tileSize, y };
      const br = { x: x + tileSize, y: y + tileSize };
      builder.moveTo(tr.x, tr.y);
      applyCommandsToBuilder(
        builder,
        buildEdgeCommands(tr, br, piece.edges.right)
      );
    }

    if (piece.row < rows - 1) {
      const br = { x: x + tileSize, y: y + tileSize };
      const bl = { x, y: y + tileSize };
      builder.moveTo(br.x, br.y);
      applyCommandsToBuilder(
        builder,
        buildEdgeCommands(br, bl, piece.edges.bottom)
      );
    }
  }

  return builder.detach();
}
