import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  LEGAL_URLS,
  SUBSCRIPTION_PLANS,
  type SubscriptionPlanId,
} from '../constants/subscriptionConfig';
import {
  purchaseSubscriptionPlan,
  restoreSubscriptionPurchases,
  useSubscription,
} from '../state/subscriptionStore';
import { useTheme } from '../state/themeStore';

interface PaywallModalProps {
  visible: boolean;
  onClose: () => void;
}

const PRO_PERKS = [
  { icon: 'ban' as const, label: 'Reklamsız Oyun' },
  { icon: 'images' as const, label: 'Sınırsız Fotoğraf' },
  { icon: 'lock-open' as const, label: 'Tüm Temalar Açık' },
] as const;

export const PaywallModal: React.FC<PaywallModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();
  const subscription = useSubscription();
  const [selectedPlan, setSelectedPlan] =
    useState<SubscriptionPlanId>('yearly');

  const handlePurchase = async () => {
    const result = await purchaseSubscriptionPlan(selectedPlan);
    if (result.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      onClose();
    } else if (!result.canceled && result.message) {
      Alert.alert('Satın Alma', result.message);
    }
  };

  const handleRestore = async () => {
    const result = await restoreSubscriptionPurchases();
    if (result.restored) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      Alert.alert('Geri Yüklendi', 'Pro aboneliğin aktif edildi.');
      onClose();
    } else {
      Alert.alert('Bulunamadı', 'Aktif abonelik bulunamadı.');
    }
  };

  const openLegalUrl = (url: string) => {
    void Linking.openURL(url).catch(() => {});
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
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
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.topCloseBtn,
              { backgroundColor: colors.surfaceMuted },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Kapat"
          >
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </Pressable>

          <View
            style={[
              styles.crownCircle,
              {
                backgroundColor: colors.warningSoftBg,
                borderColor: colors.warningSoftBorder,
              },
            ]}
          >
            <Ionicons name="diamond" size={30} color={colors.warning} />
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Puzzle Shot Pro
          </Text>

          {/* Avantajlar */}
          <View
            style={[
              styles.perksBox,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
              },
            ]}
          >
            {PRO_PERKS.map((perk) => (
              <View key={perk.label} style={styles.perkRow}>
                <Ionicons
                  name={perk.icon}
                  size={17}
                  color={colors.accent}
                />
                <Text
                  style={[styles.perkText, { color: colors.textPrimary }]}
                >
                  {perk.label}
                </Text>
                <Ionicons
                  name="checkmark"
                  size={17}
                  color={colors.success}
                />
              </View>
            ))}
          </View>

          {/* Plan Seçimi */}
          <View style={styles.plansRow}>
            {SUBSCRIPTION_PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              const displayPrice = subscription.priceByPlan[plan.id];
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => setSelectedPlan(plan.id)}
                  style={({ pressed }) => [
                    styles.planCard,
                    {
                      backgroundColor: isSelected
                        ? colors.accentSoftBg
                        : colors.surfaceMuted,
                      borderColor: isSelected
                        ? colors.accent
                        : colors.borderStrong,
                    },
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                >
                  {plan.badge ? (
                    <View
                      style={[
                        styles.planBadge,
                        { backgroundColor: colors.accent },
                      ]}
                    >
                      <Text
                        style={[
                          styles.planBadgeText,
                          { color: colors.accentText },
                        ]}
                      >
                        {plan.badge}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.planBadgeSpacer} />
                  )}

                  <Text
                    style={[styles.planTitle, { color: colors.textPrimary }]}
                  >
                    {plan.title}
                  </Text>
                  <Text
                    style={[styles.planPrice, { color: colors.accent }]}
                  >
                    {displayPrice}
                  </Text>
                  <Text
                    style={[
                      styles.planPeriod,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {plan.periodLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Satın Al */}
          <Pressable
            onPress={handlePurchase}
            disabled={subscription.isLoading}
            style={({ pressed }) => [
              styles.purchaseButton,
              { backgroundColor: colors.accent },
              pressed && styles.pressed,
            ]}
          >
            {subscription.isLoading ? (
              <ActivityIndicator color={colors.accentText} />
            ) : (
              <Text
                style={[
                  styles.purchaseButtonText,
                  { color: colors.accentText },
                ]}
              >
                Pro&apos;ya Geç
              </Text>
            )}
          </Pressable>

          {/* Geri Yükle & Yasal Bağlantılar */}
          <Pressable
            onPress={handleRestore}
            disabled={subscription.isLoading}
            style={({ pressed }) => [
              styles.restoreBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[styles.restoreText, { color: colors.textSecondary }]}
            >
              Satın Alımları Geri Yükle
            </Text>
          </Pressable>

          <View style={styles.legalRow}>
            <Pressable onPress={() => openLegalUrl(LEGAL_URLS.privacyPolicy)}>
              <Text style={[styles.legalLink, { color: colors.textMuted }]}>
                Gizlilik Politikası
              </Text>
            </Pressable>
            <Text style={[styles.legalDot, { color: colors.textMuted }]}>
              ·
            </Text>
            <Pressable onPress={() => openLegalUrl(LEGAL_URLS.termsOfUse)}>
              <Text style={[styles.legalLink, { color: colors.textMuted }]}>
                Kullanım Koşulları
              </Text>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    gap: 14,
    position: 'relative',
  },
  topCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
  },
  perksBox: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 10,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  perkText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  plansRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  planCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 3,
  },
  planBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 4,
  },
  planBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  planBadgeSpacer: {
    height: 20,
  },
  planTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  planPrice: {
    fontSize: 17,
    fontWeight: '900',
  },
  planPeriod: {
    fontSize: 11,
    fontWeight: '600',
  },
  purchaseButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  purchaseButtonText: {
    fontSize: 15,
    fontWeight: '800',
  },
  restoreBtn: {
    paddingVertical: 4,
  },
  restoreText: {
    fontSize: 12,
    fontWeight: '700',
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legalLink: {
    fontSize: 11,
    fontWeight: '600',
  },
  legalDot: {
    fontSize: 11,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.98 }],
  },
});
