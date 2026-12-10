import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import {
  SUBSCRIPTION_PLANS,
  type SubscriptionPlanId,
} from '../constants/subscriptionConfig';
import {
  configureRevenueCat,
  isRevenueCatReady,
  purchaseNativePlan,
  restoreNativePurchases,
  type NativeOfferingPackages,
} from '../services/revenueCat';

const DEV_PRO_STORAGE_KEY = 'puzzle_shot_pro_preview_v1';

export interface SubscriptionState {
  readonly isPro: boolean;
  readonly isNativeBillingReady: boolean;
  readonly isLoading: boolean;
  readonly isHydrated: boolean;
  readonly priceByPlan: Readonly<Record<SubscriptionPlanId, string>>;
}

const DEFAULT_PRICES: Record<SubscriptionPlanId, string> = {
  monthly:
    SUBSCRIPTION_PLANS.find((p) => p.id === 'monthly')?.fallbackPrice ??
    '₺49,99',
  yearly:
    SUBSCRIPTION_PLANS.find((p) => p.id === 'yearly')?.fallbackPrice ??
    '₺349,99',
};

let nativePackages: NativeOfferingPackages = {};

let subState: SubscriptionState = {
  isPro: false,
  isNativeBillingReady: false,
  isLoading: false,
  isHydrated: false,
  priceByPlan: DEFAULT_PRICES,
};

const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SubscriptionState {
  return subState;
}

/** React dışı servislerin (örn. AdMob) anlık Pro kontrolü yapması için. */
export function getIsProSnapshot(): boolean {
  return subState.isPro;
}

export async function initializeSubscription(): Promise<void> {
  if (isRevenueCatReady()) {
    const result = await configureRevenueCat((isPro) => {
      subState = { ...subState, isPro };
      emitChange();
    });

    if (result.configured) {
      nativePackages = result.packages;
      subState = {
        isPro: result.isPro,
        isNativeBillingReady: true,
        isLoading: false,
        isHydrated: true,
        priceByPlan: {
          monthly:
            result.packages.monthly?.product.priceString ??
            DEFAULT_PRICES.monthly,
          yearly:
            result.packages.yearly?.product.priceString ??
            DEFAULT_PRICES.yearly,
        },
      };
      emitChange();
      return;
    }
  }

  // Expo Go veya henüz API key girilmemiş ortamda yerel test önizleme durumu
  try {
    const saved = await AsyncStorage.getItem(DEV_PRO_STORAGE_KEY);
    subState = {
      ...subState,
      isPro: saved === 'true',
      isNativeBillingReady: false,
      isHydrated: true,
    };
  } catch {
    subState = { ...subState, isHydrated: true };
  }
  emitChange();
}

export async function purchaseSubscriptionPlan(
  planId: SubscriptionPlanId
): Promise<{ ok: boolean; canceled: boolean; message?: string }> {
  if (subState.isLoading) {
    return { ok: false, canceled: false };
  }

  subState = { ...subState, isLoading: true };
  emitChange();

  try {
    if (subState.isNativeBillingReady) {
      const result = await purchaseNativePlan(planId, nativePackages);
      subState = {
        ...subState,
        isPro: result.isPro || subState.isPro,
        isLoading: false,
      };
      emitChange();
      if (result.canceled) {
        return { ok: false, canceled: true };
      }
      if (!result.success) {
        return {
          ok: false,
          canceled: false,
          message: 'Satın alma tamamlanamadı.',
        };
      }
      return { ok: true, canceled: false };
    }

    // Expo Go / test modu: yerel Pro durumunu aktif et
    subState = { ...subState, isPro: true, isLoading: false };
    emitChange();
    await AsyncStorage.setItem(DEV_PRO_STORAGE_KEY, 'true').catch(() => {});
    return { ok: true, canceled: false };
  } catch {
    subState = { ...subState, isLoading: false };
    emitChange();
    return { ok: false, canceled: false, message: 'Bir hata oluştu.' };
  }
}

export async function restoreSubscriptionPurchases(): Promise<{
  restored: boolean;
  isPro: boolean;
}> {
  if (subState.isLoading) {
    return { restored: false, isPro: subState.isPro };
  }

  subState = { ...subState, isLoading: true };
  emitChange();

  try {
    if (subState.isNativeBillingReady) {
      const result = await restoreNativePurchases();
      subState = {
        ...subState,
        isPro: result.isPro,
        isLoading: false,
      };
      emitChange();
      return { restored: result.success && result.isPro, isPro: result.isPro };
    }

    const saved = await AsyncStorage.getItem(DEV_PRO_STORAGE_KEY).catch(
      () => null
    );
    const isPro = saved === 'true';
    subState = { ...subState, isPro, isLoading: false };
    emitChange();
    return { restored: isPro, isPro };
  } catch {
    subState = { ...subState, isLoading: false };
    emitChange();
    return { restored: false, isPro: subState.isPro };
  }
}

/** Yalnızca Expo Go / geliştirme testinde Pro durumunu kapatıp tekrar Free akışını denemek için. */
export async function resetDevProPreview(): Promise<void> {
  if (subState.isNativeBillingReady) return;
  subState = { ...subState, isPro: false };
  emitChange();
  await AsyncStorage.removeItem(DEV_PRO_STORAGE_KEY).catch(() => {});
}

export function useSubscription(): SubscriptionState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
