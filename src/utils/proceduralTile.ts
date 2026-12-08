import type { GridSize } from '../types/puzzle';

export interface ProceduralTileSpec {
  readonly backgroundColor: string;
  readonly accentColor: string;
  readonly textColor: string;
  readonly numberLabel: string;
  readonly coordLabel: string;
  readonly isCenterRing: boolean;
  readonly isDiagonalAccent: boolean;
}

/**
 * Hızlı Test modu için tamamen kodla üretilmiş, 2D renk geçişli,
 * geometrik motifli ve numaralı parça görsel özelliklerini üretir.
 */
export function getProceduralTileSpec(
  row: number,
  col: number,
  gridSize: GridSize
): ProceduralTileSpec {
  const denom = Math.max(1, gridSize - 1);
  const u = col / denom; // 0 (sol) -> 1 (sağ)
  const v = row / denom; // 0 (üst) -> 1 (alt)

  // 2D renk geçişi: yatayda ana renk tonu, dikeyde hafif ton kayması ve parlaklık
  const hue = Math.round((u * 235 + v * 85) % 360);
  const saturation = Math.round(76 + (1 - Math.abs(u - 0.5)) * 12);
  const lightness = Math.round(36 + v * 30);

  const backgroundColor = `hsl(${hue}, ${saturation}%, ${lightness}%)`;

  // Geometrik desenler: merkeze uzaklık halkası ve çapraz şerit
  const distFromCenter = Math.hypot(u - 0.5, v - 0.5);
  const isCenterRing = distFromCenter >= 0.22 && distFromCenter <= 0.42;
  const isDiagonalAccent = row === col || row + col === gridSize - 1;

  const accentLightness = lightness > 54 ? lightness - 14 : lightness + 14;
  const accentColor = `hsla(${(hue + 24) % 360}, 85%, ${accentLightness}%, 0.48)`;

  // Okunaklı kontrast metin rengi
  const textColor = lightness > 58 ? '#0F172A' : '#FFFFFF';

  const numberLabel = `${row * gridSize + col + 1}`;
  const rowLetter = String.fromCharCode(65 + row); // A..J
  const coordLabel = `${rowLetter}${col + 1}`;

  return {
    backgroundColor,
    accentColor,
    textColor,
    numberLabel,
    coordLabel,
    isCenterRing,
    isDiagonalAccent,
  };
}
