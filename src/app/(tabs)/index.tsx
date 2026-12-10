import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  StarBalanceButton,
  WatchAdRewardModal,
} from '../../components/WatchAdRewardModal';
import {
  CAMPAIGN_THEMES,
  getThemeLevelCount,
  type CampaignThemeMeta,
} from '../../constants/levelConfig';
import {
  getThemeProgress,
  isThemeUnlocked,
  unlockCampaignTheme,
  useLevelProgress,
} from '../../state/levelProgressStore';
import { useSubscription } from '../../state/subscriptionStore';
import { useTheme } from '../../state/themeStore';

export default function CampaignTabScreen() {
  const { colors } = useTheme();
  const progress = useLevelProgress();
  const { isPro } = useSubscription();
  const [showWatchAdModal, setShowWatchAdModal] = useState(false);

  const navigateToTheme = (themeId: number) => {
    router.push({
      pathname: '/theme/[themeId]',
      params: { themeId: String(themeId) },
    });
  };

  const handlePressTheme = (theme: CampaignThemeMeta) => {
    if (isPro || isThemeUnlocked(progress, theme.id)) {
      navigateToTheme(theme.id);
      return;
    }

    if (progress.points < theme.requiredPoint) {
      Alert.alert(
        theme.title,
        `Bu temayı açmak için ${theme.requiredPoint} yıldız gerekli.`
      );
      return;
    }

    Alert.alert(
      theme.title,
      `${theme.requiredPoint} yıldız harcayarak bu temayı açmak istiyor musun?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Aç',
          onPress: () => {
            if (unlockCampaignTheme(theme.id)) {
              navigateToTheme(theme.id);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      {/* Üst Başlık: Sağda yıldız puanı */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <View
            style={[
              styles.logoGrid,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={[styles.logoCell, { backgroundColor: '#38BDF8' }]} />
            <View style={[styles.logoCell, { backgroundColor: '#818CF8' }]} />
            <View style={[styles.logoCell, { backgroundColor: '#34D399' }]} />
            <View style={[styles.logoCell, { backgroundColor: '#FBBF24' }]} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Campaign
          </Text>
          <StarBalanceButton
            points={progress.points}
            onPress={() => setShowWatchAdModal(true)}
          />
        </View>
      </View>

      {/* Alt Campaign Tema Kartları */}
      <ScrollView
        contentContainerStyle={styles.cardList}
        showsVerticalScrollIndicator={false}
      >
        {CAMPAIGN_THEMES.map((theme) => {
          const unlocked = isPro || isThemeUnlocked(progress, theme.id);
          const themeProgress = getThemeProgress(progress, theme.id);
          const levelCount = getThemeLevelCount(theme.id);
          const completedCount = themeProgress.completedLevels.length;
          const percent =
            levelCount > 0 ? Math.round((completedCount / levelCount) * 100) : 0;
          const isThemeDone =
            unlocked && completedCount >= levelCount && levelCount > 0;
          const canAffordUnlock =
            !unlocked && progress.points >= theme.requiredPoint;

          return (
            <Pressable
              key={theme.id}
              onPress={() => handlePressTheme(theme)}
              style={({ pressed }) => [
                styles.themeCard,
                {
                  backgroundColor: unlocked ? colors.surface : colors.lockedBg,
                  borderColor: isThemeDone
                    ? colors.successSoftBorder
                    : canAffordUnlock
                      ? colors.warningSoftBorder
                      : colors.borderStrong,
                  opacity: unlocked ? 1 : 0.88,
                },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={
                unlocked
                  ? `${theme.title}, ${completedCount} / ${levelCount}`
                  : `${theme.title}, kilitli, ${theme.requiredPoint} yıldız`
              }
            >
              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.themeIconBox,
                    {
                      backgroundColor: unlocked
                        ? theme.accentColor
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  <Ionicons
                    name={unlocked ? theme.icon : 'lock-closed'}
                    size={24}
                    color={unlocked ? '#FFFFFF' : colors.lockedText}
                  />
                </View>

                <Text
                  style={[
                    styles.themeTitle,
                    {
                      color: unlocked ? colors.textPrimary : colors.textMuted,
                    },
                  ]}
                >
                  {theme.title}
                </Text>

                <View style={styles.cardRight}>
                  {unlocked ? (
                    <>
                      <View
                        style={[
                          styles.countPill,
                          {
                            backgroundColor: isThemeDone
                              ? colors.successSoftBg
                              : colors.surfaceMuted,
                            borderColor: isThemeDone
                              ? colors.successSoftBorder
                              : colors.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.countPillText,
                            {
                              color: isThemeDone
                                ? colors.success
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {completedCount} / {levelCount}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={colors.textMuted}
                      />
                    </>
                  ) : (
                    <View
                      style={[
                        styles.lockCostPill,
                        {
                          backgroundColor: colors.warningSoftBg,
                          borderColor: colors.warningSoftBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name="lock-closed"
                        size={12}
                        color={colors.warning}
                      />
                      <Ionicons name="star" size={13} color={colors.warning} />
                      <Text
                        style={[
                          styles.starPillText,
                          { color: colors.warningText },
                        ]}
                      >
                        {theme.requiredPoint}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {unlocked && (
                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${percent}%`,
                        backgroundColor: theme.accentColor,
                      },
                    ]}
                  />
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      <WatchAdRewardModal
        visible={showWatchAdModal}
        onClose={() => setShowWatchAdModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoGrid: {
    width: 38,
    height: 38,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    padding: 4,
    borderRadius: 11,
    borderWidth: 1,
  },
  logoCell: {
    width: 12.5,
    height: 12.5,
    borderRadius: 3,
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  starPillText: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  cardList: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 14,
  },
  themeCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 16,
    gap: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  themeIconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '900',
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  lockCostPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
});
