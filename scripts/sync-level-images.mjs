#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IMAGES_DIR = path.join(ROOT, 'images');
const OUTPUT_FILE = path.join(ROOT, 'src', 'constants', 'levelImages.ts');
const TOTAL_LEVELS = 100;
const EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

function findLevelAsset(levelId) {
  for (const ext of EXTENSIONS) {
    const filename = `level-${levelId}${ext}`;
    const fullPath = path.join(IMAGES_DIR, filename);
    if (fs.existsSync(fullPath)) {
      return filename;
    }
  }
  return null;
}

const entries = [];
let matchedCount = 0;

for (let levelId = 1; levelId <= TOTAL_LEVELS; levelId += 1) {
  const filename = findLevelAsset(levelId);
  if (filename) {
    matchedCount += 1;
    entries.push(`  ${levelId}: require('../../images/${filename}'),`);
  }
}

const content = `import type { ImageRequireSource } from 'react-native';
import type { PuzzleSource } from '../types/puzzle';

export const TOTAL_CAMPAIGN_LEVELS = ${TOTAL_LEVELS} as const;

/**
 * React Native / Metro Bundler dinamik require() desteklemediği için
 * /images klasöründeki seviye görselleri burada statik olarak eşlenir.
 *
 * /images içine level-1.png .. level-100.png (veya .jpg/.webp) ekledikten sonra
 * \`npm run sync:levels\` komutunu çalıştırarak bu eşlemeyi otomatik güncelleyebilir
 * veya doğrudan \`1: require('../../images/level-1.png'),\` satırını ekleyebilirsiniz.
 *
 * Eşlemede henüz bulunmayan seviyeler otomatik olarak seviyeye özgü
 * prosedürel renkli Jigsaw görseline düşer (build asla kırılmaz).
 */
export const LEVEL_IMAGE_MAP: Partial<Record<number, ImageRequireSource>> = {
${
  entries.length > 0
    ? entries.join('\n')
    : `  // Örnek: /images/level-1.png eklendiğinde yorumu kaldırın veya \`npm run sync:levels\` çalıştırın:
  // 1: require('../../images/level-1.png'),
  // 2: require('../../images/level-2.png'),`
}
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
`;

fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
fs.writeFileSync(OUTPUT_FILE, content, 'utf8');
console.log(
  `Synced ${matchedCount} / ${TOTAL_LEVELS} level images into src/constants/levelImages.ts`
);
