import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { COLORS } from '../constants/theme';
import { useGameStore } from '../store/gameStore';
import { triggerHaptic } from '../services/hapticsService';

export default function CoinDisplay({ onAddPress }) {
  const coins = useGameStore((state) => state.coins);

  const handleAdd = () => {
    triggerHaptic('light');
    if (onAddPress) {
      onAddPress();
    } else {
      // Bonus coins development cheat / reward preview
      useGameStore.getState().addCoins(500);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.coinIconWrapper}>
        <Text style={styles.coinEmoji}>🪙</Text>
      </View>
      <Text style={styles.coinText}>{coins.toLocaleString()}</Text>
      <Pressable onPress={handleAdd} style={styles.plusBtn}>
        <Text style={styles.plusText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(23, 29, 64, 0.75)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 184, 0, 0.4)',
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  coinIconWrapper: {
    marginRight: 6,
  },
  coinEmoji: {
    fontSize: 16,
  },
  coinText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    marginRight: 6,
  },
  plusBtn: {
    backgroundColor: 'rgba(255, 184, 0, 0.25)',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: {
    color: '#FFB800',
    fontWeight: '800',
    fontSize: 14,
    lineHeight: 18,
  },
});
