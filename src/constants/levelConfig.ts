import { CAMPAIGN_GRID, type GridDimensions } from '../types/puzzle';

/**
 * Her Campaign seviyesi (1..100) için statik ızgara boyutları.
 * Format: { cols: yatay sütun sayısı, rows: dikey satır sayısı }
 * Örnek: 2×3 için `{ cols: 2, rows: 3 }`, 3×6 için `{ cols: 3, rows: 6 }`.
 *
 * Herhangi bir seviyenin boyutunu değiştirdiğinizde oyun tahtası, parça sayısı,
 * seviye haritası etiketi ve bitiş önizlemesi otomatik güncellenir.
 */
export const CAMPAIGN_LEVEL_GRIDS: Record<number, GridDimensions> = {
  1: { cols: 5, rows: 6 },
  2: { cols: 3, rows: 6 },
  3: { cols: 3, rows: 6 },
  4: { cols: 3, rows: 6 },
  5: { cols: 3, rows: 6 },
  6: { cols: 3, rows: 6 },
  7: { cols: 3, rows: 6 },
  8: { cols: 3, rows: 6 },
  9: { cols: 3, rows: 6 },
  10: { cols: 3, rows: 6 },
  11: { cols: 3, rows: 6 },
  12: { cols: 3, rows: 6 },
  13: { cols: 3, rows: 6 },
  14: { cols: 3, rows: 6 },
  15: { cols: 3, rows: 6 },
  16: { cols: 3, rows: 6 },
  17: { cols: 3, rows: 6 },
  18: { cols: 3, rows: 6 },
  19: { cols: 3, rows: 6 },
  20: { cols: 3, rows: 6 },
  21: { cols: 3, rows: 6 },
  22: { cols: 3, rows: 6 },
  23: { cols: 3, rows: 6 },
  24: { cols: 3, rows: 6 },
  25: { cols: 3, rows: 6 },
  26: { cols: 3, rows: 6 },
  27: { cols: 3, rows: 6 },
  28: { cols: 3, rows: 6 },
  29: { cols: 3, rows: 6 },
  30: { cols: 3, rows: 6 },
  31: { cols: 3, rows: 6 },
  32: { cols: 3, rows: 6 },
  33: { cols: 3, rows: 6 },
  34: { cols: 3, rows: 6 },
  35: { cols: 3, rows: 6 },
  36: { cols: 3, rows: 6 },
  37: { cols: 3, rows: 6 },
  38: { cols: 3, rows: 6 },
  39: { cols: 3, rows: 6 },
  40: { cols: 3, rows: 6 },
  41: { cols: 3, rows: 6 },
  42: { cols: 3, rows: 6 },
  43: { cols: 3, rows: 6 },
  44: { cols: 3, rows: 6 },
  45: { cols: 3, rows: 6 },
  46: { cols: 3, rows: 6 },
  47: { cols: 3, rows: 6 },
  48: { cols: 3, rows: 6 },
  49: { cols: 3, rows: 6 },
  50: { cols: 3, rows: 6 },
  51: { cols: 3, rows: 6 },
  52: { cols: 3, rows: 6 },
  53: { cols: 3, rows: 6 },
  54: { cols: 3, rows: 6 },
  55: { cols: 3, rows: 6 },
  56: { cols: 3, rows: 6 },
  57: { cols: 3, rows: 6 },
  58: { cols: 3, rows: 6 },
  59: { cols: 3, rows: 6 },
  60: { cols: 3, rows: 6 },
  61: { cols: 3, rows: 6 },
  62: { cols: 3, rows: 6 },
  63: { cols: 3, rows: 6 },
  64: { cols: 3, rows: 6 },
  65: { cols: 3, rows: 6 },
  66: { cols: 3, rows: 6 },
  67: { cols: 3, rows: 6 },
  68: { cols: 3, rows: 6 },
  69: { cols: 3, rows: 6 },
  70: { cols: 3, rows: 6 },
  71: { cols: 3, rows: 6 },
  72: { cols: 3, rows: 6 },
  73: { cols: 3, rows: 6 },
  74: { cols: 3, rows: 6 },
  75: { cols: 3, rows: 6 },
  76: { cols: 3, rows: 6 },
  77: { cols: 3, rows: 6 },
  78: { cols: 3, rows: 6 },
  79: { cols: 3, rows: 6 },
  80: { cols: 3, rows: 6 },
  81: { cols: 3, rows: 6 },
  82: { cols: 3, rows: 6 },
  83: { cols: 3, rows: 6 },
  84: { cols: 3, rows: 6 },
  85: { cols: 3, rows: 6 },
  86: { cols: 3, rows: 6 },
  87: { cols: 3, rows: 6 },
  88: { cols: 3, rows: 6 },
  89: { cols: 3, rows: 6 },
  90: { cols: 3, rows: 6 },
  91: { cols: 3, rows: 6 },
  92: { cols: 3, rows: 6 },
  93: { cols: 3, rows: 6 },
  94: { cols: 3, rows: 6 },
  95: { cols: 3, rows: 6 },
  96: { cols: 3, rows: 6 },
  97: { cols: 3, rows: 6 },
  98: { cols: 3, rows: 6 },
  99: { cols: 3, rows: 6 },
  100: { cols: 3, rows: 6 },
};

/**
 * Verilen seviyenin statik ızgara boyutunu (cols × rows) döndürür.
 * Listede yoksa veya geçersizse varsayılan 3×6 boyutuna düşer.
 */
export function getCampaignLevelGrid(levelId: number): GridDimensions {
  const configured = CAMPAIGN_LEVEL_GRIDS[levelId];
  if (!configured) {
    return CAMPAIGN_GRID;
  }
  const cols = Math.max(2, Math.floor(configured.cols));
  const rows = Math.max(2, Math.floor(configured.rows));
  return { cols, rows };
}
