import type { ImageRequireSource } from 'react-native';
import type { PuzzleSource } from '../types/puzzle';

/**
 * Tema ve seviye bazlı statik görsel eşlemesi:
 * { [themeId]: { [levelId]: require('../../images/theme-1-level-1.png') } }
 *
 * /images içine theme-1-level-1.png .. theme-3-level-10.png (veya .jpg/.webp)
 * ekledikten sonra `npm run sync:levels` çalıştırarak otomatik güncelleyebilirsiniz.
 */
export const LEVEL_IMAGE_MAP: Record<
  number,
  Partial<Record<number, ImageRequireSource>>
> = {
  1: {
    // 1: require('../../images/theme-1-level-1.png'),
  },
  2: {
    // 1: require('../../images/theme-2-level-1.png'),
  },
  3: {
    // 1: require('../../images/theme-3-level-1.png'),
  },
};

export function getLevelPuzzleSource(
  themeId: number,
  levelId: number
): PuzzleSource {
  const asset = LEVEL_IMAGE_MAP[themeId]?.[levelId];
  if (asset !== undefined) {
    return { kind: 'asset', asset };
  }
  return { kind: 'procedural', seed: themeId * 100 + levelId };
}

export function hasCustomLevelImage(
  themeId: number,
  levelId: number
): boolean {
  return LEVEL_IMAGE_MAP[themeId]?.[levelId] !== undefined;
}
