import { Ionicons } from '@expo/vector-icons';
import { Canvas } from '@shopify/react-native-skia';
import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { GameMode, PuzzleSource } from '../types/puzzle';
import { SkiaProceduralArtwork } from './SkiaJigsawArtwork';

interface VictoryModalProps {
  visible: boolean;
  mode: GameMode;
  levelId?: number;
  cols: number;
  rows: number;
  source: PuzzleSource;
  attempts: number;
  hasNextLevel: boolean;
  onNextLevel?: () => void;
  onPlayAgain: () => void;
  onBackHome: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  visible,
  mode,
  levelId,
  cols,
  rows,
  source,
  attempts,
  hasNextLevel,
  onNextLevel,
  onPlayAgain,
  onBackHome,
}) => {
  const pieceCount = cols * rows;
  const maxPreviewSide = 136;
  const aspect = cols / Math.max(1, rows);
  const previewWidth =
    aspect >= 1 ? maxPreviewSide : Math.round(maxPreviewSide * aspect);
  const previewHeight =
    aspect >= 1 ? Math.round(maxPreviewSide / aspect) : maxPreviewSide;

  const isCampaign = mode === 'campaign' && levelId !== undefined;
  const titleText = isCampaign
    ? hasNextLevel
      ? `Seviye ${levelId} Tamamlandı!`
      : 'Tüm 100 Seviye Tamamlandı!'
    : 'Tebrikler!';

  const subtitleText = isCampaign
    ? `${cols}×${rows} (${pieceCount} parça) bölümü başarıyla çözdün.`
    : `${cols}×${rows} (${pieceCount} parça) yapbozu başarıyla tamamladın.`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.trophyCircle}>
            <Ionicons name="trophy" size={32} color="#FBBF24" />
          </View>

          <Text style={styles.title}>{titleText}</Text>
          <Text style={styles.subtitle}>{subtitleText}</Text>

          <View
            style={[
              styles.previewFrame,
              { width: previewWidth, height: previewHeight },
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

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Izgara</Text>
              <Text style={styles.statValue}>
                {cols}×{rows}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Hamle</Text>
              <Text style={styles.statValue}>{attempts}</Text>
            </View>
          </View>

          <View style={styles.actions}>
            {isCampaign && hasNextLevel && onNextLevel ? (
              <Pressable
                onPress={onNextLevel}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.primaryButtonText}>Sonraki Seviye</Text>
                <Ionicons name="arrow-forward" size={18} color="#0F172A" />
              </Pressable>
            ) : (
              <Pressable
                onPress={onPlayAgain}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="refresh" size={18} color="#0F172A" />
                <Text style={styles.primaryButtonText}>Tekrar Oyna</Text>
              </Pressable>
            )}

            <Pressable
              onPress={onBackHome}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Ana Sayfa</Text>
            </Pressable>

            {isCampaign && hasNextLevel && (
              <Pressable
                onPress={onPlayAgain}
                style={({ pressed }) => [
                  styles.ghostButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.ghostButtonText}>Bu Seviyeyi Tekrar Oyna</Text>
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
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 16,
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
