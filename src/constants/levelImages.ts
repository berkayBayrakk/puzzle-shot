import type { ImageRequireSource } from 'react-native';
import type { PuzzleSource } from '../types/puzzle';

export const TOTAL_CAMPAIGN_LEVELS = 100 as const;

/**
 * React Native / Metro Bundler dinamik require() desteklemediği için
 * /images klasöründeki seviye görselleri burada statik olarak eşlenir.
 *
 * /images içine level-1.png .. level-100.png (veya .jpg/.webp) ekledikten sonra
 * `npm run sync:levels` komutunu çalıştırarak bu eşlemeyi otomatik güncelleyebilir
 * veya doğrudan `1: require('../../images/level-1.png'),` satırını ekleyebilirsiniz.
 *
 * Eşlemede henüz bulunmayan seviyeler otomatik olarak seviyeye özgü
 * prosedürel renkli Jigsaw görseline düşer (build asla kırılmaz).
 */
export const LEVEL_IMAGE_MAP: Partial<Record<number, ImageRequireSource>> = {
  // Örnek: /images/level-1.png eklendiğinde yorumu kaldırın veya `npm run sync:levels` çalıştırın:
  // 1: require('../../images/level-1.png'),
  // 2: require('../../images/level-2.png'),
};

/**
 * Verilen seviye numarası için görsel kaynağını döndürür.
 * Statik asset mevcutsa onu, henüz yüklenmemişse seviyeye özgü prosedürel deseni verir.
 */
export function getLevelPuzzleSource(levelId: number): PuzzleSource {
  const asset = LEVEL_IMAGE_MAP[levelId];
  if (asset !== undefined) {
    return { kind: 'asset', asset };
  }
  return { kind: 'procedural', seed: levelId };
}

/**
 * Belirtilen seviye için özel görsel yüklenip yüklenmediğini döndürür.
 */
export function hasCustomLevelImage(levelId: number): boolean {
  return LEVEL_IMAGE_MAP[levelId] !== undefined;
}
