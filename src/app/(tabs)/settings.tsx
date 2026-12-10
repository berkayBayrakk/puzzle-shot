import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PaywallModal } from '../../components/PaywallModal';
import type { ThemeMode } from '../../constants/theme';
import {
  resetDevProPreview,
  restoreSubscriptionPurchases,
  useSubscription,
} from '../../state/subscriptionStore';
import { useTheme } from '../../state/themeStore';

interface ThemeChoice {
  readonly mode: ThemeMode;
  readonly title: string;
  readonly icon: 'sunny' | 'moon';
  readonly previewBg: string;
  readonly previewSurface: string;
  readonly previewAccent: string;
}

const THEME_CHOICES: readonly ThemeChoice[] = [
  {
    mode: 'light',
    title: 'Açık Ton',
    icon: 'sunny',
    previewBg: '#F8FAFC',
    previewSurface: '#FFFFFF',
    previewAccent: '#0284C7',
  },
  {
    mode: 'dark',
    title: 'Koyu Ton',
    icon: 'moon',
    previewBg: '#0F172A',
    previewSurface: '#1E293B',
    previewAccent: '#38BDF8',
  },
];

export default function SettingsTabScreen() {
  const { mode, colors, setThemeMode } = useTheme();
  const subscription = useSubscription();
  const [showPaywall, setShowPaywall] = useState(false);

  const handleRestore = async () => {
    const result = await restoreSubscriptionPurchases();
    if (result.restored) {
      Alert.alert('Geri Yüklendi', 'Pro aboneliğin aktif.');
    } else {
      Alert.alert('Bulunamadı', 'Aktif abonelik bulunamadı.');
    }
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
          Ayarlar
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Abonelik Bölümü */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Abonelik
          </Text>

          {subscription.isPro ? (
            <View
              style={[
                styles.proActiveCard,
                {
                  backgroundColor: colors.successSoftBg,
                  borderColor: colors.successSoftBorder,
                },
              ]}
            >
              <View style={styles.proRow}>
                <View
                  style={[
                    styles.proIconBox,
                    { backgroundColor: colors.success },
                  ]}
                >
                  <Ionicons name="diamond" size={22} color="#FFFFFF" />
                </View>
                <Text style={[styles.proTitle, { color: colors.textPrimary }]}>
                  Puzzle Shot Pro
                </Text>
                <View
                  style={[
                    styles.activePill,
                    { backgroundColor: colors.success },
                  ]}
                >
                  <Text style={styles.activePillText}>Aktif</Text>
                </View>
              </View>

              <Pressable
                onPress={handleRestore}
                disabled={subscription.isLoading}
                style={({ pressed }) => [
                  styles.restoreCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="refresh"
                  size={16}
                  color={colors.textSecondary}
                />
                <Text
                  style={[styles.restoreCardText, { color: colors.textPrimary }]}
                >
                  Satın Alımları Geri Yükle
                </Text>
              </Pressable>

              {!subscription.isNativeBillingReady && __DEV__ && (
                <Pressable
                  onPress={() => void resetDevProPreview()}
                  style={({ pressed }) => [
                    styles.devResetBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.devResetText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Test Pro&apos;yu Kapat
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <Pressable
              onPress={() => setShowPaywall(true)}
              style={({ pressed }) => [
                styles.proUpgradeCard,
                { backgroundColor: colors.accent },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.proUpgradeIconBox}>
                <Ionicons name="diamond" size={22} color="#FBBF24" />
              </View>
              <Text
                style={[styles.proUpgradeTitle, { color: colors.accentText }]}
              >
                Puzzle Shot Pro&apos;ya Geç
              </Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.accentText}
              />
            </Pressable>
          )}
        </View>

        {/* Tema Seçimi Bölümü */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Tema Seçimi
          </Text>

          <View style={styles.themeList}>
            {THEME_CHOICES.map((choice) => {
              const isSelected = mode === choice.mode;
              return (
                <Pressable
                  key={choice.mode}
                  onPress={() => setThemeMode(choice.mode)}
                  style={({ pressed }) => [
                    styles.themeCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isSelected
                        ? colors.accent
                        : colors.borderStrong,
                    },
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                >
                  <View
                    style={[
                      styles.previewBox,
                      {
                        backgroundColor: choice.previewBg,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.previewHeader,
                        { backgroundColor: choice.previewSurface },
                      ]}
                    />
                    <View style={styles.previewBody}>
                      <View
                        style={[
                          styles.previewAccentPill,
                          { backgroundColor: choice.previewAccent },
                        ]}
                      />
                      <View
                        style={[
                          styles.previewLine,
                          { backgroundColor: choice.previewSurface },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.choiceTitleRow}>
                    <Ionicons
                      name={choice.icon}
                      size={18}
                      color={isSelected ? colors.accent : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.choiceTitle,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {choice.title}
                    </Text>
                  </View>

                  <Ionicons
                    name={
                      isSelected ? 'checkmark-circle' : 'ellipse-outline'
                    }
                    size={24}
                    color={isSelected ? colors.accent : colors.borderStrong}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <PaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
    gap: 26,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  proUpgradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: 18,
  },
  proUpgradeIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(15, 23, 42, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  proUpgradeTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
  },
  restoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  restoreCardText: {
    fontSize: 13,
    fontWeight: '700',
  },
  proActiveCard: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    gap: 12,
  },
  proRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  proIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
  },
  activePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activePillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  devResetBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  devResetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  themeList: {
    gap: 12,
  },
  themeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  previewBox: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  previewHeader: {
    height: 14,
    width: '100%',
  },
  previewBody: {
    flex: 1,
    padding: 6,
    justifyContent: 'center',
    gap: 5,
  },
  previewAccentPill: {
    height: 8,
    width: 24,
    borderRadius: 4,
  },
  previewLine: {
    height: 6,
    width: 34,
    borderRadius: 3,
  },
  choiceTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  choiceTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
});
