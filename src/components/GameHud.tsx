import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../state/themeStore';

interface GameHudProps {
  titleBadge?: string;
  placedCount: number;
  totalCount: number;
  showPreview: boolean;
  zoomLevel: number;
  onBack: () => void;
  onHint: () => void;
  onTogglePreview: () => void;
  onResetZoom: () => void;
}

const GameHudComponent: React.FC<GameHudProps> = ({
  titleBadge,
  placedCount,
  totalCount,
  showPreview,
  zoomLevel,
  onBack,
  onHint,
  onTogglePreview,
  onResetZoom,
}) => {
  const { colors } = useTheme();
  const progressRatio = totalCount > 0 ? placedCount / totalCount : 0;
  const progressPercent = Math.round(progressRatio * 100);
  const isZoomed = zoomLevel > 1.05;
  const canUseHint = placedCount < totalCount;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
            pressed && styles.buttonPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Geri dön"
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.centerStats}>
          <View style={styles.titleLine}>
            {titleBadge ? (
              <View
                style={[
                  styles.modePill,
                  {
                    backgroundColor: colors.accentSoftBg,
                    borderColor: colors.accentSoftBorder,
                  },
                ]}
              >
                <Text style={[styles.modePillText, { color: colors.accent }]}>
                  {titleBadge}
                </Text>
              </View>
            ) : null}
            <Text style={[styles.progressText, { color: colors.textPrimary }]}>
              {placedCount} / {totalCount} Parça
            </Text>
          </View>
        </View>

        <View style={styles.rightActions}>
          {isZoomed && (
            <Pressable
              onPress={onResetZoom}
              style={({ pressed }) => [
                styles.zoomChip,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                },
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Yakınlaştırmayı sıfırla"
            >
              <Text style={[styles.zoomChipText, { color: colors.accent }]}>
                {zoomLevel.toFixed(1)}x ↺
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={onHint}
            disabled={!canUseHint}
            style={({ pressed }) => [
              styles.hintButton,
              {
                backgroundColor: colors.warningSoftBg,
                borderColor: colors.warningSoftBorder,
              },
              !canUseHint && styles.buttonDisabled,
              pressed && canUseHint && styles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="İpucu: rastgele bir parçayı yerleştir"
            accessibilityState={{ disabled: !canUseHint }}
          >
            <Ionicons name="bulb" size={15} color={colors.warning} />
            <Text style={[styles.hintLabel, { color: colors.warningText }]}>
              İpucu
            </Text>
          </Pressable>

          <Pressable
            onPress={onTogglePreview}
            style={({ pressed }) => [
              styles.previewButton,
              {
                backgroundColor: showPreview ? colors.accent : colors.surface,
                borderColor: showPreview ? colors.accent : colors.borderStrong,
              },
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Orijinal resmi önizle"
          >
            <Ionicons
              name={showPreview ? 'eye-off' : 'eye'}
              size={16}
              color={showPreview ? colors.accentText : colors.textPrimary}
            />
            <Text
              style={[
                styles.previewLabel,
                {
                  color: showPreview ? colors.accentText : colors.textPrimary,
                },
              ]}
            >
              Önizleme
            </Text>
          </Pressable>
        </View>
      </View>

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
              width: `${progressPercent}%`,
              backgroundColor: colors.accent,
            },
          ]}
        />
      </View>
    </View>
  );
};

export const GameHud = React.memo(GameHudComponent);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerStats: {
    flex: 1,
    alignItems: 'center',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modePill: {
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  modePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  progressText: {
    fontSize: 14,
    fontWeight: '800',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  zoomChip: {
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  zoomChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  hintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  hintLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
});
