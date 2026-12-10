import {
  CAMPAIGN_GRID,
  type CampaignLevelConfig,
  type GridDimensions,
} from '../types/puzzle';

/** Serbest modda galeri veya kameradan her fotoğraf eklemenin yıldız bedeli. */
export const CUSTOM_PHOTO_COST = 3 as const;

export interface CampaignThemeMeta {
  readonly id: number;
  readonly title: string;
  readonly requiredPoint: number;
  readonly accentColor: string;
  readonly icon: 'leaf' | 'planet' | 'flame';
}

export const CAMPAIGN_THEMES: readonly CampaignThemeMeta[] = [
  {
    id: 1,
    title: 'Tema 1',
    requiredPoint: 0,
    accentColor: '#10B981',
    icon: 'leaf',
  },
  {
    id: 2,
    title: 'Tema 2',
    requiredPoint: 5,
    accentColor: '#6366F1',
    icon: 'planet',
  },
  {
    id: 3,
    title: 'Tema 3',
    requiredPoint: 15,
    accentColor: '#F59E0B',
    icon: 'flame',
  },
] as const;

export const LEVELS_PER_THEME = 10 as const;

/**
 * Tema bazlı statik Campaign ızgara boyutları ve bölüm ödül puanları:
 * - En dıştaki anahtar: Tema ID (1, 2, 3)
 * - İçteki anahtar: O temadaki seviye numarası (1..10)
 * - Değer: { cols: yatay sütun, rows: dikey satır, point: kazanılan yıldız }
 */
export const CAMPAIGN_LEVEL_GRIDS: Record<
  number,
  Record<number, CampaignLevelConfig>
> = {
  1: {
    1: { cols: 1, rows: 1, point: 1 },
    2: { cols: 3, rows: 6, point: 1 },
    3: { cols: 3, rows: 6, point: 1 },
    4: { cols: 3, rows: 6, point: 1 },
    5: { cols: 3, rows: 6, point: 1 },
    6: { cols: 3, rows: 6, point: 1 },
    7: { cols: 3, rows: 6, point: 1 },
    8: { cols: 3, rows: 6, point: 1 },
    9: { cols: 3, rows: 6, point: 1 },
    10: { cols: 3, rows: 6, point: 1 },
  },
  2: {
    1: { cols: 3, rows: 6, point: 2 },
    2: { cols: 3, rows: 6, point: 2 },
    3: { cols: 3, rows: 6, point: 2 },
    4: { cols: 3, rows: 6, point: 2 },
    5: { cols: 3, rows: 6, point: 2 },
    6: { cols: 3, rows: 6, point: 2 },
    7: { cols: 3, rows: 6, point: 2 },
    8: { cols: 3, rows: 6, point: 2 },
    9: { cols: 3, rows: 6, point: 2 },
    10: { cols: 3, rows: 6, point: 2 },
  },
  3: {
    1: { cols: 3, rows: 6, point: 3 },
    2: { cols: 3, rows: 6, point: 3 },
    3: { cols: 3, rows: 6, point: 3 },
    4: { cols: 3, rows: 6, point: 3 },
    5: { cols: 3, rows: 6, point: 3 },
    6: { cols: 3, rows: 6, point: 3 },
    7: { cols: 3, rows: 6, point: 3 },
    8: { cols: 3, rows: 6, point: 3 },
    9: { cols: 3, rows: 6, point: 3 },
    10: { cols: 3, rows: 6, point: 3 },
  },
};

export function getCampaignThemeById(
  themeId: number
): CampaignThemeMeta | undefined {
  return CAMPAIGN_THEMES.find((theme) => theme.id === themeId);
}

export function getThemeLevelIds(themeId: number): number[] {
  const themeGrids = CAMPAIGN_LEVEL_GRIDS[themeId];
  if (!themeGrids) {
    return Array.from({ length: LEVELS_PER_THEME }, (_, idx) => idx + 1);
  }
  return Object.keys(themeGrids)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1)
    .sort((a, b) => a - b);
}

export function getThemeLevelCount(themeId: number): number {
  return getThemeLevelIds(themeId).length;
}

export function getTotalCampaignLevels(): number {
  return CAMPAIGN_THEMES.reduce(
    (sum, theme) => sum + getThemeLevelCount(theme.id),
    0
  );
}

/**
 * Verilen tema ve seviyenin statik konfigürasyonunu (cols, rows, point) döndürür.
 */
export function getCampaignLevelConfig(
  themeId: number,
  levelId: number
): CampaignLevelConfig {
  const configured = CAMPAIGN_LEVEL_GRIDS[themeId]?.[levelId];
  if (!configured) {
    return { ...CAMPAIGN_GRID, point: 1 };
  }
  return {
    cols: Math.max(2, Math.floor(configured.cols)),
    rows: Math.max(2, Math.floor(configured.rows)),
    point: Math.max(0, Math.floor(configured.point)),
  };
}

/**
 * Verilen tema ve seviye numarasının statik ızgara boyutunu döndürür.
 */
export function getCampaignLevelGrid(
  themeId: number,
  levelId: number
): GridDimensions {
  const { cols, rows } = getCampaignLevelConfig(themeId, levelId);
  return { cols, rows };
}
