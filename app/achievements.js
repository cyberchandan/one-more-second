import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import HeaderBar from '../src/components/HeaderBar';
import CoinDisplay from '../src/components/CoinDisplay';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

const ACHIEVEMENTS_LIST = [
  {
    id: 'first_run',
    title: 'First Second',
    desc: 'Complete your first run in any mode',
    icon: 'flash-outline',
    reward: 200,
    check: (state) => state.gamesPlayed >= 1,
  },
  {
    id: 'survivor_60',
    title: 'Chrono Apprentice',
    desc: 'Survive at least 60 seconds in a single run',
    icon: 'timer-outline',
    reward: 500,
    check: (state) => state.bestTime >= 60,
  },
  {
    id: 'score_5000',
    title: 'High Caliber',
    desc: 'Achieve a score of 5,000 or higher',
    icon: 'trophy-outline',
    reward: 800,
    check: (state) => state.bestScore >= 5000,
  },
  {
    id: 'collect_100',
    title: 'Fragment Hoarder',
    desc: 'Collect 100 energy fragments across all runs',
    icon: 'cube-outline',
    reward: 1000,
    check: (state) => state.totalFragments >= 100,
  },
  {
    id: 'skin_collector',
    title: 'Aura Master',
    desc: 'Unlock at least 3 custom energy skins',
    icon: 'planet-outline',
    reward: 1500,
    check: (state) => state.unlockedSkins.length >= 3,
  },
];

export default function AchievementsScreen() {
  const router = useRouter();
  const state = useGameStore();
  const addCoins = useGameStore((s) => s.addCoins);

  const handleClaim = (ach) => {
    triggerHaptic('success');
    audio.playSfx('fragment');
    addCoins(ach.reward);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      <HeaderBar title="ACHIEVEMENTS" rightElement={<CoinDisplay />} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {ACHIEVEMENTS_LIST.map((ach) => {
          const isCompleted = ach.check(state);

          return (
            <View
              key={ach.id}
              style={[
                styles.card,
                isCompleted && styles.completedCard,
              ]}
            >
              <View style={styles.iconBox}>
                <Ionicons
                  name={ach.icon}
                  size={26}
                  color={isCompleted ? COLORS.amber : COLORS.textMuted}
                />
              </View>

              <View style={styles.textColumn}>
                <Text style={styles.title}>{ach.title}</Text>
                <Text style={styles.desc}>{ach.desc}</Text>
                <Text style={styles.rewardText}>🪙 +{ach.reward} Coins</Text>
              </View>

              <View style={styles.actionColumn}>
                {isCompleted ? (
                  <View style={styles.completedBadge}>
                    <Ionicons name="checkmark-circle" size={24} color={COLORS.green} />
                  </View>
                ) : (
                  <View style={styles.lockedBadge}>
                    <Ionicons name="lock-closed" size={18} color={COLORS.textMuted} />
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bgDark,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(18, 23, 52, 0.82)',
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(56, 68, 128, 0.45)',
    padding: 16,
    marginBottom: 12,
  },
  completedCard: {
    borderColor: 'rgba(255, 184, 0, 0.5)',
    backgroundColor: 'rgba(28, 36, 78, 0.88)',
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(12, 16, 42, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textColumn: {
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  desc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  rewardText: {
    color: COLORS.amber,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  actionColumn: {
    marginLeft: 8,
  },
  completedBadge: {
    padding: 4,
  },
  lockedBadge: {
    padding: 4,
  },
});
