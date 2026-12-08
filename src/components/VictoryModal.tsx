import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { GridSize, PuzzleSource } from '../types/puzzle';
import { formatDuration } from '../utils/puzzleLogic';
import { PuzzleTileContent } from './PuzzleTileContent';

interface VictoryModalProps {
  visible: boolean;
  gridSize: GridSize;
  source: PuzzleSource;
  elapsedSeconds: number;
  attempts: number;
  onPlayAgain: () => void;
  onBackHome: () => void;
}

const MINI_PREVIEW_SIZE = 112;

export const VictoryModal: React.FC<VictoryModalProps> = ({
  visible,
  gridSize,
  source,
  elapsedSeconds,
  attempts,
  onPlayAgain,
  onBackHome,
}) => {
  const pieceCount = gridSize * gridSize;
  const miniPreviewGrid: GridSize = gridSize === 10 ? 5 : gridSize;
  const miniTileSize = MINI_PREVIEW_SIZE / miniPreviewGrid;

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
            <Ionicons name="trophy" size={34} color="#FBBF24" />
          </View>

          <Text style={styles.title}>Tebrikler!</Text>
          <Text style={styles.subtitle}>
            {gridSize}×{gridSize} ({pieceCount} parça) yapbozu başarıyla tamamladın.
          </Text>

          <View style={styles.previewFrame}>
            {source.kind === 'image' ? (
              <Image
                source={{ uri: source.uri }}
                resizeMode="cover"
                style={{ width: MINI_PREVIEW_SIZE, height: MINI_PREVIEW_SIZE }}
              />
            ) : (
              <View style={styles.proceduralMiniGrid}>
                {Array.from({ length: miniPreviewGrid * miniPreviewGrid }).map(
                  (_, index) => {
                    const row = Math.floor(index / miniPreviewGrid);
                    const col = index % miniPreviewGrid;
                    return (
                      <PuzzleTileContent
                        key={`${row}-${col}`}
                        source={source}
                        row={row}
                        col={col}
                        gridSize={miniPreviewGrid}
                        tileSize={miniTileSize}
                      />
                    );
                  }
                )}
              </View>
            )}
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Süre</Text>
              <Text style={styles.statValue}>
                {formatDuration(elapsedSeconds)}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Zorluk</Text>
              <Text style={styles.statValue}>
                {gridSize}×{gridSize}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Hamle</Text>
              <Text style={styles.statValue}>{attempts}</Text>
            </View>
          </View>

          <View style={styles.actions}>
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

            <Pressable
              onPress={onBackHome}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Ana Menüye Dön</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  trophyCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(251, 191, 36, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 24,
    fontWeight: '900',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 18,
  },
  previewFrame: {
    width: MINI_PREVIEW_SIZE,
    height: MINI_PREVIEW_SIZE,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#38BDF8',
    marginBottom: 18,
  },
  proceduralMiniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: MINI_PREVIEW_SIZE,
    height: MINI_PREVIEW_SIZE,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#0F172A',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 20,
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
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
});
