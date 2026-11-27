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
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import CoinDisplay from '../src/components/CoinDisplay';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

const { width } = Dimensions.get('window');

const POWERS = [
  {
    type: 'freeze',
    title: 'Freeze',
    desc: 'Stop time\nfor 2s',
    icon: 'snow',
    color: '#00F0FF',
    cost: 200,
    gradient: ['rgba(0, 240, 255, 0.25)', 'rgba(12, 18, 48, 0.9)'],
  },
  {
    type: 'rewind',
    title: 'Rewind',
    desc: 'Go back\n3s',
    icon: 'play-back',
    color: '#D946EF',
    cost: 350,
    gradient: ['rgba(217, 70, 239, 0.25)', 'rgba(12, 18, 48, 0.9)'],
  },
  {
    type: 'steal',
    title: 'Steal',
    desc: 'Gain\n+5s',
    icon: 'flash',
    color: '#FFB800',
    cost: 250,
    gradient: ['rgba(255, 184, 0, 0.25)', 'rgba(12, 18, 48, 0.9)'],
  },
];

export default function TimePowersScreen() {
  const router = useRouter();

  const coins = useGameStore((state) => state.coins);
  const freezeUses = useGameStore((state) => state.freezeUses);
  const rewindUses = useGameStore((state) => state.rewindUses);
  const stealUses = useGameStore((state) => state.stealUses);
  const buyPower = useGameStore((state) => state.buyPower);

  const getPowerUses = (type) => {
    if (type === 'freeze') return freezeUses;
    if (type === 'rewind') return rewindUses;
    if (type === 'steal') return stealUses;
    return 0;
  };

  const handleBuy = (power) => {
    if (coins < power.cost) {
      triggerHaptic('error');
      Alert.alert('Insufficient Coins', `You need 🪙 ${power.cost} to buy 1 extra use.`);
      return;
    }

    const success = buyPower(power.type, power.cost);
    if (success) {
      triggerHaptic('success');
      audio.playSfx('click');
    }
  };

  const handleClose = () => {
    triggerHaptic('light');
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.placeholder} />
        <Text style={styles.headerTitle}>TIME POWERS</Text>
        <Pressable onPress={handleClose} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      {/* Coin Balance */}
      <View style={styles.coinBar}>
        <CoinDisplay />
      </View>

      {/* 3 Time Power Cards Side by Side */}
      <View style={styles.cardsRow}>
        {POWERS.map((power) => {
          const uses = getPowerUses(power.type);

          return (
            <View
              key={power.type}
              style={[
                styles.card,
                {
                  borderColor: power.color,
                  shadowColor: power.color,
                },
              ]}
            >
              <LinearGradient
                colors={power.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />

              {/* Power Icon */}
              <View style={[styles.iconBox, { borderColor: power.color }]}>
                <Ionicons name={power.icon} size={28} color={power.color} />
              </View>

              {/* Power Name & Description */}
              <Text style={styles.cardTitle}>{power.title}</Text>
              <Text style={styles.cardDesc}>{power.desc}</Text>

              {/* Current Inventory Count */}
              <View style={styles.usesBadge}>
                <Text style={styles.usesText}>Uses: {uses}</Text>
              </View>

              {/* Buy Button */}
              <Pressable
                onPress={() => handleBuy(power)}
                style={({ pressed }) => [
                  styles.buyBtn,
                  { borderColor: power.color },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={styles.buyBtnText}>+1 (🪙{power.cost})</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      {/* Glowing Circular Energy Portal / Platform at Bottom */}
      <View style={styles.portalPlatform}>
        <Svg width={width} height={180} viewBox={`0 0 ${width} 180`}>
          <Defs>
            <RadialGradient id="floorPortal" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#D946EF" stopOpacity="0.8" />
              <Stop offset="50%" stopColor="#00F0FF" stopOpacity="0.4" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Glowing oval floor perspective rings */}
          <Circle
            cx={width / 2}
            cy="110"
            r="80"
            fill="url(#floorPortal)"
            transform={`scale(1, 0.42) translate(0, 150)`}
          />
          <Circle
            cx={width / 2}
            cy="110"
            r="80"
            stroke="#00F0FF"
            strokeWidth="2.5"
            fill="none"
            opacity="0.8"
            transform={`scale(1, 0.42) translate(0, 150)`}
          />
          <Circle
            cx={width / 2}
            cy="110"
            r="55"
            stroke="#D946EF"
            strokeWidth="2"
            fill="none"
            opacity="0.8"
            transform={`scale(1, 0.42) translate(0, 150)`}
          />
          <Circle
            cx={width / 2}
            cy="110"
            r="30"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            fill="none"
            opacity="0.9"
            transform={`scale(1, 0.42) translate(0, 150)`}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(23, 29, 64, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    width: 38,
  },
  coinBar: {
    alignItems: 'center',
    marginBottom: 16,
  },
  cardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 2,
  },
  card: {
    width: '31%',
    borderRadius: 18,
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderWidth: 1.5,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(12, 16, 42, 0.8)',
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  cardDesc: {
    color: COLORS.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 14,
    minHeight: 28,
  },
  usesBadge: {
    backgroundColor: 'rgba(23, 29, 64, 0.85)',
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 10,
    marginBottom: 12,
  },
  usesText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  buyBtn: {
    backgroundColor: 'rgba(23, 29, 64, 0.9)',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 6,
    width: '100%',
    alignItems: 'center',
  },
  buyBtnText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  portalPlatform: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    zIndex: 1,
    pointerEvents: 'none',
  },
});
