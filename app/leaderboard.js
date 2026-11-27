import React, { useState } from 'react';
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
import EnergyOrb from '../src/components/EnergyOrb';
import { triggerHaptic } from '../src/services/hapticsService';

const GLOBAL_LEADERS = [
  { rank: 1, name: 'Aarav_Pro', time: '03:28', score: 18450, skin: 'emerald-pulse', isSpecial: 'gold' },
  { rank: 2, name: 'ShadowX', time: '03:11', score: 16920, skin: 'nebula-vortex', isSpecial: 'silver' },
  { rank: 3, name: 'NeonGirl', time: '03:06', score: 15400, skin: 'void-crystal', isSpecial: 'bronze' },
  { rank: 4, name: 'PixelHunter', time: '02:58', score: 14120, skin: 'solar-flare' },
  { rank: 5, name: 'GameBeast', time: '02:52', score: 13800, skin: 'cyber-core' },
  { rank: 6, name: 'ChronoViper', time: '02:40', score: 12500, skin: 'terra-matrix' },
  { rank: 7, name: 'AetherRider', time: '02:29', score: 11900, skin: 'solar-flare' },
];

const FRIENDS_LEADERS = [
  { rank: 1, name: 'ShadowX', time: '03:11', score: 16920, skin: 'nebula-vortex', isSpecial: 'gold' },
  { rank: 2, name: 'ChronoViper', time: '02:40', score: 12500, skin: 'terra-matrix', isSpecial: 'silver' },
  { rank: 3, name: 'Alex_Speed', time: '02:15', score: 10450, skin: 'cyber-core', isSpecial: 'bronze' },
];

export default function LeaderboardScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('global'); // 'global' | 'friends'

  const playerName = useGameStore((state) => state.playerName);
  const bestTime = useGameStore((state) => state.bestTime);
  const equippedSkin = useGameStore((state) => state.equippedSkin);

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };

  const list = activeTab === 'global' ? GLOBAL_LEADERS : FRIENDS_LEADERS;

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      <HeaderBar title="LEADERBOARD" />

      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <View style={styles.tabTrack}>
          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              setActiveTab('global');
            }}
            style={[styles.tabBtn, activeTab === 'global' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, activeTab === 'global' && styles.tabTextActive]}>
              Global
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              setActiveTab('friends');
            }}
            style={[styles.tabBtn, activeTab === 'friends' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, activeTab === 'friends' && styles.tabTextActive]}>
              Friends
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Leaderboard List */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {list.map((item) => {
          return (
            <View key={item.name} style={styles.leaderRow}>
              {/* Rank Badge */}
              <View style={styles.rankCol}>
                {item.rank === 1 ? (
                  <Text style={styles.crownEmoji}>👑</Text>
                ) : item.rank === 2 ? (
                  <Text style={styles.medalEmoji}>🥈</Text>
                ) : item.rank === 3 ? (
                  <Text style={styles.medalEmoji}>🥉</Text>
                ) : (
                  <Text style={styles.rankNum}>{item.rank}</Text>
                )}
              </View>

              {/* Avatar Orb */}
              <View style={styles.avatarCol}>
                <EnergyOrb skinId={item.skin} size={32} animated={false} glow={false} />
              </View>

              {/* Name */}
              <View style={styles.nameCol}>
                <Text style={styles.leaderName}>{item.name}</Text>
              </View>

              {/* Time */}
              <View style={styles.timeCol}>
                <Text style={styles.leaderTime}>{item.time}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* User Pinned Rank Card */}
      <View style={styles.userCardWrapper}>
        <View style={styles.userCard}>
          <View style={styles.rankCol}>
            <Text style={styles.userRankText}>#27</Text>
          </View>

          <View style={styles.avatarCol}>
            <EnergyOrb skinId={equippedSkin} size={34} animated={true} glow={false} />
          </View>

          <View style={styles.nameCol}>
            <Text style={styles.userNameText}>You ({playerName})</Text>
          </View>

          <View style={styles.timeCol}>
            <Text style={styles.userTimeText}>{formatTime(bestTime)}</Text>
          </View>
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
  tabContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderRadius: 24,
    padding: 4,
    borderWidth: 1.2,
    borderColor: 'rgba(56, 68, 128, 0.45)',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#7928CA',
    shadowColor: '#D946EF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 4,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 90,
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(18, 23, 52, 0.75)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 68, 128, 0.35)',
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  rankCol: {
    width: 32,
    alignItems: 'center',
    marginRight: 6,
  },
  crownEmoji: {
    fontSize: 18,
  },
  medalEmoji: {
    fontSize: 16,
  },
  rankNum: {
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: '800',
  },
  avatarCol: {
    marginRight: 12,
  },
  nameCol: {
    flex: 1,
  },
  leaderName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  timeCol: {
    alignItems: 'flex-end',
  },
  leaderTime: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  userCardWrapper: {
    position: 'absolute',
    bottom: 14,
    left: 20,
    right: 20,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(14, 20, 56, 0.95)',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.cyan,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: COLORS.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
  },
  userRankText: {
    color: COLORS.cyan,
    fontSize: 15,
    fontWeight: '900',
  },
  userNameText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  userTimeText: {
    color: COLORS.cyan,
    fontSize: 17,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
});
