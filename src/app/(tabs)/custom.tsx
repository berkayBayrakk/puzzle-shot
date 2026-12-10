import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { CUSTOM_PHOTO_COST } from '../../constants/levelConfig';
import { startCustomGame } from '../../state/gameStore';
import {
  spendPoints,
  useLevelProgress,
} from '../../state/levelProgressStore';
import { useSubscription } from '../../state/subscriptionStore';
import { useTheme } from '../../state/themeStore';
import { DIFFICULTY_OPTIONS, type GridSize } from '../../types/puzzle';
import {
  captureImageWithCamera,
  pickImageFromGallery,
} from '../../utils/imagePrep';

type LoadingAction = 'gallery' | 'camera' | null;

export default function CustomPuzzleTabScreen() {
  const { colors, isDark } = useTheme();
  const progress = useLevelProgress();
  const { isPro } = useSubscription();
  const [selectedGrid, setSelectedGrid] = useState<GridSize>(5);
  const [loadingAction, setLoadingAction] = useState<LoadingAction>(null);
  const [showWatchAdModal, setShowWatchAdModal] = useState(false);

  const canAffordPhoto = isPro || progress.points >= CUSTOM_PHOTO_COST;

  const launchProceduralGame = (fallbackNotice?: string) => {
    startCustomGame({
      source: { kind: 'procedural', seed: 0 },
      gridSize: selectedGrid,
      fallbackNotice,
    });
    router.push('/game');
  };

  const ensureCanAffordPhoto = (): boolean => {
    if (isPro || progress.points >= CUSTOM_PHOTO_COST) {
      return true;
    }
    Alert.alert(
      'Yetersiz Yıldız',
      `Fotoğraf eklemek için ${CUSTOM_PHOTO_COST} yıldız gerekli.`
    );
    return false;
  };

  const handleGalleryPress = async () => {
    if (loadingAction) return;
    if (!ensureCanAffordPhoto()) return;

    setLoadingAction('gallery');
    try {
      const outcome = await pickImageFromGallery();
      if (outcome.status === 'success') {
        if (!isPro && !spendPoints(CUSTOM_PHOTO_COST)) {
          ensureCanAffordPhoto();
          return;
        }
        startCustomGame({
          source: { kind: 'image', uri: outcome.uri },
          gridSize: selectedGrid,
        });
        router.push('/game');
      } else if (
        outcome.status === 'permission-denied' ||
        outcome.status === 'error'
      ) {
        launchProceduralGame(outcome.message);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCameraPress = async () => {
    if (loadingAction) return;
    if (!ensureCanAffordPhoto()) return;

    setLoadingAction('camera');
    try {
      const outcome = await captureImageWithCamera();
      if (outcome.status === 'success') {
        if (!isPro && !spendPoints(CUSTOM_PHOTO_COST)) {
          ensureCanAffordPhoto();
          return;
        }
        startCustomGame({
          source: { kind: 'image', uri: outcome.uri },
          gridSize: selectedGrid,
        });
        router.push('/game');
      } else if (
        outcome.status === 'permission-denied' ||
        outcome.status === 'error'
      ) {
        launchProceduralGame(outcome.message);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleQuickTestPress = () => {
    if (loadingAction) return;
    launchProceduralGame();
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Serbest Mod
        </Text>
        <StarBalanceButton
          points={progress.points}
          onPress={() => setShowWatchAdModal(true)}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Zorluk Seçimi */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Zorluk Seviyesi
          </Text>

          <View style={styles.difficultyList}>
            {DIFFICULTY_OPTIONS.map((option) => {
              const isSelected = option.size === selectedGrid;
              return (
                <Pressable
                  key={option.size}
                  onPress={() => setSelectedGrid(option.size)}
                  style={({ pressed }) => [
                    styles.difficultyCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isSelected
                        ? option.accentColor
                        : colors.borderStrong,
                    },
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                >
                  <View style={styles.difficultyLeft}>
                    <View
                      style={[
                        styles.gridBadge,
                        {
                          backgroundColor: isSelected
                            ? option.accentColor
                            : colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.gridBadgeText,
                          {
                            color: isSelected
                              ? '#FFFFFF'
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {option.size}×{option.size}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.difficultyLabel,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.pieceCountPill,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pieceCountText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {option.pieceCount} Parça
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Görsel Kaynağı */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Görsel Seç
          </Text>

          <View style={styles.sourceButtons}>
            <Pressable
              onPress={handleGalleryPress}
              disabled={loadingAction !== null}
              style={({ pressed }) => [
                styles.actionCard,
                {
                  backgroundColor: colors.accent,
                  opacity: canAffordPhoto ? 1 : 0.72,
                },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.actionIconBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(15, 23, 42, 0.16)'
                      : 'rgba(255, 255, 255, 0.22)',
                  },
                ]}
              >
                {loadingAction === 'gallery' ? (
                  <ActivityIndicator color={colors.accentText} />
                ) : (
                  <Ionicons name="images" size={24} color={colors.accentText} />
                )}
              </View>
              <Text
                style={[
                  styles.primaryActionTitle,
                  styles.actionTitleFlex,
                  { color: colors.accentText },
                ]}
              >
                Galeriden Seç
              </Text>
              <View
                style={[
                  styles.primaryCostPill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(15, 23, 42, 0.22)'
                      : 'rgba(255, 255, 255, 0.24)',
                  },
                ]}
              >
                {isPro ? (
                  <Text style={[styles.costText, { color: colors.accentText }]}>
                    PRO
                  </Text>
                ) : (
                  <>
                    <Ionicons name="star" size={13} color="#FBBF24" />
                    <Text
                      style={[styles.costText, { color: colors.accentText }]}
                    >
                      {CUSTOM_PHOTO_COST}
                    </Text>
                  </>
                )}
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.accentText}
              />
            </Pressable>

            <Pressable
              onPress={handleCameraPress}
              disabled={loadingAction !== null}
              style={({ pressed }) => [
                styles.actionCard,
                {
                  backgroundColor: colors.surface,
                  borderWidth: 1.5,
                  borderColor: colors.borderStrong,
                  opacity: canAffordPhoto ? 1 : 0.72,
                },
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.actionIconBox, styles.cameraIconBox]}>
                {loadingAction === 'camera' ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="camera" size={24} color="#FFFFFF" />
                )}
              </View>
              <Text
                style={[
                  styles.secondaryActionTitle,
                  styles.actionTitleFlex,
                  { color: colors.textPrimary },
                ]}
              >
                Kamerayla Çek
              </Text>
              <View
                style={[
                  styles.costPill,
                  {
                    backgroundColor: isPro
                      ? colors.successSoftBg
                      : colors.warningSoftBg,
                    borderColor: isPro
                      ? colors.successSoftBorder
                      : colors.warningSoftBorder,
                  },
                ]}
              >
                {isPro ? (
                  <Text style={[styles.costText, { color: colors.success }]}>
                    PRO
                  </Text>
                ) : (
                  <>
                    <Ionicons name="star" size={13} color={colors.warning} />
                    <Text
                      style={[styles.costText, { color: colors.warningText }]}
                    >
                      {CUSTOM_PHOTO_COST}
                    </Text>
                  </>
                )}
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.textMuted}
              />
            </Pressable>

            <Pressable
              onPress={handleQuickTestPress}
              disabled={loadingAction !== null}
              style={({ pressed }) => [
                styles.actionCard,
                {
                  backgroundColor: colors.surface,
                  borderWidth: 1.5,
                  borderColor: colors.warningSoftBorder,
                },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.actionIconBox,
                  { backgroundColor: colors.warningSoftBg },
                ]}
              >
                <Ionicons name="grid" size={22} color={colors.warning} />
              </View>
              <Text
                style={[
                  styles.secondaryActionTitle,
                  styles.actionTitleFlex,
                  { color: colors.textPrimary },
                ]}
              >
                Hızlı Test
              </Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.warning}
              />
            </Pressable>
          </View>
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  difficultyList: {
    gap: 10,
  },
  difficultyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
  },
  difficultyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  gridBadge: {
    width: 52,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridBadgeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  difficultyLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  pieceCountPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  pieceCountText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sourceButtons: {
    gap: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    gap: 12,
  },
  actionIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraIconBox: {
    backgroundColor: '#6366F1',
  },
  actionTitleFlex: {
    flex: 1,
  },
  primaryActionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryActionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  primaryCostPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  costPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  costText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
