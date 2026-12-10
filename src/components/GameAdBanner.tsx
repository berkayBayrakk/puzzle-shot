import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BANNER_AD_UNIT_ID } from '../constants/adConfig';
import { getGoogleMobileAdsModule } from '../services/adMob';
import { useSubscription } from '../state/subscriptionStore';
import { useTheme } from '../state/themeStore';

export const GAME_BANNER_HEIGHT = 54;

/**
 * Level içerisindeyken sayfanın en altında sabit duran AdMob Banner bileşeni.
 * - Pro abonelerde tamamen gizlenir.
 * - Development / Production build'de gerçek native ANCHORED_ADAPTIVE_BANNER gösterir.
 * - Expo Go ortamında çökmeden yalnızca geliştirme yerleşim çubuğu gösterir.
 */
const GameAdBannerComponent: React.FC = () => {
  const { colors } = useTheme();
  const { isPro } = useSubscription();
  const [hasFailed, setHasFailed] = useState(false);

  if (isPro) {
    return null;
  }

  const ads = getGoogleMobileAdsModule();

  if (!ads) {
    if (!__DEV__) return null;
    return (
      <View
        style={[
          styles.bannerSlot,
          {
            backgroundColor: colors.surfaceMuted,
            borderTopColor: colors.borderStrong,
          },
        ]}
      >
        <Text style={[styles.devLabel, { color: colors.textMuted }]}>
          AdMob Banner (Dev Build)
        </Text>
      </View>
    );
  }

  if (hasFailed) {
    return null;
  }

  const { BannerAd, BannerAdSize } = ads;

  return (
    <View
      style={[
        styles.bannerSlot,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      ]}
    >
      <BannerAd
        unitId={BANNER_AD_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true,
        }}
        onAdFailedToLoad={() => setHasFailed(true)}
      />
    </View>
  );
};

export const GameAdBanner = React.memo(GameAdBannerComponent);

const styles = StyleSheet.create({
  bannerSlot: {
    width: '100%',
    minHeight: GAME_BANNER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
  },
  devLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
});
