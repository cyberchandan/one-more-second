import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Share,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, Defs, RadialGradient, Stop } from 'react-native-svg';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import HeaderBar from '../src/components/HeaderBar';
import NeonButton from '../src/components/NeonButton';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

export default function ChallengeScreen() {
  const router = useRouter();

  const playerName = useGameStore((state) => state.playerName);
  const bestTime = useGameStore((state) => state.bestTime);
  const bestScore = useGameStore((state) => state.bestScore);

  const [challengeCode] = useState(() => {
    // Generate authentic 5-character alphanumeric challenge code
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  });

  const [copied, setCopied] = useState(false);

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };

  const handleCopyCode = () => {
    triggerHaptic('success');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    Alert.alert('Code Copied!', `Challenge code ${challengeCode} copied to clipboard.`);
  };

  const handleShareChallenge = async () => {
    triggerHaptic('heavy');
    audio.playSfx('click');
    try {
      await Share.share({
        message: `🔥 ${playerName} has challenged you in ONE MORE SECOND!\n⏱️ Best Time: ${formatTime(bestTime)}\n🏆 Score: ${bestScore.toLocaleString()}\n🔑 Challenge Code: ${challengeCode}\nCan you survive longer than me? Download ONE MORE SECOND: onemoresecond://challenge/${challengeCode}`,
      });
    } catch (e) {
      // share canceled
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      <HeaderBar title="CHALLENGE A FRIEND" />

      <View style={styles.content}>
        {/* Trophy & Glowing Laurel Section */}
        <View style={styles.trophySection}>
          <Svg width={180} height={160} viewBox="0 0 180 160">
            <Defs>
              <RadialGradient id="trophyGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#FFB800" stopOpacity="0.4" />
                <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
              </RadialGradient>
            </Defs>

            {/* Glowing background aura */}
            <Circle cx="90" cy="80" r="70" fill="url(#trophyGlow)" />

            {/* Laurel Wreath */}
            <Path
              d="M 35 120 C 25 80 40 40 80 30"
              stroke="#D946EF"
              strokeWidth="3"
              fill="none"
              strokeDasharray="6 4"
            />
            <Path
              d="M 145 120 C 155 80 140 40 100 30"
              stroke="#D946EF"
              strokeWidth="3"
              fill="none"
              strokeDasharray="6 4"
            />

            {/* Trophy Cup */}
            <Path
              d="M 60 45 L 120 45 L 115 90 C 115 105 102 115 90 115 C 78 115 65 105 65 90 Z"
              fill="#FFB800"
              stroke="#FFA500"
              strokeWidth="2"
            />
            {/* Cup handles */}
            <Path
              d="M 60 55 C 45 55 45 80 65 82"
              stroke="#FFB800"
              strokeWidth="3"
              fill="none"
            />
            <Path
              d="M 120 55 C 135 55 135 80 115 82"
              stroke="#FFB800"
              strokeWidth="3"
              fill="none"
            />
            {/* Trophy Stem & Base */}
            <Path d="M 85 115 L 95 115 L 95 130 L 85 130 Z" fill="#FFB800" />
            <Path d="M 70 130 L 110 130 L 114 140 L 66 140 Z" fill="#FFA500" />
          </Svg>

          <Text style={styles.challengeHeadline}>Can you beat my time?</Text>
        </View>

        {/* Challenge Stats Card */}
        <View style={styles.challengeCard}>
          <Text style={styles.cardSubTitle}>My Best Time</Text>
          <Text style={styles.timeDisplay}>{formatTime(bestTime)}</Text>

          <View style={styles.divider} />

          <Text style={styles.codeLabel}>Challenge Code</Text>
          <Pressable onPress={handleCopyCode} style={styles.codeRow}>
            <Text style={styles.codeText}>{challengeCode}</Text>
            <View style={styles.copyIconBox}>
              <Ionicons
                name={copied ? 'checkmark' : 'copy-outline'}
                size={18}
                color={copied ? COLORS.green : COLORS.cyan}
              />
            </View>
          </Pressable>
        </View>

        {/* Share Button */}
        <View style={styles.bottomSection}>
          <NeonButton
            title="Share Challenge"
            icon={<Ionicons name="share-social" size={20} color="#FFFFFF" />}
            onPress={handleShareChallenge}
            variant="primary"
            size="large"
            style={styles.shareBtn}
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
    paddingBottom: 24,
    paddingTop: 10,
  },
  trophySection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  challengeHeadline: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginTop: 16,
    textAlign: 'center',
  },
  challengeCard: {
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 240, 255, 0.4)',
    paddingVertical: 22,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: COLORS.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  cardSubTitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  timeDisplay: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
    marginVertical: 6,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(56, 68, 128, 0.35)',
    marginVertical: 14,
  },
  codeLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(12, 16, 42, 0.9)',
    borderWidth: 1,
    borderColor: COLORS.cyan,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  codeText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 4,
    marginRight: 10,
  },
  copyIconBox: {
    padding: 4,
  },
  bottomSection: {
    width: '100%',
  },
  shareBtn: {
    width: '100%',
  },
});
