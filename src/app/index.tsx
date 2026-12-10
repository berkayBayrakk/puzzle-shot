import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCampaignLevelGrid } from '../constants/levelConfig';
import { TOTAL_CAMPAIGN_LEVELS } from '../constants/levelImages';
import { startCampaignLevel } from '../state/gameStore';
import { useLevelProgress } from '../state/levelProgressStore';

export default function HomeScreen() {
  const progress = useLevelProgress();
  const completedCount = progress.completedLevels.length;
  const progressPercent = Math.round(
    (completedCount / TOTAL_CAMPAIGN_LEVELS) * 100
  );
  const nextLevelToPlay = progress.unlockedUpTo;
  const nextGrid = getCampaignLevelGrid(nextLevelToPlay);
  const nextPieceCount = nextGrid.cols * nextGrid.rows;

  const handleOpenLevels = () => {
    router.push('/levels');
  };

  const handleQuickContinueLevel = () => {
    startCampaignLevel(nextLevelToPlay);
    router.push('/game');
  };

  const handleOpenCustom = () => {
    router.push('/custom');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Kodla çizilmiş minimal logo */}
        <View style={styles.hero}>
          <View style={styles.logoGrid}>
            <View style={[styles.logoCell, { backgroundColor: '#38BDF8' }]} />
            <View style={[styles.logoCell, { backgroundColor: '#818CF8' }]} />
            <View style={[styles.logoCell, { backgroundColor: '#34D399' }]} />
            <View style={[styles.logoCell, { backgroundColor: '#FBBF24' }]} />
          </View>
          <Text style={styles.title}>Puzzle Shot</Text>
          <Text style={styles.subtitle}>
            Klasik birbirine geçmeli Jigsaw deneyimi: 100 seviyelik serüvene
            atıl veya kendi fotoğrafınla özgürce oyna.
          </Text>
        </View>

        {/* İki Ana Oyun Modu */}
        <View style={styles.modesContainer}>
          {/* 1. Seviyeler (Campaign Mode) */}
          <Pressable
            onPress={handleOpenLevels}
            style={({ pressed }) => [
              styles.modeCard,
              styles.campaignCard,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Seviyeler modunu aç"
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.modeIconBox, styles.campaignIconBox]}>
                <Ionicons name="map" size={26} color="#0F172A" />
              </View>
              <View style={styles.badgeRow}>
                <View style={styles.campaignTag}>
                  <Text style={styles.campaignTagText}>
                    {nextGrid.cols}×{nextGrid.rows} · {nextPieceCount} Parça
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#0F172A" />
              </View>
            </View>

            <View style={styles.cardBody}>
              <Text style={styles.campaignTitle}>Seviyeler (Campaign Mode)</Text>
              <Text style={styles.campaignSubtitle}>
                1&apos;den 100&apos;e kadar kademeli dikey yapboz haritası.
                Seviye tamamladıkça yenileri açılır.
              </Text>
            </View>

            <View style={styles.progressSection}>
              <View style={styles.progressLabelRow}>
                <Text style={styles.campaignProgressText}>
                  {completedCount} / {TOTAL_CAMPAIGN_LEVELS} Tamamlandı
                </Text>
                <Text style={styles.campaignProgressPercent}>
                  %{progressPercent}
                </Text>
              </View>
              <View style={styles.campaignTrack}>
                <View
                  style={[
                    styles.campaignFill,
                    { width: `${progressPercent}%` },
                  ]}
                />
              </View>
            </View>

            <Pressable
              onPress={handleQuickContinueLevel}
              style={({ pressed }) => [
                styles.continueChip,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="play" size={15} color="#38BDF8" />
              <Text style={styles.continueChipText}>
                Seviye {nextLevelToPlay}&apos;i Hemen Oyna
              </Text>
            </Pressable>
          </Pressable>

          {/* 2. Serbest Mod (Custom Puzzle) */}
          <Pressable
            onPress={handleOpenCustom}
            style={({ pressed }) => [
              styles.modeCard,
              styles.customCard,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Serbest modu aç"
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.modeIconBox, styles.customIconBox]}>
                <Ionicons name="color-wand" size={26} color="#F8FAFC" />
              </View>
              <View style={styles.badgeRow}>
                <View style={styles.customTag}>
                  <Text style={styles.customTagText}>3×3 · 5×5 · 10×10</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
              </View>
            </View>

            <View style={styles.cardBody}>
              <Text style={styles.customTitle}>Serbest Mod (Custom Puzzle)</Text>
              <Text style={styles.customSubtitle}>
                Galeriden fotoğraf seç, kamerayla anlık kare çek veya hazır
                renkli ızgarayla zorluğunu kendin belirle.
              </Text>
            </View>

            <View style={styles.customFeatureRow}>
              <View style={styles.featurePill}>
                <Ionicons name="images-outline" size={13} color="#CBD5E1" />
                <Text style={styles.featurePillText}>Galeri</Text>
              </View>
              <View style={styles.featurePill}>
                <Ionicons name="camera-outline" size={13} color="#CBD5E1" />
                <Text style={styles.featurePillText}>Kamera</Text>
              </View>
              <View style={styles.featurePill}>
                <Ionicons name="grid-outline" size={13} color="#FBBF24" />
                <Text style={styles.featurePillText}>Hızlı Test</Text>
              </View>
            </View>
          </Pressable>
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 36,
    gap: 28,
  },
  hero: {
    alignItems: 'center',
    gap: 10,
  },
  logoGrid: {
    width: 64,
    height: 64,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    padding: 5,
    borderRadius: 18,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  logoCell: {
    width: 24,
    height: 24,
    borderRadius: 6,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 330,
  },
  modesContainer: {
    gap: 16,
  },
  modeCard: {
    borderRadius: 22,
    padding: 18,
    gap: 14,
  },
  campaignCard: {
    backgroundColor: '#38BDF8',
  },
  customCard: {
    backgroundColor: '#1E293B',
    borderWidth: 1.5,
    borderColor: '#334155',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modeIconBox: {
    width: 50,
    height: 50,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  campaignIconBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
  },
  customIconBox: {
    backgroundColor: '#6366F1',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  campaignTag: {
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  campaignTagText: {
    color: '#0F172A',
    fontSize: 11,
    fontWeight: '800',
  },
  customTag: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#334155',
  },
  customTagText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  cardBody: {
    gap: 4,
  },
  campaignTitle: {
    color: '#0F172A',
    fontSize: 20,
    fontWeight: '900',
  },
  campaignSubtitle: {
    color: '#0C4A6E',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  progressSection: {
    gap: 6,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  campaignProgressText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '800',
  },
  campaignProgressPercent: {
    color: '#0C4A6E',
    fontSize: 12,
    fontWeight: '800',
  },
  campaignTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.18)',
    overflow: 'hidden',
  },
  campaignFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#0F172A',
  },
  continueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    paddingVertical: 11,
    borderRadius: 14,
  },
  continueChipText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
  },
  customTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '900',
  },
  customSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 18,
  },
  customFeatureRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#334155',
  },
  featurePillText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.985 }],
  },
});
