import React, { useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Dimensions,
  Share,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import NeonButton from '../src/components/NeonButton';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

const { width } = Dimensions.get('window');

export default function GameOverScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const score = parseInt(params.score || '0', 10);
  const survivalTime = parseInt(params.survivalTime || '0', 10);
  const timeEarned = parseInt(params.timeEarned || '0', 10);
  const fragments = parseInt(params.fragments || '0', 10);
  const isNewRecord = params.isNewRecord === '1';
  const coinsEarned = parseInt(params.coinsEarned || '0', 10);

  const bestScore = useGameStore((state) => state.bestScore);
  const bestTime = useGameStore((state) => state.bestTime);

  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.98, { duration: 1000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };

  const handlePlayAgain = () => {
    triggerHaptic('heavy');
    audio.playSfx('click');
    router.replace('/gameplay');
  };

  const handleHome = () => {
    triggerHaptic('light');
    audio.playSfx('click');
    router.replace('/home');
  };

  const handleShare = async () => {
    triggerHaptic('light');
    try {
      await Share.share({
        message: `⚡ I survived ${formatTime(survivalTime)} and scored ${score.toLocaleString()} points in ONE MORE SECOND! Can you beat my time? #OneMoreSecondGame`,
      });
    } catch (e) {
      // share canceled
    }
  };

  const animatedRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0B0F2E', '#050716']}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={styles.container}>
        {/* Header Title */}
        <Text style={styles.headerTitle}>GAME OVER</Text>

        {/* Center Large Circular Ring / Badge */}
        <View style={styles.ringWrapper}>
          <Animated.View style={[styles.svgContainer, animatedRingStyle]}>
            <Svg width={200} height={200} viewBox="0 0 200 200">
              {/* Outer decorative glow ring */}
              <Circle
                cx="100"
                cy="100"
                r="92"
                stroke="#D946EF"
                strokeWidth="3"
                fill="rgba(18, 23, 52, 0.85)"
              />
              <Circle
                cx="100"
                cy="100"
                r="82"
                stroke="#00F0FF"
                strokeWidth="1.5"
                strokeDasharray="6 4"
                fill="none"
                opacity="0.8"
              />
            </Svg>
          </Animated.View>

          <View style={styles.ringTextContent}>
            <Text style={styles.yourTimeLabel}>Your Time</Text>
            <Text style={styles.yourTimeValue}>{formatTime(survivalTime)}</Text>
            <Text style={styles.bestTimeLabel}>Best: {formatTime(bestTime)}</Text>
          </View>
        </View>

        {/* Stats Card */}
        <View style={styles.statsCard}>
          <View style={styles.statRow}>
            <View style={styles.statLabelGroup}>
              <Text style={styles.statIcon}>🏆</Text>
              <Text style={styles.statLabel}>Score</Text>
            </View>
            <Text style={styles.statValue}>{score.toLocaleString()}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.statRow}>
            <View style={styles.statLabelGroup}>
              <Text style={styles.statIcon}>⏱️</Text>
              <Text style={styles.statLabel}>Time Earned</Text>
            </View>
            <Text style={[styles.statValue, { color: COLORS.green }]}>+{timeEarned}s</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.statRow}>
            <View style={styles.statLabelGroup}>
              <Text style={styles.statIcon}>🧊</Text>
              <Text style={styles.statLabel}>Fragments</Text>
            </View>
            <Text style={[styles.statValue, { color: COLORS.cyan }]}>{fragments}</Text>
          </View>

          {coinsEarned > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.statRow}>
                <View style={styles.statLabelGroup}>
                  <Text style={styles.statIcon}>🪙</Text>
                  <Text style={styles.statLabel}>Coins Rewarded</Text>
                </View>
                <Text style={[styles.statValue, { color: COLORS.amber }]}>+{coinsEarned}</Text>
              </View>
            </>
          )}
        </View>

        {/* New Record Banner */}
        {isNewRecord && (
          <View style={styles.recordBanner}>
            <Text style={styles.recordText}>👑 NEW RECORD! 🎉</Text>
          </View>
        )}

        {/* Play Again Primary Button */}
        <View style={styles.buttonSection}>
          <NeonButton
            title="Play Again"
            icon={<Ionicons name="play" size={22} color="#FFFFFF" />}
            onPress={handlePlayAgain}
            variant="primary"
            size="large"
            style={styles.playAgainBtn}
          />

          {/* Bottom Dual Action Buttons */}
          <View style={styles.bottomButtonsRow}>
            <NeonButton
              title="Home"
              icon={<Ionicons name="home" size={18} color={COLORS.cyan} />}
              onPress={handleHome}
              variant="glass"
              size="medium"
              style={styles.halfBtn}
            />

            <NeonButton
              title="Share"
              icon={<Ionicons name="share-social" size={18} color={COLORS.cyan} />}
              onPress={handleShare}
              variant="glass"
              size="medium"
              style={styles.halfBtn}
            />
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
  container: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  headerTitle: {
    color: '#D946EF',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 8,
    textShadowColor: '#D946EF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    position: 'relative',
    height: 200,
  },
  svgContainer: {
    position: 'absolute',
  },
  ringTextContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  yourTimeLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  yourTimeValue: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1,
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  bestTimeLabel: {
    color: COLORS.cyan,
    fontSize: 13,
    fontWeight: '800',
  },
  statsCard: {
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(56, 68, 128, 0.5)',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  statLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  statLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(56, 68, 128, 0.3)',
  },
  recordBanner: {
    backgroundColor: 'rgba(255, 184, 0, 0.15)',
    borderWidth: 1.5,
    borderColor: '#FFB800',
    borderRadius: 16,
    paddingVertical: 10,
    alignItems: 'center',
    shadowColor: '#FFB800',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 6,
  },
  recordText: {
    color: '#FFB800',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },
  buttonSection: {
    width: '100%',
    marginTop: 8,
  },
  playAgainBtn: {
    width: '100%',
    marginBottom: 12,
  },
  bottomButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfBtn: {
    width: '48%',
  },
});
