import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getCampaignLevelConfig,
  getCampaignThemeById,
  getThemeLevelIds,
} from '../../constants/levelConfig';
import { hasCustomLevelImage } from '../../constants/levelImages';
import type { AppThemeColors } from '../../constants/theme';
import { startCampaignLevel } from '../../state/gameStore';
import {
  getThemeProgress,
  useLevelProgress,
} from '../../state/levelProgressStore';
import { useTheme } from '../../state/themeStore';

const NUM_COLUMNS = 2;
const ROW_HEIGHT = 104;

interface LevelCellProps {
  levelId: number;
  gridLabel: string;
  rewardPoint: number;
  isUnlocked: boolean;
  isCompleted: boolean;
  isCurrent: boolean;
  hasImage: boolean;
  accentColor: string;
  colors: AppThemeColors;
  onSelect: (levelId: number) => void;
}

const LevelCell = React.memo<LevelCellProps>(
  ({
    levelId,
    gridLabel,
    rewardPoint,
    isUnlocked,
    isCompleted,
    isCurrent,
    hasImage,
    accentColor,
    colors,
    onSelect,
  }) => {
    const handlePress = useCallback(() => {
      if (!isUnlocked) return;
      onSelect(levelId);
    }, [isUnlocked, levelId, onSelect]);

    return (
      <View style={styles.cellWrapper}>
        <Pressable
          onPress={handlePress}
          disabled={!isUnlocked}
          style={({ pressed }) => [
            styles.levelCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
            isCompleted && {
              borderColor: colors.successSoftBorder,
              backgroundColor: colors.successSoftBg,
            },
            isCurrent && {
              borderColor: accentColor,
              backgroundColor: colors.accentSoftBg,
            },
            !isUnlocked && {
              backgroundColor: colors.lockedBg,
              borderColor: colors.border,
              opacity: 0.72,
            },
            pressed && isUnlocked && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !isUnlocked }}
          accessibilityLabel={`Seviye ${levelId}`}
        >
          <View style={styles.levelTopRow}>
            {hasImage && isUnlocked ? (
              <Ionicons name="image" size={12} color={colors.textSecondary} />
            ) : (
              <View style={styles.dotSpacer} />
            )}
            {isCompleted ? (
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={colors.success}
              />
            ) : !isUnlocked ? (
              <Ionicons
                name="lock-closed"
                size={14}
                color={colors.lockedText}
              />
            ) : isCurrent ? (
              <Ionicons name="play-circle" size={18} color={accentColor} />
            ) : null}
          </View>

          <Text
            style={[
              styles.levelTitle,
              { color: colors.textPrimary },
              !isUnlocked && { color: colors.lockedText },
              isCurrent && { color: accentColor },
            ]}
          >
            Seviye {levelId}
          </Text>

          <View style={styles.levelMetaRow}>
            <Text
              style={[
                styles.levelMeta,
                { color: colors.textMuted },
                isCompleted && { color: colors.success },
                isCurrent && { color: accentColor },
              ]}
            >
              {isUnlocked ? gridLabel : 'Kilitli'}
            </Text>
            {rewardPoint > 0 && (
              <View style={styles.rewardBadge}>
                <Ionicons
                  name="star"
                  size={11}
                  color={isCompleted ? colors.success : colors.warning}
                />
                <Text
                  style={[
                    styles.rewardText,
                    { color: isCompleted ? colors.success : colors.warningText },
                  ]}
                >
                  {rewardPoint}
                </Text>
              </View>
            )}
          </View>
        </Pressable>
      </View>
    );
  }
);

export default function ThemeLevelsScreen() {
  const params = useLocalSearchParams<{ themeId?: string }>();
  const themeId = Math.max(1, Number(params.themeId) || 1);
  const themeMeta = getCampaignThemeById(themeId);
  const themeTitle = themeMeta?.title ?? `Tema ${themeId}`;
  const themeAccent = themeMeta?.accentColor ?? '#0284C7';

  const { colors } = useTheme();
  const progress = useLevelProgress();
  const themeProgress = getThemeProgress(progress, themeId);

  const levelIds = useMemo(() => getThemeLevelIds(themeId), [themeId]);
  const completedSet = useMemo(
    () => new Set(themeProgress.completedLevels),
    [themeProgress.completedLevels]
  );

  const handleSelectLevel = useCallback(
    (levelId: number) => {
      startCampaignLevel(themeId, levelId);
      router.push('/game');
    },
    [themeId]
  );

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const handleContinue = useCallback(() => {
    handleSelectLevel(themeProgress.unlockedUpTo);
  }, [handleSelectLevel, themeProgress.unlockedUpTo]);

  const renderItem = useCallback<ListRenderItem<number>>(
    ({ item: levelId }) => {
      const isCompleted = completedSet.has(levelId);
      const isUnlocked = levelId <= themeProgress.unlockedUpTo;
      const isCurrent = levelId === themeProgress.unlockedUpTo && !isCompleted;
      const { cols, rows, point } = getCampaignLevelConfig(themeId, levelId);

      return (
        <LevelCell
          levelId={levelId}
          gridLabel={`${cols}×${rows}`}
          rewardPoint={point}
          isUnlocked={isUnlocked}
          isCompleted={isCompleted}
          isCurrent={isCurrent}
          hasImage={hasCustomLevelImage(themeId, levelId)}
          accentColor={themeAccent}
          colors={colors}
          onSelect={handleSelectLevel}
        />
      );
    },
    [
      completedSet,
      themeProgress.unlockedUpTo,
      themeId,
      themeAccent,
      colors,
      handleSelectLevel,
    ]
  );

  const keyExtractor = useCallback(
    (item: number) => `t${themeId}-l${item}`,
    [themeId]
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<number> | null | undefined, index: number) => ({
      length: ROW_HEIGHT,
      offset: ROW_HEIGHT * Math.floor(index / NUM_COLUMNS),
      index,
    }),
    []
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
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
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [
            styles.backButton,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.borderStrong,
            },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Geri dön"
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {themeTitle}
          </Text>
          <Text
            style={[styles.headerCount, { color: colors.textSecondary }]}
          >
            {themeProgress.completedLevels.length} / {levelIds.length}
          </Text>
        </View>

        <Pressable
          onPress={handleContinue}
          style={({ pressed }) => [
            styles.continuePill,
            { backgroundColor: themeAccent },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="play" size={14} color="#FFFFFF" />
          <Text style={styles.continuePillText}>
            Sv. {themeProgress.unlockedUpTo}
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={levelIds}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        numColumns={NUM_COLUMNS}
        getItemLayout={getItemLayout}
        contentContainerStyle={styles.gridContent}
        showsVerticalScrollIndicator={false}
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
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
  },
  headerCount: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  continuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
  },
  continuePillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  gridContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 28,
  },
  cellWrapper: {
    flex: 1,
    height: ROW_HEIGHT,
    padding: 6,
  },
  levelCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 18,
  },
  dotSpacer: {
    width: 12,
    height: 12,
  },
  levelTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  levelMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  levelMeta: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  rewardText: {
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
});
