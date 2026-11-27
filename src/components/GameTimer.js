import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { COLORS } from '../constants/theme';

export default function GameTimer({ seconds, floatingBonus, maxTime = 30 }) {
  const bonusOpacity = useSharedValue(0);
  const bonusTranslateY = useSharedValue(0);
  const pulseScale = useSharedValue(1);

  // Trigger floating +1s animation whenever bonus time is awarded
  useEffect(() => {
    if (floatingBonus > 0) {
      bonusOpacity.value = 1;
      bonusTranslateY.value = 0;
      bonusTranslateY.value = withTiming(-24, { duration: 650 });
      bonusOpacity.value = withTiming(0, { duration: 650 });

      pulseScale.value = withSequence(
        withSpring(1.15, { damping: 4, stiffness: 300 }),
        withSpring(1, { damping: 6, stiffness: 200 })
      );
    }
  }, [floatingBonus]);

  // Pulse when low on time (< 5 seconds)
  useEffect(() => {
    if (seconds <= 5 && seconds > 0) {
      pulseScale.value = withSequence(
        withTiming(1.08, { duration: 150 }),
        withTiming(1, { duration: 150 })
      );
    }
  }, [seconds]);

  const animatedBonusStyle = useAnimatedStyle(() => ({
    opacity: bonusOpacity.value,
    transform: [{ translateY: bonusTranslateY.value }],
  }));

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  // Format seconds to "00:14"
  const formattedSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(formattedSeconds / 60);
  const secs = formattedSeconds % 60;
  const timeString = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Calculate circular stroke dash
  const size = 96;
  const strokeWidth = 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = Math.min(1, Math.max(0, seconds / maxTime));
  const strokeDashoffset = circumference - progressRatio * circumference;

  const isLowTime = seconds <= 5;
  const ringColor = isLowTime ? COLORS.red : COLORS.cyan;

  return (
    <Animated.View style={[styles.container, animatedContainerStyle]}>
      {/* Circular SVG Ring */}
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <LinearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={COLORS.cyan} />
            <Stop offset="50%" stopColor={COLORS.green} />
            <Stop offset="100%" stopColor={COLORS.purple} />
          </LinearGradient>
        </Defs>

        {/* Background track circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={strokeWidth}
          fill="rgba(12, 16, 42, 0.85)"
        />

        {/* Progress arc */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isLowTime ? COLORS.red : 'url(#timerGrad)'}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      {/* Center Digital Time readout */}
      <View style={styles.textOverlay}>
        <Text style={[styles.timeText, isLowTime && styles.timeLowText]}>
          {timeString}
        </Text>
        <Text style={[styles.timeLabel, isLowTime && { color: COLORS.red }]}>
          {isLowTime ? 'CRITICAL' : '+1s'}
        </Text>
      </View>

      {/* Floating Animated Bonus Indicator (+1s or +5s) */}
      <Animated.View style={[styles.floatingBonusContainer, animatedBonusStyle]}>
        <Text
          style={[
            styles.floatingBonusText,
            floatingBonus >= 5 ? styles.bonusGold : styles.bonusGreen,
          ]}
        >
          +{floatingBonus}s
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  textOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  timeLowText: {
    color: COLORS.red,
    textShadowColor: COLORS.red,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  timeLabel: {
    color: COLORS.green,
    fontSize: 11,
    fontWeight: '800',
    marginTop: -1,
  },
  floatingBonusContainer: {
    position: 'absolute',
    bottom: -10,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  floatingBonusText: {
    fontSize: 16,
    fontWeight: '900',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  bonusGreen: {
    color: COLORS.green,
    textShadowColor: COLORS.green,
  },
  bonusGold: {
    color: COLORS.amber,
    textShadowColor: COLORS.amber,
  },
});
