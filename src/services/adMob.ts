import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { FULLSCREEN_AD_UNIT_ID } from '../constants/adConfig';
import { getIsProSnapshot } from '../state/subscriptionStore';

type GoogleMobileAdsModule = typeof import('react-native-google-mobile-ads');
type RewardedAdInstance = ReturnType<
  GoogleMobileAdsModule['RewardedAd']['createForAdRequest']
>;

let cachedModule: GoogleMobileAdsModule | null | undefined;
let isInitialized = false;
let rewardedAd: RewardedAdInstance | null = null;
let isAdLoaded = false;
let isAdLoading = false;
let isAdShowing = false;
let earnedRewardInCurrentShow = false;
let cleanupListeners: (() => void) | null = null;
let pendingAfterClose: ((earnedReward: boolean) => void) | null = null;

/**
 * Expo Go veya Web ortamında native AdMob modülü bulunmadığından çökme olmadan
 * güvenli şekilde çalışma kontrolü yapar. Development / Production build'de true döner.
 */
export function getGoogleMobileAdsModule(): GoogleMobileAdsModule | null {
  if (cachedModule !== undefined) {
    return cachedModule;
  }

  if (
    Platform.OS === 'web' ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  ) {
    cachedModule = null;
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-google-mobile-ads') as GoogleMobileAdsModule;
    cachedModule = mod;
    return mod;
  } catch {
    cachedModule = null;
    return null;
  }
}

export function isAdMobNativeAvailable(): boolean {
  return getGoogleMobileAdsModule() !== null;
}

export function isFullScreenAdReady(): boolean {
  return isAdMobNativeAvailable() && isAdLoaded && !isAdShowing;
}

function flushPendingAfterClose(earnedReward: boolean): void {
  const cb = pendingAfterClose;
  pendingAfterClose = null;
  earnedRewardInCurrentShow = false;
  cb?.(earnedReward);
}

/**
 * Tam ekran (süreli / Rewarded) reklamı arka planda önceden yükler.
 */
export function preloadFullScreenAd(): void {
  const ads = getGoogleMobileAdsModule();
  if (!ads) return;
  if (isAdLoaded || isAdLoading || isAdShowing) return;

  cleanupListeners?.();
  cleanupListeners = null;

  try {
    const ad = ads.RewardedAd.createForAdRequest(FULLSCREEN_AD_UNIT_ID, {
      requestNonPersonalizedAdsOnly: true,
    });
    rewardedAd = ad;
    isAdLoading = true;
    isAdLoaded = false;

    const unsubLoaded = ad.addAdEventListener(
      ads.RewardedAdEventType.LOADED,
      () => {
        isAdLoading = false;
        isAdLoaded = true;
      }
    );

    const unsubEarned = ad.addAdEventListener(
      ads.RewardedAdEventType.EARNED_REWARD,
      () => {
        earnedRewardInCurrentShow = true;
      }
    );

    const unsubClosed = ad.addAdEventListener(ads.AdEventType.CLOSED, () => {
      const didEarn = earnedRewardInCurrentShow;
      isAdShowing = false;
      isAdLoaded = false;
      isAdLoading = false;
      flushPendingAfterClose(didEarn);
      preloadFullScreenAd();
    });

    const unsubError = ad.addAdEventListener(ads.AdEventType.ERROR, () => {
      isAdLoading = false;
      isAdLoaded = false;
      isAdShowing = false;
      flushPendingAfterClose(false);
    });

    cleanupListeners = () => {
      unsubLoaded();
      unsubEarned();
      unsubClosed();
      unsubError();
    };

    ad.load();
  } catch {
    isAdLoading = false;
    isAdLoaded = false;
  }
}

/**
 * AdMob SDK'sını uygulama açılışında tek sefer başlatır ve ilk tam ekran reklamı yükler.
 */
export async function initializeAdMob(): Promise<void> {
  if (isInitialized) return;
  const ads = getGoogleMobileAdsModule();
  if (!ads) return;

  isInitialized = true;
  try {
    await ads.default().initialize();
    preloadFullScreenAd();
  } catch {
    isInitialized = false;
  }
}

/**
 * Yüklü tam ekran reklamı gösterir.
 * - `onFinished(earnedReward)`: Reklam çarpı (`×`) ile kapatıldığında çağrılır;
 *   kullanıcı videoyu sonuna kadar izlediyse `earnedReward === true` döner.
 * - Native SDK hazır değilse veya reklam yüklenmediyse `false` döner ve `onFinished(false)` çağrılır.
 */
export function showFullScreenAd(
  onFinished?: (earnedReward: boolean) => void,
  options?: { bypassPro?: boolean }
): boolean {
  if (!options?.bypassPro && getIsProSnapshot()) {
    onFinished?.(false);
    return false;
  }

  const ads = getGoogleMobileAdsModule();
  if (!ads || !rewardedAd || !isAdLoaded || isAdShowing) {
    preloadFullScreenAd();
    onFinished?.(false);
    return false;
  }

  isAdShowing = true;
  isAdLoaded = false;
  earnedRewardInCurrentShow = false;
  pendingAfterClose = onFinished ?? null;

  rewardedAd.show().catch(() => {
    isAdShowing = false;
    flushPendingAfterClose(false);
    preloadFullScreenAd();
  });

  return true;
}
