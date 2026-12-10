import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../state/themeStore';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const bottomPadding = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.borderStrong,
          borderTopWidth: 1,
          height: 58 + bottomPadding,
          paddingTop: 6,
          paddingBottom: bottomPadding,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      {/* En sol: Campaign Mode */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Campaign',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'map' : 'map-outline'}
              size={size}
              color={typeof color === 'string' ? color : colors.tabInactive}
            />
          ),
        }}
      />

      {/* Orta: Serbest Mod */}
      <Tabs.Screen
        name="custom"
        options={{
          title: 'Serbest Mod',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'color-wand' : 'color-wand-outline'}
              size={size}
              color={typeof color === 'string' ? color : colors.tabInactive}
            />
          ),
        }}
      />

      {/* En sağ: Ayarlar */}
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ayarlar',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={size}
              color={typeof color === 'string' ? color : colors.tabInactive}
            />
          ),
        }}
      />
    </Tabs>
  );
}
