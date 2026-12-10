import { Ionicons } from '@expo/vector-icons';
import { Canvas } from '@shopify/react-native-skia';
import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../state/themeStore';
import type { GameMode, PuzzleSource } from '../types/puzzle';
import { SkiaProceduralArtwork } from './SkiaJigsawArtwork';

interface VictoryModalProps {
  visible: boolean;
  mode: GameMode;
  themeTitle?: string;
  levelId?: number;
  cols: number;
  rows: number;
  source: PuzzleSource;
  attempts: number;
  earnedPoints?: number;
  hasNextLevel: boolean;
  onNextLevel?: () => void;
  onPlayAgain: () => void;
  onBackHome: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  visible,
  mode,
  themeTitle,
  levelId,
  cols,
  rows,
  source,
  attempts,
  earnedPoints = 0,
  hasNextLevel,
  onNextLevel,
  onPlayAgain,
  onBackHome,
}) => {
  const { colors } = useTheme();
  const maxPreviewSide = 136;
  const aspect = cols / Math.max(1, rows);
  const previewWidth =
    aspect >= 1 ? maxPreviewSide : Math.round(maxPreviewSide * aspect);
  const previewHeight =
    aspect >= 1 ? Math.round(maxPreviewSide / aspect) : maxPreviewSide;

  const isCampaign = mode === 'campaign' && levelId !== undefined;
  const titleText = isCampaign
    ? hasNextLevel
      ? `${themeTitle ? `${themeTitle} · ` : ''}Seviye ${levelId} Tamamlandı!`
      : `${themeTitle ?? 'Tema'} Tamamlandı!`
    : 'Tebrikler!';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <View
            style={[
              styles.trophyCircle,
              {
                backgroundColor: colors.warningSoftBg,
                borderColor: colors.warningSoftBorder,
              },
            ]}
          >
            <Ionicons name="trophy" size={32} color={colors.warning} />
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {titleText}
          </Text>

          {earnedPoints > 0 && (
            <View
              style={[
                styles.earnedStarPill,
                {
                  backgroundColor: colors.warningSoftBg,
                  borderColor: colors.warningSoftBorder,
                },
              ]}
            >
              <Ionicons name="star" size={16} color={colors.warning} />
              <Text
                style={[styles.earnedStarText, { color: colors.warningText }]}
              >
                +{earnedPoints}
              </Text>
            </View>
          )}

          <View
            style={[
              styles.previewFrame,
              {
                width: previewWidth,
                height: previewHeight,
                borderColor: colors.accent,
              },
            ]}
          >
            {source.kind === 'image' ? (
              <Image
                source={{ uri: source.uri }}
                resizeMode="cover"
                style={{ width: previewWidth, height: previewHeight }}
              />
            ) : source.kind === 'asset' ? (
              <Image
                source={source.asset}
                resizeMode="cover"
                style={{ width: previewWidth, height: previewHeight }}
              />
            ) : (
              <Canvas style={{ width: previewWidth, height: previewHeight }}>
                <SkiaProceduralArtwork
                  x={0}
                  y={0}
                  width={previewWidth}
                  height={previewHeight}
                  seed={source.seed}
                />
              </Canvas>
            )}
          </View>

          <View
            style={[
              styles.statsRow,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <View style={styles.statBox}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Izgara
              </Text>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {cols}×{rows}
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                { backgroundColor: colors.borderStrong },
              ]}
            />
            <View style={styles.statBox}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Hamle
              </Text>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {attempts}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            {isCampaign && hasNextLevel && onNextLevel ? (
              <Pressable
                onPress={onNextLevel}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: colors.accent },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.primaryButtonText,
                    { color: colors.accentText },
                  ]}
                >
                  Sonraki Seviye
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={colors.accentText}
                />
              </Pressable>
            ) : (
              <Pressable
                onPress={onPlayAgain}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: colors.accent },
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="refresh" size={18} color={colors.accentText} />
                <Text
                  style={[
                    styles.primaryButtonText,
                    { color: colors.accentText },
                  ]}
                >
                  Tekrar Oyna
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={onBackHome}
              style={({ pressed }) => [
                styles.secondaryButton,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.borderStrong,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.secondaryButtonText,
                  { color: colors.textPrimary },
                ]}
              >
                Ana Sayfa
              </Text>
            </Pressable>

            {isCampaign && hasNextLevel && (
              <Pressable
                onPress={onPlayAgain}
                style={({ pressed }) => [
                  styles.ghostButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.ghostButtonText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Bu Seviyeyi Tekrar Oyna
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  trophyCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(251, 191, 36, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 12,
  },
  earnedStarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 14,
  },
  earnedStarText: {
    fontSize: 15,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  previewFrame: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#38BDF8',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#0F172A',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 18,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#1E293B',
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  statValue: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  actions: {
    width: '100%',
    gap: 10,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#38BDF8',
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryButtonText: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
  },
  secondaryButtonText: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '700',
  },
  ghostButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  ghostButtonText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
});
