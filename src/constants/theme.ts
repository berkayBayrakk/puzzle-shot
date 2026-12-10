export type ThemeMode = 'light' | 'dark';

export interface AppThemeColors {
  readonly background: string;
  readonly surface: string;
  readonly surfaceMuted: string;
  readonly workspaceBg: string;
  readonly boardBg: string;
  readonly boardFrameStroke: string;
  readonly boardGuideStroke: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textMuted: string;
  readonly accent: string;
  readonly accentText: string;
  readonly accentSubtext: string;
  readonly accentSoftBg: string;
  readonly accentSoftBorder: string;
  readonly success: string;
  readonly successSoftBg: string;
  readonly successSoftBorder: string;
  readonly warning: string;
  readonly warningText: string;
  readonly warningSoftBg: string;
  readonly warningSoftBorder: string;
  readonly lockedBg: string;
  readonly lockedText: string;
  readonly tabInactive: string;
  readonly backdrop: string;
  readonly statusBar: 'light' | 'dark';
}

export const LIGHT_THEME_COLORS: AppThemeColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  workspaceBg: '#E2E8F0',
  boardBg: '#F1F5F9',
  boardFrameStroke: 'rgba(71, 85, 105, 0.45)',
  boardGuideStroke: 'rgba(100, 116, 139, 0.34)',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  accent: '#0284C7',
  accentText: '#FFFFFF',
  accentSubtext: '#E0F2FE',
  accentSoftBg: 'rgba(2, 132, 199, 0.10)',
  accentSoftBorder: 'rgba(2, 132, 199, 0.38)',
  success: '#059669',
  successSoftBg: 'rgba(16, 185, 129, 0.12)',
  successSoftBorder: 'rgba(16, 185, 129, 0.42)',
  warning: '#D97706',
  warningText: '#92400E',
  warningSoftBg: 'rgba(245, 158, 11, 0.13)',
  warningSoftBorder: 'rgba(245, 158, 11, 0.42)',
  lockedBg: '#E2E8F0',
  lockedText: '#94A3B8',
  tabInactive: '#64748B',
  backdrop: 'rgba(15, 23, 42, 0.55)',
  statusBar: 'dark',
};

export const DARK_THEME_COLORS: AppThemeColors = {
  background: '#0F172A',
  surface: '#1E293B',
  surfaceMuted: '#0F172A',
  workspaceBg: '#0B1220',
  boardBg: '#0F172A',
  boardFrameStroke: 'rgba(148, 163, 184, 0.35)',
  boardGuideStroke: 'rgba(148, 163, 184, 0.24)',
  border: '#1E293B',
  borderStrong: '#334155',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  accent: '#38BDF8',
  accentText: '#0F172A',
  accentSubtext: '#0C4A6E',
  accentSoftBg: 'rgba(56, 189, 248, 0.15)',
  accentSoftBorder: 'rgba(56, 189, 248, 0.42)',
  success: '#34D399',
  successSoftBg: 'rgba(16, 185, 129, 0.12)',
  successSoftBorder: 'rgba(52, 211, 153, 0.55)',
  warning: '#FBBF24',
  warningText: '#FDE68A',
  warningSoftBg: 'rgba(251, 191, 36, 0.12)',
  warningSoftBorder: 'rgba(251, 191, 36, 0.42)',
  lockedBg: '#111827',
  lockedText: '#475569',
  tabInactive: '#64748B',
  backdrop: 'rgba(2, 6, 23, 0.82)',
  statusBar: 'light',
};

export function getThemeColors(mode: ThemeMode): AppThemeColors {
  return mode === 'dark' ? DARK_THEME_COLORS : LIGHT_THEME_COLORS;
}
