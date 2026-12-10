#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IMAGES_DIR = path.join(ROOT, 'images');
const OUTPUT_FILE = path.join(ROOT, 'src', 'constants', 'levelImages.ts');
const THEME_IDS = [1, 2, 3];
const LEVELS_PER_THEME = 10;
const EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

function findAsset(themeId, levelId) {
  for (const ext of EXTENSIONS) {
    const filename = `theme-${themeId}-level-${levelId}${ext}`;
    if (fs.existsSync(path.join(IMAGES_DIR, filename))) {
      return filename;
    }
  }
  return null;
}

let matchedCount = 0;
const themeBlocks = [];

for (const themeId of THEME_IDS) {
  const levelLines = [];
  for (let levelId = 1; levelId <= LEVELS_PER_THEME; levelId += 1) {
    const filename = findAsset(themeId, levelId);
    if (filename) {
      matchedCount += 1;
      levelLines.push(`    ${levelId}: require('../../images/${filename}'),`);
    }
  }
  themeBlocks.push(
    `  ${themeId}: {\n${
      levelLines.length > 0
        ? levelLines.join('\n')
        : `    // 1: require('../../images/theme-${themeId}-level-1.png'),`
    }\n  },`
  );
}

const content = `import type { ImageRequireSource } from 'react-native';
import type { PuzzleSource } from '../types/puzzle';

/**
 * Tema ve seviye bazlı statik görsel eşlemesi:
 * { [themeId]: { [levelId]: require('../../images/theme-1-level-1.png') } }
 *
 * /images içine theme-1-level-1.png .. theme-3-level-10.png (veya .jpg/.webp)
 * ekledikten sonra \`npm run sync:levels\` çalıştırarak otomatik güncelleyebilirsiniz.
 */
export const LEVEL_IMAGE_MAP: Record<
  number,
  Partial<Record<number, ImageRequireSource>>
> = {
${themeBlocks.join('\n')}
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
`;

fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
fs.writeFileSync(OUTPUT_FILE, content, 'utf8');
console.log(
  `Synced ${matchedCount} / ${THEME_IDS.length * LEVELS_PER_THEME} themed level images into src/constants/levelImages.ts`
);
