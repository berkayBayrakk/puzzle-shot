import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import type {
  CustomerInfo,
  PurchasesPackage,
} from 'react-native-purchases';
import {
  PRO_ENTITLEMENT_ID,
  REVENUECAT_API_KEY,
  type SubscriptionPlanId,
} from '../constants/subscriptionConfig';

type PurchasesModule = typeof import('react-native-purchases');

let cachedModule: PurchasesModule | null | undefined;
let isConfigured = false;

export interface NativeOfferingPackages {
  readonly monthly?: PurchasesPackage;
  readonly yearly?: PurchasesPackage;
}

/**
 * Expo Go / Web ortamında veya API anahtarı henüz tanımlanmadığında
 * çökmeden null döner; native build + geçerli key ile gerçek RevenueCat SDK'sını yükler.
 */
export function getRevenueCatModule(): PurchasesModule | null {
  if (cachedModule !== undefined) {
    return cachedModule;
  }

  if (
    Platform.OS === 'web' ||
    !REVENUECAT_API_KEY ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  ) {
    cachedModule = null;
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-purchases') as PurchasesModule;
    cachedModule = mod;
    return mod;
  } catch {
    cachedModule = null;
    return null;
  }
}

export function isRevenueCatReady(): boolean {
  return getRevenueCatModule() !== null;
}

export function hasActiveProEntitlement(info: CustomerInfo): boolean {
  return info.entitlements.active[PRO_ENTITLEMENT_ID] !== undefined;
}

export async function configureRevenueCat(
  onCustomerInfoUpdate: (isPro: boolean) => void
): Promise<{
  configured: boolean;
  isPro: boolean;
  packages: NativeOfferingPackages;
}> {
  const mod = getRevenueCatModule();
  if (!mod) {
    return { configured: false, isPro: false, packages: {} };
  }

  const Purchases = mod.default;

  try {
    if (!isConfigured) {
      Purchases.configure({ apiKey: REVENUECAT_API_KEY });
      isConfigured = true;
    }

    Purchases.addCustomerInfoUpdateListener((info) => {
      onCustomerInfoUpdate(hasActiveProEntitlement(info));
    });

    const [customerInfo, offerings] = await Promise.all([
      Purchases.getCustomerInfo(),
      Purchases.getOfferings(),
    ]);

    const currentOffering = offerings.current;
    const packages: NativeOfferingPackages = {
      monthly: currentOffering?.monthly ?? undefined,
      yearly: currentOffering?.annual ?? undefined,
    };

    return {
      configured: true,
      isPro: hasActiveProEntitlement(customerInfo),
      packages,
    };
  } catch {
    return { configured: false, isPro: false, packages: {} };
  }
}

export async function purchaseNativePlan(
  planId: SubscriptionPlanId,
  packages: NativeOfferingPackages
): Promise<{ success: boolean; canceled: boolean; isPro: boolean }> {
  const mod = getRevenueCatModule();
  const targetPkg = planId === 'yearly' ? packages.yearly : packages.monthly;
  if (!mod || !targetPkg) {
    return { success: false, canceled: false, isPro: false };
  }

  try {
    const { customerInfo } = await mod.default.purchasePackage(targetPkg);
    const isPro = hasActiveProEntitlement(customerInfo);
    return { success: isPro, canceled: false, isPro };
  } catch (err) {
    const purchaseErr = err as { userCancelled?: boolean } | null;
    return {
      success: false,
      canceled: Boolean(purchaseErr?.userCancelled),
      isPro: false,
    };
  }
}

export async function restoreNativePurchases(): Promise<{
  success: boolean;
  isPro: boolean;
}> {
  const mod = getRevenueCatModule();
  if (!mod) {
    return { success: false, isPro: false };
  }

  try {
    const info = await mod.default.restorePurchases();
    return { success: true, isPro: hasActiveProEntitlement(info) };
  } catch {
    return { success: false, isPro: false };
  }
}
