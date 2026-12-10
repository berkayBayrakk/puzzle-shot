import { Platform } from 'react-native';

export type SubscriptionPlanId = 'monthly' | 'yearly';

/**
 * RevenueCat Public SDK API anahtarları.
 * RevenueCat paneli -> Project Settings -> API Keys altından alıp buraya ekleyin:
 * - iOS:     `appl_...`
 * - Android: `goog_...`
 *
 * Anahtarlar boşken veya Expo Go ortamında yerel test/önizleme modu çalışır.
 */
const REVENUECAT_API_KEYS = {
  ios: '',
  android: '',
} as const;

export const REVENUECAT_API_KEY =
  Platform.OS === 'android'
    ? REVENUECAT_API_KEYS.android
    : REVENUECAT_API_KEYS.ios;

/** RevenueCat panelinde tanımlanan Entitlement kimliği. */
export const PRO_ENTITLEMENT_ID = 'pro' as const;

export interface SubscriptionPlanMeta {
  readonly id: SubscriptionPlanId;
  readonly title: string;
  readonly fallbackPrice: string;
  readonly periodLabel: string;
  readonly badge?: string;
}

export const SUBSCRIPTION_PLANS: readonly SubscriptionPlanMeta[] = [
  {
    id: 'yearly',
    title: 'Yıllık',
    fallbackPrice: '₺349,99',
    periodLabel: '/ yıl',
    badge: 'En Avantajlı',
  },
  {
    id: 'monthly',
    title: 'Aylık',
    fallbackPrice: '₺49,99',
    periodLabel: '/ ay',
  },
] as const;

/** Apple / Google mağaza incelemesi için gerekli yasal bağlantılar. */
export const LEGAL_URLS = {
  privacyPolicy: 'https://example.com/puzzle-shot/privacy',
  termsOfUse: 'https://example.com/puzzle-shot/terms',
} as const;
