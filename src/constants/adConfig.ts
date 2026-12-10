import { Platform } from 'react-native';

/**
 * Tam ekran (süreli / Rewarded Video) AdMob Ad Unit ID'leri (`/` işaretli).
 * Yayına çıkmadan önce kendi AdMob üretim ID'lerinizle değiştirin.
 */
const FULLSCREEN_AD_IDS = {
  ios: 'ca-app-pub-3940256099942544/1712485313',
  android: 'ca-app-pub-3940256099942544/5224354917',
} as const;

/**
 * Level içi alt sabit Banner AdMob Ad Unit ID'leri (`/` işaretli).
 * Yayına çıkmadan önce kendi AdMob Banner ID'lerinizle değiştirin.
 */
const BANNER_AD_IDS = {
  ios: 'ca-app-pub-3940256099942544/2934735716',
  android: 'ca-app-pub-3940256099942544/6300978111',
} as const;

export const FULLSCREEN_AD_UNIT_ID =
  Platform.OS === 'android'
    ? FULLSCREEN_AD_IDS.android
    : FULLSCREEN_AD_IDS.ios;

export const BANNER_AD_UNIT_ID =
  Platform.OS === 'android' ? BANNER_AD_IDS.android : BANNER_AD_IDS.ios;

/** Level içindeyken periyodik tam ekran reklam aralığı: 5 dakika. */
export const IN_LEVEL_AD_INTERVAL_MS = 5 * 60 * 1000;

/** Ödüllü reklamı sonuna kadar izleyip kapatınca kazanılan yıldız sayısı. */
export const WATCH_AD_REWARD_POINTS = 3 as const;
