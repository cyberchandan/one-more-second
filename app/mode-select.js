import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Dimensions,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import HeaderBar from '../src/components/HeaderBar';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

const { width } = Dimensions.get('window');

const MODES = [
  {
    id: 'classic',
    title: 'Classic Run',
    subtitle: 'Survive as long as you can',
    icon: 'infinity',
    iconType: 'ionicon',
    iconColor: COLORS.cyan,
    locked: false,
    gradient: ['rgba(0, 240, 255, 0.15)', 'rgba(217, 70, 239, 0.15)'],
    borderGlow: 'rgba(217, 70, 239, 0.65)',
  },
  {
    id: 'daily',
    title: 'Daily Challenge',
    subtitle: 'New challenge every day',
    icon: 'calendar',
    iconType: 'ionicon',
    iconColor: COLORS.purple,
    hasNotification: true,
    locked: false,
    gradient: ['rgba(168, 85, 247, 0.15)', 'rgba(23, 29, 64, 0.8)'],
  },
  {
    id: 'trial',
    title: 'Time Trial',
    subtitle: 'Beat the target time',
    icon: 'stopwatch-outline',
    iconType: 'ionicon',
    iconColor: COLORS.amber,
    locked: false,
    gradient: ['rgba(255, 184, 0, 0.15)', 'rgba(23, 29, 64, 0.8)'],
  },
  {
    id: 'zen',
    title: 'Zen Mode',
    subtitle: 'Unlock at Level 20',
    icon: 'spa-outline',
    iconType: 'ionicon',
    iconColor: COLORS.magenta,
    locked: true,
    minLevel: 20,
    gradient: ['rgba(23, 29, 64, 0.6)', 'rgba(15, 20, 45, 0.8)'],
  },
];

export default function ModeSelectScreen() {
  const router = useRouter();
  const playerLevel = useGameStore((state) => state.playerLevel);
  const setGameMode = useGameStore((state) => state.setGameMode);

  const handleSelectMode = (mode) => {
    if (mode.locked && playerLevel < mode.minLevel) {
      triggerHaptic('error');
      Alert.alert(
        'Mode Locked',
        `Zen Mode unlocks when you reach Level ${mode.minLevel}. Keep running to level up!`
      );
      return;
    }

    triggerHaptic('medium');
    audio.playSfx('click');
    setGameMode(mode.id);
    router.push('/gameplay');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      <HeaderBar title="SELECT MODE" />

      <View style={styles.content}>
        {MODES.map((mode) => {
          const isLocked = mode.locked && playerLevel < mode.minLevel;

          return (
            <Pressable
              key={mode.id}
              onPress={() => handleSelectMode(mode)}
              style={({ pressed }) => [
                styles.card,
                mode.borderGlow && { borderColor: mode.borderGlow },
                pressed && styles.cardPressed,
                isLocked && styles.cardLocked,
              ]}
            >
              <LinearGradient
                colors={mode.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />

              <View style={styles.cardContent}>
                {/* Left Icon */}
                <View
                  style={[
                    styles.iconBox,
                    { borderColor: isLocked ? 'rgba(255,255,255,0.1)' : mode.iconColor },
                  ]}
                >
                  <Ionicons
                    name={mode.icon}
                    size={26}
                    color={isLocked ? COLORS.textMuted : mode.iconColor}
                  />
                  {mode.hasNotification && <View style={styles.badgeDot} />}
                </View>

                {/* Text Info */}
                <View style={styles.textColumn}>
                  <Text style={[styles.modeTitle, isLocked && styles.titleLocked]}>
                    {mode.title}
                  </Text>
                  <Text style={styles.modeSubtitle}>{mode.subtitle}</Text>
                </View>

                {/* Right Action */}
                <View style={styles.rightAction}>
                  {isLocked ? (
                    <Ionicons name="lock-closed" size={20} color={COLORS.textMuted} />
                  ) : (
                    <Ionicons name="chevron-forward" size={22} color={COLORS.textSecondary} />
                  )}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Scenic Synthwave Neon Mountain Background at Bottom */}
      <View style={styles.mountainGraphic}>
        <Svg width={width} height={180} viewBox={`0 0 ${width} 180`}>
          <Path
            d={`M0 180 L${width * 0.2} 110 L${width * 0.45} 140 L${width * 0.75} 90 L${width} 180 Z`}
            fill="#0E143A"
            opacity="0.7"
          />
          <Path
            d={`M0 180 L${width * 0.3} 120 L${width * 0.55} 70 L${width * 0.8} 130 L${width} 180 Z`}
            fill="#090E26"
          />
          {/* Neon rim crest lines */}
          <Path
            d={`M0 180 L${width * 0.3} 120 L${width * 0.55} 70 L${width * 0.8} 130 L${width} 180`}
            stroke="#D946EF"
            strokeWidth="2"
            fill="none"
            opacity="0.8"
          />
          <Path
            d={`M${width * 0.2} 110 L${width * 0.45} 140 L${width * 0.75} 90`}
            stroke="#00F0FF"
            strokeWidth="1.5"
            fill="none"
            opacity="0.6"
          />
        </Svg>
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
    paddingHorizontal: 20,
    paddingTop: 16,
    zIndex: 2,
  },
  card: {
    borderRadius: 20,
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderWidth: 1.5,
    borderColor: 'rgba(56, 68, 128, 0.45)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    borderColor: COLORS.cyan,
  },
  cardLocked: {
    opacity: 0.65,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(12, 16, 40, 0.85)',
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginRight: 14,
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3366',
  },
  textColumn: {
    flex: 1,
  },
  modeTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  titleLocked: {
    color: COLORS.textSecondary,
  },
  modeSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  rightAction: {
    marginLeft: 10,
  },
  mountainGraphic: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 1,
    pointerEvents: 'none',
  },
});
