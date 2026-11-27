import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Dimensions,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import HeaderBar from '../src/components/HeaderBar';
import EnergyOrb from '../src/components/EnergyOrb';
import NeonButton from '../src/components/NeonButton';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

const { width } = Dimensions.get('window');

const DAILY_REWARDS = [
  { day: 1, type: 'coins', amount: 100, label: '100' },
  { day: 2, type: 'coins', amount: 150, label: '150' },
  { day: 3, type: 'coins', amount: 200, label: '200' },
  { day: 4, type: 'coins', amount: 250, label: '250' },
  { day: 5, type: 'coins', amount: 300, label: '300' },
  { day: 6, type: 'multiplier', label: 'x2' },
];

export default function DailyRewardsScreen() {
  const router = useRouter();

  const dailyStreak = useGameStore((state) => state.dailyStreak);
  const claimedDays = useGameStore((state) => state.claimedRewardDays);
  const lastRewardClaimDate = useGameStore((state) => state.lastRewardClaimDate);
  const claimDailyReward = useGameStore((state) => state.claimDailyReward);

  const today = new Date().toISOString().split('T')[0];
  const canClaimToday = lastRewardClaimDate !== today;
  const currentClaimDay = dailyStreak;

  const handleClaim = () => {
    if (!canClaimToday) {
      triggerHaptic('error');
      Alert.alert(
        'Reward Already Claimed',
        'You have already claimed your daily reward today. Check back tomorrow!'
      );
      return;
    }

    let rewardPayload = {};
    if (currentClaimDay === 7) {
      rewardPayload = { skinId: 'emerald-pulse', coins: 1000 };
    } else {
      const dayData = DAILY_REWARDS.find((r) => r.day === currentClaimDay);
      rewardPayload = { coins: dayData?.amount || 150 };
    }

    const success = claimDailyReward(currentClaimDay, rewardPayload);
    if (success) {
      triggerHaptic('success');
      audio.playSfx('fragment');
      Alert.alert(
        'Reward Claimed!',
        `Congratulations! You claimed Day ${currentClaimDay} reward.`
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      <HeaderBar title="DAILY REWARD" />

      <View style={styles.content}>
        {/* Days 1 to 6 Grid (3 cols x 2 rows) */}
        <View style={styles.gridContainer}>
          {DAILY_REWARDS.map((item) => {
            const isClaimed = claimedDays.includes(item.day);
            const isCurrent = currentClaimDay === item.day;

            return (
              <View
                key={item.day}
                style={[
                  styles.dayCard,
                  isCurrent && styles.dayCardCurrent,
                  isClaimed && styles.dayCardClaimed,
                ]}
              >
                <Text style={styles.dayLabel}>Day {item.day}</Text>

                <View style={styles.rewardVisual}>
                  {isClaimed ? (
                    <Ionicons name="checkmark" size={26} color={COLORS.green} />
                  ) : item.type === 'coins' ? (
                    <Text style={styles.coinEmoji}>🪙</Text>
                  ) : (
                    <Ionicons name="flash" size={24} color={COLORS.cyan} />
                  )}
                </View>

                <Text
                  style={[
                    styles.rewardAmount,
                    isClaimed && { color: COLORS.green },
                  ]}
                >
                  {item.label}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Day 7 Big Feature Card */}
        <View style={styles.day7Card}>
          <LinearGradient
            colors={['rgba(217, 70, 239, 0.25)', 'rgba(18, 23, 52, 0.9)']}
            style={StyleSheet.absoluteFillObject}
          />

          <Text style={styles.day7Label}>Day 7</Text>

          <View style={styles.day7OrbWrapper}>
            <EnergyOrb skinId="emerald-pulse" size={70} animated={true} glow={true} />
          </View>

          <Text style={styles.day7Title}>Exclusive Skin</Text>
        </View>

        {/* Bottom Claim Reward Button */}
        <View style={styles.bottomSection}>
          <NeonButton
            title={canClaimToday ? 'Claim Reward' : 'Claimed for Today'}
            onPress={handleClaim}
            disabled={!canClaimToday}
            variant="primary"
            size="large"
            style={styles.claimBtn}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bgDark,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingBottom: 20,
    paddingTop: 10,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  dayCard: {
    width: '30%',
    borderRadius: 18,
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderWidth: 1.5,
    borderColor: 'rgba(56, 68, 128, 0.45)',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCardCurrent: {
    borderColor: '#D946EF',
    backgroundColor: 'rgba(28, 36, 78, 0.9)',
    shadowColor: '#D946EF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 6,
  },
  dayCardClaimed: {
    borderColor: 'rgba(0, 255, 157, 0.4)',
  },
  dayLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  rewardVisual: {
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinEmoji: {
    fontSize: 22,
  },
  rewardAmount: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },
  day7Card: {
    borderRadius: 22,
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 240, 255, 0.45)',
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    marginVertical: 12,
  },
  day7Label: {
    color: COLORS.cyan,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  day7OrbWrapper: {
    marginVertical: 14,
  },
  day7Title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  bottomSection: {
    width: '100%',
  },
  claimBtn: {
    width: '100%',
  },
});
