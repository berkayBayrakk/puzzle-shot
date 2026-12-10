import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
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
import { getCampaignLevelGrid } from '../constants/levelConfig';
import {
  hasCustomLevelImage,
  TOTAL_CAMPAIGN_LEVELS,
} from '../constants/levelImages';
import { startCampaignLevel } from '../state/gameStore';
import { useLevelProgress } from '../state/levelProgressStore';

const NUM_COLUMNS = 4;
const ROW_HEIGHT = 96;

const ALL_LEVEL_IDS: readonly number[] = Array.from(
  { length: TOTAL_CAMPAIGN_LEVELS },
  (_, index) => index + 1
);

interface LevelCellProps {
  levelId: number;
  gridLabel: string;
  isUnlocked: boolean;
  isCompleted: boolean;
  isCurrent: boolean;
  hasImage: boolean;
  onSelect: (levelId: number) => void;
}

const LevelCell = React.memo<LevelCellProps>(
  ({
    levelId,
    gridLabel,
    isUnlocked,
    isCompleted,
    isCurrent,
    hasImage,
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
            isCompleted && styles.levelCardCompleted,
            isCurrent && styles.levelCardCurrent,
            !isUnlocked && styles.levelCardLocked,
            pressed && isUnlocked && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !isUnlocked }}
          accessibilityLabel={
            isUnlocked
              ? `Seviye ${levelId}${isCompleted ? ', tamamlandı' : ''}`
              : `Seviye ${levelId}, kilitli`
          }
        >
          <View style={styles.levelTopRow}>
            {hasImage && isUnlocked ? (
              <Ionicons name="image" size={11} color="#94A3B8" />
            ) : (
              <View style={styles.dotSpacer} />
            )}
            {isCompleted ? (
              <Ionicons name="checkmark-circle" size={16} color="#34D399" />
            ) : !isUnlocked ? (
              <Ionicons name="lock-closed" size={13} color="#475569" />
            ) : isCurrent ? (
              <Ionicons name="play-circle" size={16} color="#38BDF8" />
            ) : null}
          </View>

          <Text
            style={[
              styles.levelNumber,
              !isUnlocked && styles.levelNumberLocked,
              isCurrent && styles.levelNumberCurrent,
            ]}
          >
            {levelId}
          </Text>

          <Text
            style={[
              styles.levelMeta,
              isCompleted && styles.levelMetaCompleted,
              isCurrent && styles.levelMetaCurrent,
            ]}
            numberOfLines={1}
          >
            {isCompleted
              ? gridLabel
              : isCurrent
                ? `${gridLabel} · OYNA`
                : isUnlocked
                  ? gridLabel
                  : 'Kilitli'}
          </Text>
        </Pressable>
      </View>
    );
  }
);

export default function LevelsScreen() {
  const progress = useLevelProgress();

  const completedSet = useMemo(
    () => new Set(progress.completedLevels),
    [progress.completedLevels]
  );

  const handleSelectLevel = useCallback((levelId: number) => {
    startCampaignLevel(levelId);
    router.push('/game');
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const handleContinue = useCallback(() => {
    handleSelectLevel(progress.unlockedUpTo);
  }, [handleSelectLevel, progress.unlockedUpTo]);

  const renderItem = useCallback<ListRenderItem<number>>(
    ({ item: levelId }) => {
      const isCompleted = completedSet.has(levelId);
      const isUnlocked = levelId <= progress.unlockedUpTo;
      const isCurrent = levelId === progress.unlockedUpTo && !isCompleted;
      const { cols, rows } = getCampaignLevelGrid(levelId);

      return (
        <LevelCell
          levelId={levelId}
          gridLabel={`${cols}×${rows}`}
          isUnlocked={isUnlocked}
          isCompleted={isCompleted}
          isCurrent={isCurrent}
          hasImage={hasCustomLevelImage(levelId)}
          onSelect={handleSelectLevel}
        />
      );
    },
    [completedSet, progress.unlockedUpTo, handleSelectLevel]
  );

  const keyExtractor = useCallback((item: number) => `level-${item}`, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<number> | null | undefined, index: number) => ({
      length: ROW_HEIGHT,
      offset: ROW_HEIGHT * Math.floor(index / NUM_COLUMNS),
      index,
    }),
    []
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Ana sayfaya dön"
        >
          <Ionicons name="chevron-back" size={22} color="#F8FAFC" />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Seviyeler</Text>
          <Text style={styles.headerSubtitle}>
            {progress.completedLevels.length} / {TOTAL_CAMPAIGN_LEVELS}{' '}
            Tamamlandı
          </Text>
        </View>

        <Pressable
          onPress={handleContinue}
          style={({ pressed }) => [
            styles.continuePill,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="play" size={13} color="#0F172A" />
          <Text style={styles.continuePillText}>
            Sv. {progress.unlockedUpTo}
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={ALL_LEVEL_IDS}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        numColumns={NUM_COLUMNS}
        getItemLayout={getItemLayout}
        contentContainerStyle={styles.gridContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={24}
        maxToRenderPerBatch={20}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 19,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  continuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#38BDF8',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  continuePillText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '800',
  },
  gridContent: {
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 28,
  },
  cellWrapper: {
    flex: 1,
    height: ROW_HEIGHT,
    padding: 5,
  },
  levelCard: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#1E293B',
    borderWidth: 1.5,
    borderColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelCardCompleted: {
    borderColor: 'rgba(52, 211, 153, 0.55)',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  levelCardCurrent: {
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
  },
  levelCardLocked: {
    backgroundColor: '#111827',
    borderColor: '#1E293B',
    opacity: 0.65,
  },
  levelTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 16,
  },
  dotSpacer: {
    width: 11,
    height: 11,
  },
  levelNumber: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  levelNumberLocked: {
    color: '#475569',
  },
  levelNumberCurrent: {
    color: '#38BDF8',
  },
  levelMeta: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  levelMetaCompleted: {
    color: '#34D399',
  },
  levelMetaCurrent: {
    color: '#38BDF8',
    letterSpacing: 0.5,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
});
