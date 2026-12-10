import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
            pressed && styles.buttonPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Geri dön"
        >
          <Ionicons name="chevron-back" size={22} color="#F8FAFC" />
        </Pressable>

        <View style={styles.centerStats}>
          <View style={styles.titleLine}>
            {titleBadge ? (
              <View style={styles.modePill}>
                <Text style={styles.modePillText}>{titleBadge}</Text>
              </View>
            ) : null}
            <Text style={styles.progressText}>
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
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Yakınlaştırmayı sıfırla"
            >
              <Text style={styles.zoomChipText}>
                {zoomLevel.toFixed(1)}x ↺
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={onHint}
            disabled={!canUseHint}
            style={({ pressed }) => [
              styles.hintButton,
              !canUseHint && styles.buttonDisabled,
              pressed && canUseHint && styles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="İpucu: rastgele bir parçayı yerleştir"
            accessibilityState={{ disabled: !canUseHint }}
          >
            <Ionicons name="bulb" size={15} color="#FBBF24" />
            <Text style={styles.hintLabel}>İpucu</Text>
          </Pressable>

          <Pressable
            onPress={onTogglePreview}
            style={({ pressed }) => [
              styles.previewButton,
              showPreview && styles.previewButtonActive,
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Orijinal resmi önizle"
          >
            <Ionicons
              name={showPreview ? 'eye-off' : 'eye'}
              size={16}
              color={showPreview ? '#0F172A' : '#F8FAFC'}
            />
            <Text
              style={[
                styles.previewLabel,
                showPreview && styles.previewLabelActive,
              ]}
            >
              Önizleme
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${progressPercent}%` },
          ]}
        />
      </View>
    </View>
  );
};

export const GameHud = React.memo(GameHudComponent);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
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
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerStats: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modePill: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  modePillText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '800',
  },
  progressText: {
    color: '#F8FAFC',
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
    backgroundColor: '#334155',
  },
  zoomChipText: {
    color: '#38BDF8',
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
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.42)',
  },
  hintLabel: {
    color: '#FDE68A',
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
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  previewButtonActive: {
    backgroundColor: '#38BDF8',
    borderColor: '#38BDF8',
  },
  previewLabel: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  previewLabelActive: {
    color: '#0F172A',
  },
  buttonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#1E293B',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#38BDF8',
  },
});
