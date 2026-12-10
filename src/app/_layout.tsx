import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initializeAdMob } from '../services/adMob';
import { hydrateLevelProgress } from '../state/levelProgressStore';
import { initializeSubscription } from '../state/subscriptionStore';
import { hydrateThemeMode, useTheme } from '../state/themeStore';

export default function RootLayout() {
  const { colors } = useTheme();

  useEffect(() => {
    void hydrateLevelProgress();
    void hydrateThemeMode();
    void initializeSubscription();
    void initializeAdMob();
  }, []);

  return (
    <GestureHandlerRootView
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      <SafeAreaProvider>
        <StatusBar style={colors.statusBar} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="theme/[themeId]" options={{ headerShown: false }} />
          <Stack.Screen name="game" options={{ headerShown: false }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
