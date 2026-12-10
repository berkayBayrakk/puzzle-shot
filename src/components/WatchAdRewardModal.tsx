import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WATCH_AD_REWARD_POINTS } from '../constants/adConfig';
import {
  isAdMobNativeAvailable,
  isFullScreenAdReady,
  preloadFullScreenAd,
  showFullScreenAd,
} from '../services/adMob';
import { addPoints } from '../state/levelProgressStore';
import { useTheme } from '../state/themeStore';

const TEST_AD_DURATION_SECONDS = 30;

interface StarBalanceButtonProps {
  points: number;
  onPress: () => void;
}

/**
 * Ana ekran üst barında yer alan `★ <puan> +` butonu.
 */
export const StarBalanceButton: React.FC<StarBalanceButtonProps> = React.memo(
  ({ points, onPress }) => {
    const { colors } = useTheme();

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.starPill,
          {
            backgroundColor: colors.warningSoftBg,
            borderColor: colors.warningSoftBorder,
          },
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${points} yıldız, reklam izleyerek yıldız kazan`}
      >
        <Ionicons name="star" size={15} color={colors.warning} />
        <Text style={[styles.starPillText, { color: colors.warningText }]}>
          {points}
        </Text>
        <View
          style={[styles.plusCircle, { backgroundColor: colors.warning }]}
        >
          <Ionicons name="add" size={13} color="#FFFFFF" />
        </View>
      </Pressable>
    );
  }
);

interface WatchAdRewardModalProps {
  visible: boolean;
  onClose: () => void;
}

export const WatchAdRewardModal: React.FC<WatchAdRewardModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();
  const [isWatchingTestAd, setIsWatchingTestAd] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(
    TEST_AD_DURATION_SECONDS
  );

  // Modal açıldığında native reklamı önceden yükle ve test durumunu sıfırla
  useEffect(() => {
    if (visible) {
      preloadFullScreenAd();
      setIsWatchingTestAd(false);
      setRemainingSeconds(TEST_AD_DURATION_SECONDS);
    }
  }, [visible]);

  // Expo Go test reklamı geri sayımı
  useEffect(() => {
    if (!visible || !isWatchingTestAd || remainingSeconds <= 0) {
      return;
    }
    const timer = setTimeout(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [visible, isWatchingTestAd, remainingSeconds]);

  const grantReward = () => {
    addPoints(WATCH_AD_REWARD_POINTS);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
  };

  const handleWatchAdPress = () => {
    if (isAdMobNativeAvailable()) {
      if (!isFullScreenAdReady()) {
        preloadFullScreenAd();
        Alert.alert(
          'Reklam Hazırlanıyor',
          'Reklam henüz yüklenmedi, birkaç saniye sonra tekrar dene.'
        );
        return;
      }

      // iOS Modal çakışmasını önlemek için önce pencereyi kapat, sonra native reklamı aç
      onClose();
      setTimeout(() => {
        showFullScreenAd(
          (earnedReward) => {
            if (earnedReward) {
              grantReward();
            }
          },
          { bypassPro: true }
        );
      }, 150);
      return;
    }

    // Expo Go ortamında tam ekran süreli test reklamı akışı
    setRemainingSeconds(TEST_AD_DURATION_SECONDS);
    setIsWatchingTestAd(true);
  };

  const handleCloseCompletedTestAd = () => {
    if (remainingSeconds > 0) return;
    setIsWatchingTestAd(false);
    grantReward();
    onClose();
  };

  const canCloseTestAd = remainingSeconds === 0;
  const elapsedPercent = Math.round(
    ((TEST_AD_DURATION_SECONDS - remainingSeconds) / TEST_AD_DURATION_SECONDS) *
      100
  );

  return (
    <Modal
      visible={visible}
      transparent={!isWatchingTestAd}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={isWatchingTestAd ? undefined : onClose}
    >
      {isWatchingTestAd ? (
        <SafeAreaView style={styles.testAdFullscreen}>
          <View style={styles.testAdTopBar}>
            <View style={styles.testAdBadge}>
              <Text style={styles.testAdBadgeText}>REKLAM</Text>
            </View>

            {canCloseTestAd ? (
              <Pressable
                onPress={handleCloseCompletedTestAd}
                style={({ pressed }) => [
                  styles.closeXButton,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Reklamı kapat ve 3 yıldız kazan"
              >
                <Ionicons name="close" size={22} color="#0F172A" />
              </Pressable>
            ) : (
              <View style={styles.countdownPill}>
                <Text style={styles.countdownText}>{remainingSeconds} sn</Text>
              </View>
            )}
          </View>

          <View style={styles.testAdCenter}>
            <View style={styles.testAdStarCircle}>
              <Ionicons name="star" size={44} color="#FBBF24" />
            </View>
            <Text style={styles.testAdTitle}>
              {canCloseTestAd
                ? `+${WATCH_AD_REWARD_POINTS} Yıldız Hazır!`
                : 'Test Reklamı Oynatılıyor'}
            </Text>
            <View style={styles.testAdTrack}>
              <View
                style={[styles.testAdFill, { width: `${elapsedPercent}%` }]}
              />
            </View>
          </View>
        </SafeAreaView>
      ) : (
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
                styles.starCircle,
                {
                  backgroundColor: colors.warningSoftBg,
                  borderColor: colors.warningSoftBorder,
                },
              ]}
            >
              <Ionicons name="star" size={32} color={colors.warning} />
            </View>

            <Text style={[styles.title, { color: colors.textPrimary }]}>
              +{WATCH_AD_REWARD_POINTS} Yıldız Kazan
            </Text>

            <View style={styles.actions}>
              <Pressable
                onPress={handleWatchAdPress}
                style={({ pressed }) => [
                  styles.watchButton,
                  { backgroundColor: colors.accent },
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="play-circle"
                  size={20}
                  color={colors.accentText}
                />
                <Text
                  style={[
                    styles.watchButtonText,
                    { color: colors.accentText },
                  ]}
                >
                  Reklam İzle (+{WATCH_AD_REWARD_POINTS} ★)
                </Text>
              </Pressable>

              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.closeButton,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.borderStrong,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.closeButtonText,
                    { color: colors.textPrimary },
                  ]}
                >
                  Kapat
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 10,
    paddingRight: 5,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  starPillText: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  plusCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    gap: 16,
  },
  starCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: 10,
    marginTop: 4,
  },
  watchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  watchButtonText: {
    fontSize: 15,
    fontWeight: '800',
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  testAdFullscreen: {
    flex: 1,
    backgroundColor: '#020617',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  testAdTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  testAdBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  testAdBadgeText: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  countdownPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  countdownText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  closeXButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testAdCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingHorizontal: 20,
  },
  testAdStarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(251, 191, 36, 0.16)',
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testAdTitle: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  testAdTrack: {
    width: '100%',
    maxWidth: 260,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#1E293B',
    overflow: 'hidden',
  },
  testAdFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FBBF24',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
});
