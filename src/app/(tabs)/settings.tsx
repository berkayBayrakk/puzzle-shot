import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ThemeMode } from '../../constants/theme';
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
                  {/* Mini tema önizleme kartı */}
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
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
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
