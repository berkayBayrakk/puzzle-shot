import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { startCustomGame } from '../state/gameStore';
import { DIFFICULTY_OPTIONS, type GridSize } from '../types/puzzle';
import {
  captureImageWithCamera,
  pickImageFromGallery,
} from '../utils/imagePrep';

type LoadingAction = 'gallery' | 'camera' | null;

export default function CustomPuzzleScreen() {
  const [selectedGrid, setSelectedGrid] = useState<GridSize>(5);
  const [loadingAction, setLoadingAction] = useState<LoadingAction>(null);

  const launchProceduralGame = (fallbackNotice?: string) => {
    startCustomGame({
      source: { kind: 'procedural', seed: 0 },
      gridSize: selectedGrid,
      fallbackNotice,
    });
    router.push('/game');
  };

  const handleGalleryPress = async () => {
    if (loadingAction) return;
    setLoadingAction('gallery');
    try {
      const outcome = await pickImageFromGallery();
      if (outcome.status === 'success') {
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
    setLoadingAction('camera');
    try {
      const outcome = await captureImageWithCamera();
      if (outcome.status === 'success') {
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
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Ana sayfaya dön"
        >
          <Ionicons name="chevron-back" size={22} color="#F8FAFC" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Serbest Mod</Text>
          <Text style={styles.headerSubtitle}>
            Kendi fotoğrafınla kare (1:1) Jigsaw oluştur
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Zorluk Seçimi */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>1. Zorluk Seviyesi</Text>
            <Text style={styles.sectionHint}>Maks. 10×10 (100 parça)</Text>
          </View>

          <View style={styles.difficultyList}>
            {DIFFICULTY_OPTIONS.map((option) => {
              const isSelected = option.size === selectedGrid;
              return (
                <Pressable
                  key={option.size}
                  onPress={() => setSelectedGrid(option.size)}
                  style={({ pressed }) => [
                    styles.difficultyCard,
                    isSelected && {
                      borderColor: option.accentColor,
                      backgroundColor: 'rgba(30, 41, 59, 0.95)',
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
                            : '#334155',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.gridBadgeText,
                          isSelected && styles.gridBadgeTextSelected,
                        ]}
                      >
                        {option.size}×{option.size}
                      </Text>
                    </View>
                    <View style={styles.difficultyMeta}>
                      <Text style={styles.difficultyLabel}>{option.label}</Text>
                      <Text style={styles.difficultyDesc}>
                        {option.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.pieceCountPill}>
                    <Text style={styles.pieceCountText}>
                      {option.pieceCount} Parça
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 2. Görsel Kaynağı */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Görsel Seç ve Başla</Text>

          <View style={styles.sourceButtons}>
            <Pressable
              onPress={handleGalleryPress}
              disabled={loadingAction !== null}
              style={({ pressed }) => [
                styles.actionCard,
                styles.primaryAction,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.actionIconBox, styles.galleryIconBox]}>
                {loadingAction === 'gallery' ? (
                  <ActivityIndicator color="#0F172A" />
                ) : (
                  <Ionicons name="images" size={24} color="#0F172A" />
                )}
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.primaryActionTitle}>Galeriden Seç</Text>
                <Text style={styles.primaryActionSubtitle}>
                  Fotoğrafın 1:1 kare kırpılır ve {selectedGrid}×{selectedGrid}{' '}
                  bölünür
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#0F172A" />
            </Pressable>

            <Pressable
              onPress={handleCameraPress}
              disabled={loadingAction !== null}
              style={({ pressed }) => [
                styles.actionCard,
                styles.secondaryAction,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.actionIconBox, styles.cameraIconBox]}>
                {loadingAction === 'camera' ? (
                  <ActivityIndicator color="#F8FAFC" />
                ) : (
                  <Ionicons name="camera" size={24} color="#F8FAFC" />
                )}
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.secondaryActionTitle}>Kamerayla Çek</Text>
                <Text style={styles.secondaryActionSubtitle}>
                  Anlık kare çek ve hemen yapboza dönüştür
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
            </Pressable>

            <Pressable
              onPress={handleQuickTestPress}
              disabled={loadingAction !== null}
              style={({ pressed }) => [
                styles.actionCard,
                styles.quickTestAction,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.actionIconBox, styles.quickTestIconBox]}>
                <Ionicons name="grid" size={22} color="#FBBF24" />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.secondaryActionTitle}>
                  Hızlı Test (Hazır Renkli Izgara)
                </Text>
                <Text style={styles.secondaryActionSubtitle}>
                  İzin gerekmeden renk geçişli numaralı ızgarayla hemen başla
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#FBBF24" />
            </Pressable>
          </View>
        </View>
      </ScrollView>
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
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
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
  headerText: {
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sectionTitle: {
    color: '#F1F5F9',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionHint: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  difficultyList: {
    gap: 10,
  },
  difficultyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#334155',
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
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '800',
  },
  gridBadgeTextSelected: {
    color: '#0F172A',
  },
  difficultyMeta: {
    flex: 1,
    gap: 2,
  },
  difficultyLabel: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '800',
  },
  difficultyDesc: {
    color: '#94A3B8',
    fontSize: 12,
  },
  pieceCountPill: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#334155',
  },
  pieceCountText: {
    color: '#CBD5E1',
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
    gap: 14,
  },
  primaryAction: {
    backgroundColor: '#38BDF8',
  },
  secondaryAction: {
    backgroundColor: '#1E293B',
    borderWidth: 1.5,
    borderColor: '#334155',
  },
  quickTestAction: {
    backgroundColor: '#1E293B',
    borderWidth: 1.5,
    borderColor: 'rgba(251, 191, 36, 0.45)',
  },
  actionIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryIconBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
  },
  cameraIconBox: {
    backgroundColor: '#6366F1',
  },
  quickTestIconBox: {
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
  },
  actionTextGroup: {
    flex: 1,
    gap: 2,
  },
  primaryActionTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '800',
  },
  primaryActionSubtitle: {
    color: '#0C4A6E',
    fontSize: 12,
    fontWeight: '600',
  },
  secondaryActionTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryActionSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
