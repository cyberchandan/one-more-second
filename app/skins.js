import React, { useState } from 'react';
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
import { COLORS } from '../src/constants/theme';
import { SKINS } from '../src/constants/skins';
import { useGameStore } from '../src/store/gameStore';
import HeaderBar from '../src/components/HeaderBar';
import CoinDisplay from '../src/components/CoinDisplay';
import EnergyOrb from '../src/components/EnergyOrb';
import NeonButton from '../src/components/NeonButton';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

const { width } = Dimensions.get('window');

export default function SkinsScreen() {
  const router = useRouter();

  const equippedSkin = useGameStore((state) => state.equippedSkin);
  const unlockedSkins = useGameStore((state) => state.unlockedSkins);
  const coins = useGameStore((state) => state.coins);
  const unlockSkin = useGameStore((state) => state.unlockSkin);
  const equipSkin = useGameStore((state) => state.equipSkin);

  const [selectedIndex, setSelectedIndex] = useState(() => {
    const idx = SKINS.findIndex((s) => s.id === equippedSkin);
    return idx >= 0 ? idx : 0;
  });

  const currentSkin = SKINS[selectedIndex];
  const isUnlocked = unlockedSkins.includes(currentSkin.id);
  const isEquipped = equippedSkin === currentSkin.id;

  const handlePrev = () => {
    triggerHaptic('light');
    setSelectedIndex((prev) => (prev > 0 ? prev - 1 : SKINS.length - 1));
  };

  const handleNext = () => {
    triggerHaptic('light');
    setSelectedIndex((prev) => (prev < SKINS.length - 1 ? prev + 1 : 0));
  };

  const handleAction = () => {
    if (isEquipped) return;

    if (isUnlocked) {
      equipSkin(currentSkin.id);
      triggerHaptic('success');
      audio.playSfx('click');
    } else {
      if (coins < currentSkin.cost) {
        triggerHaptic('error');
        Alert.alert(
          'Insufficient Coins',
          `You need 🪙 ${currentSkin.cost.toLocaleString()} coins to unlock ${currentSkin.name}.`
        );
        return;
      }

      const success = unlockSkin(currentSkin.id, currentSkin.cost);
      if (success) {
        triggerHaptic('success');
        audio.playSfx('click');
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      <HeaderBar title="SKINS" rightElement={<CoinDisplay />} />

      <View style={styles.content}>
        {/* Center Showcase Carousel */}
        <View style={styles.showcaseSection}>
          <Pressable onPress={handlePrev} style={styles.carouselArrow}>
            <Ionicons name="chevron-back" size={28} color={COLORS.textSecondary} />
          </Pressable>

          <View style={styles.orbDisplayContainer}>
            <EnergyOrb skinId={currentSkin.id} size={110} animated={true} glow={true} />
            <Text style={styles.skinName}>{currentSkin.name}</Text>
            <View
              style={[
                styles.rarityPill,
                { backgroundColor: currentSkin.rarityColor + '33', borderColor: currentSkin.rarityColor },
              ]}
            >
              <Text style={[styles.rarityText, { color: currentSkin.rarityColor }]}>
                {currentSkin.rarity}
              </Text>
            </View>
          </View>

          <Pressable onPress={handleNext} style={styles.carouselArrow}>
            <Ionicons name="chevron-forward" size={28} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        {/* 2x3 Grid of Skins */}
        <View style={styles.gridContainer}>
          {SKINS.map((skin, idx) => {
            const unlocked = unlockedSkins.includes(skin.id);
            const equipped = equippedSkin === skin.id;
            const isSelected = selectedIndex === idx;

            return (
              <Pressable
                key={skin.id}
                onPress={() => {
                  triggerHaptic('light');
                  setSelectedIndex(idx);
                }}
                style={[
                  styles.skinCard,
                  isSelected && styles.skinCardSelected,
                  { borderColor: isSelected ? skin.primaryColor : 'rgba(56, 68, 128, 0.45)' },
                ]}
              >
                <EnergyOrb skinId={skin.id} size={46} animated={false} glow={false} />

                {/* Equipped Checkmark */}
                {equipped && (
                  <View style={styles.equippedBadge}>
                    <Ionicons name="checkmark" size={12} color="#070814" />
                  </View>
                )}

                {/* Locked Lock Icon */}
                {!unlocked && (
                  <View style={styles.lockedBadge}>
                    <Ionicons name="lock-closed" size={12} color="#FFFFFF" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Bottom Action Button */}
        <View style={styles.bottomSection}>
          <NeonButton
            title={
              isEquipped
                ? 'Equipped'
                : isUnlocked
                ? 'Equip Skin'
                : `Unlock for 🪙 ${currentSkin.cost.toLocaleString()}`
            }
            onPress={handleAction}
            disabled={isEquipped}
            variant={isUnlocked ? 'cyan' : 'primary'}
            size="large"
            style={styles.actionBtn}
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
  },
  showcaseSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  carouselArrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(23, 29, 64, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbDisplayContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  skinName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginTop: 14,
  },
  rarityPill: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 3,
    paddingHorizontal: 12,
    marginTop: 6,
  },
  rarityText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  skinCard: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 18,
    backgroundColor: 'rgba(18, 23, 52, 0.85)',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  skinCardSelected: {
    backgroundColor: 'rgba(28, 36, 78, 0.9)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 6,
  },
  equippedBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSection: {
    marginTop: 10,
  },
  actionBtn: {
    width: '100%',
  },
});
