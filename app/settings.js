import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  Switch,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import HeaderBar from '../src/components/HeaderBar';
import NeonButton from '../src/components/NeonButton';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

export default function SettingsScreen() {
  const router = useRouter();

  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const musicEnabled = useGameStore((state) => state.musicEnabled);
  const hapticsEnabled = useGameStore((state) => state.hapticsEnabled);
  const toggleSound = useGameStore((state) => state.toggleSound);
  const toggleMusic = useGameStore((state) => state.toggleMusic);
  const toggleHaptics = useGameStore((state) => state.toggleHaptics);
  const addCoins = useGameStore((state) => state.addCoins);

  const handleWatchDevAd = () => {
    triggerHaptic('success');
    audio.playSfx('fragment');
    addCoins(500);
    Alert.alert(
      'Rewarded Ad Completed (Dev Test)',
      'You watched a simulated video ad and received 🪙 500 Coins!'
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Data',
      'Are you sure you want to reset your local high score and progress?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            triggerHaptic('warning');
            useGameStore.setState({
              coins: 1000,
              bestScore: 0,
              bestTime: 0,
              totalFragments: 0,
              freezeUses: 2,
              rewindUses: 1,
              stealUses: 3,
            });
            useGameStore.getState().persist();
            Alert.alert('Reset Complete', 'Game data reset to factory default.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      <HeaderBar title="SETTINGS" />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Audio & Feedback Section */}
        <Text style={styles.sectionTitle}>Audio & Haptics</Text>

        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="volume-high-outline" size={22} color={COLORS.cyan} />
              <Text style={styles.rowLabel}>Sound Effects (SFX)</Text>
            </View>
            <Switch
              value={soundEnabled}
              onValueChange={toggleSound}
              trackColor={{ false: '#23294C', true: COLORS.cyan }}
              thumbColor={soundEnabled ? '#FFFFFF' : '#8E9BB5'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="musical-notes-outline" size={22} color={COLORS.purple} />
              <Text style={styles.rowLabel}>Futuristic Synth Music</Text>
            </View>
            <Switch
              value={musicEnabled}
              onValueChange={toggleMusic}
              trackColor={{ false: '#23294C', true: COLORS.purple }}
              thumbColor={musicEnabled ? '#FFFFFF' : '#8E9BB5'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="hardware-chip-outline" size={22} color={COLORS.green} />
              <Text style={styles.rowLabel}>Haptic Feedback</Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={toggleHaptics}
              trackColor={{ false: '#23294C', true: COLORS.green }}
              thumbColor={hapticsEnabled ? '#FFFFFF' : '#8E9BB5'}
            />
          </View>
        </View>

        {/* Monetization / Rewarded Video Test */}
        <Text style={styles.sectionTitle}>Monetization Testbed</Text>
        <View style={styles.card}>
          <Text style={styles.monetizationDesc}>
            AdMob rewarded video simulation for testing coin bonus rewards and revival incentives.
          </Text>
          <NeonButton
            title="Watch Rewarded Video (+🪙500)"
            icon={<Ionicons name="videocam-outline" size={18} color="#FFFFFF" />}
            onPress={handleWatchDevAd}
            size="medium"
            variant="gold"
          />
        </View>

        {/* Game Data & Reset */}
        <Text style={styles.sectionTitle}>Game Data</Text>
        <View style={styles.card}>
          <Pressable onPress={handleReset} style={styles.resetRow}>
            <Ionicons name="trash-outline" size={20} color={COLORS.red} />
            <Text style={styles.resetText}>Reset High Scores & Progress</Text>
          </Pressable>
        </View>

        {/* App Version Info */}
        <View style={styles.versionContainer}>
          <Text style={styles.versionTitle}>ONE MORE SECOND</Text>
          <Text style={styles.versionSub}>Version 1.0.0 (Production Release)</Text>
          <Text style={styles.copyright}>© 2026 DeepMind Gaming Lab</Text>
        </View>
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
    paddingBottom: 30,
  },
  sectionTitle: {
    color: COLORS.cyan,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 8,
  },
  card: {
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(56, 68, 128, 0.45)',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 12,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(56, 68, 128, 0.3)',
    marginVertical: 4,
  },
  monetizationDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  resetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  resetText: {
    color: COLORS.red,
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 10,
  },
  versionContainer: {
    alignItems: 'center',
    marginTop: 30,
  },
  versionTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
  },
  versionSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  copyright: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
});
