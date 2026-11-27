import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  ScrollView,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import NeonButton from '../src/components/NeonButton';
import CoinDisplay from '../src/components/CoinDisplay';
import EnergyOrb from '../src/components/EnergyOrb';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

export default function HomeScreen() {
  const router = useRouter();

  const playerName = useGameStore((state) => state.playerName);
  const playerLevel = useGameStore((state) => state.playerLevel);
  const equippedSkin = useGameStore((state) => state.equippedSkin);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const toggleSound = useGameStore((state) => state.toggleSound);
  const setPlayerName = useGameStore((state) => state.setPlayerName);

  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [tempName, setTempName] = useState(playerName);
  const [helpModalVisible, setHelpModalVisible] = useState(false);

  const handlePlay = () => {
    triggerHaptic('heavy');
    audio.playSfx('click');
    router.push('/mode-select');
  };

  const handleToggleSound = () => {
    triggerHaptic('light');
    const newState = toggleSound();
    if (newState) audio.playSfx('click');
  };

  const handleSaveName = () => {
    if (tempName.trim()) {
      setPlayerName(tempName.trim());
      setNameModalVisible(false);
      triggerHaptic('success');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#060815', '#0A0E2A', '#060814']}
        style={StyleSheet.absoluteFillObject}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header Row */}
        <View style={styles.topRow}>
          {/* Player profile */}
          <Pressable
            onPress={() => {
              setTempName(playerName);
              setNameModalVisible(true);
            }}
            style={styles.profileBadge}
          >
            <View style={styles.avatarCircle}>
              <EnergyOrb skinId={equippedSkin} size={34} animated={false} glow={false} />
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>Lv.{playerLevel}</Text>
              </View>
            </View>
            <View style={styles.nameRow}>
              <Text style={styles.playerName}>{playerName}</Text>
              <Ionicons name="pencil" size={13} color={COLORS.cyan} style={styles.editIcon} />
            </View>
          </Pressable>

          {/* Coin balance */}
          <CoinDisplay />
        </View>

        {/* Brand Center Glow & Logo */}
        <View style={styles.brandContainer}>
          <View style={styles.orbBackdrop}>
            <LinearGradient
              colors={['rgba(0, 240, 255, 0.25)', 'rgba(217, 70, 239, 0.25)', 'transparent']}
              style={styles.circularGlow}
            />
          </View>
          <Text style={styles.brandTitleSub}>ONE MORE</Text>
          <Text style={styles.brandTitleMain}>SECOND</Text>
        </View>

        {/* Large Primary PLAY Button */}
        <View style={styles.playButtonWrapper}>
          <NeonButton
            title="PLAY"
            icon={<Ionicons name="play" size={24} color="#FFFFFF" />}
            onPress={handlePlay}
            variant="primary"
            size="large"
            style={styles.playBtn}
            glowColor={COLORS.magenta}
          />
        </View>

        {/* 2x3 Grid Menu */}
        <View style={styles.menuGrid}>
          {/* Row 1 */}
          <View style={styles.gridRow}>
            {/* Daily Challenge */}
            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                router.push('/mode-select');
              }}
              style={({ pressed }) => [styles.menuCard, pressed && styles.cardPressed]}
            >
              <View style={styles.badgeDot} />
              <Ionicons name="calendar-outline" size={24} color={COLORS.purple} />
              <Text style={styles.menuCardText}>Daily Challenge</Text>
            </Pressable>

            {/* Leaderboard */}
            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                router.push('/leaderboard');
              }}
              style={({ pressed }) => [styles.menuCard, pressed && styles.cardPressed]}
            >
              <View style={styles.badgeDot} />
              <Ionicons name="trophy-outline" size={24} color={COLORS.amber} />
              <Text style={styles.menuCardText}>Leaderboard</Text>
            </Pressable>
          </View>

          {/* Row 2 */}
          <View style={styles.gridRow}>
            {/* Skins */}
            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                router.push('/skins');
              }}
              style={({ pressed }) => [styles.menuCard, pressed && styles.cardPressed]}
            >
              <Ionicons name="planet-outline" size={24} color={COLORS.cyan} />
              <Text style={styles.menuCardText}>Skins</Text>
            </Pressable>

            {/* Power Ups */}
            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                router.push('/time-powers');
              }}
              style={({ pressed }) => [styles.menuCard, pressed && styles.cardPressed]}
            >
              <Ionicons name="flash-outline" size={24} color={COLORS.cyan} />
              <Text style={styles.menuCardText}>Power Ups</Text>
            </Pressable>
          </View>

          {/* Row 3 */}
          <View style={styles.gridRow}>
            {/* Achievements */}
            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                router.push('/achievements');
              }}
              style={({ pressed }) => [styles.menuCard, pressed && styles.cardPressed]}
            >
              <Ionicons name="star-outline" size={24} color={COLORS.amber} />
              <Text style={styles.menuCardText}>Achievements</Text>
            </Pressable>

            {/* Daily Reward */}
            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                router.push('/rewards');
              }}
              style={({ pressed }) => [styles.menuCard, pressed && styles.cardPressed]}
            >
              <View style={styles.badgeDot} />
              <Ionicons name="gift-outline" size={24} color={COLORS.magenta} />
              <Text style={styles.menuCardText}>Daily Reward</Text>
            </Pressable>
          </View>
        </View>

        {/* Bottom Quick Actions Row */}
        <View style={styles.bottomQuickRow}>
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              router.push('/settings');
            }}
            style={styles.quickActionBtn}
          >
            <Ionicons name="settings-outline" size={22} color={COLORS.textSecondary} />
            <Text style={styles.quickActionLabel}>Settings</Text>
          </Pressable>

          <Pressable onPress={handleToggleSound} style={styles.quickActionBtn}>
            <Ionicons
              name={soundEnabled ? 'volume-high-outline' : 'volume-mute-outline'}
              size={22}
              color={soundEnabled ? COLORS.cyan : COLORS.textMuted}
            />
            <Text style={styles.quickActionLabel}>Sound</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              triggerHaptic('light');
              setHelpModalVisible(true);
            }}
            style={styles.quickActionBtn}
          >
            <Ionicons name="help-circle-outline" size={22} color={COLORS.textSecondary} />
            <Text style={styles.quickActionLabel}>Help</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Edit Name Modal */}
      <Modal visible={nameModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Player Profile</Text>
            <Text style={styles.modalSubtitle}>Customize your pilot callsign</Text>
            <TextInput
              value={tempName}
              onChangeText={setTempName}
              maxLength={14}
              placeholder="Enter name"
              placeholderTextColor={COLORS.textMuted}
              style={styles.nameInput}
            />
            <View style={styles.modalBtnRow}>
              <Pressable
                onPress={() => setNameModalVisible(false)}
                style={[styles.modalBtn, styles.modalBtnCancel]}
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveName}
                style={[styles.modalBtn, styles.modalBtnSave]}
              >
                <Text style={styles.modalBtnSaveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Help / Guide Modal */}
      <Modal visible={helpModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>HOW TO PLAY</Text>
            <ScrollView style={{ marginVertical: 12 }}>
              <Text style={styles.guideText}>
                ⏱ <Text style={{ color: COLORS.cyan, fontWeight: '700' }}>SURVIVE THE CLOCK:</Text> You start with 15 seconds. Every second, your time drops!
              </Text>
              <Text style={styles.guideText}>
                💎 <Text style={{ color: COLORS.green, fontWeight: '700' }}>COLLECT FRAGMENTS:</Text> Grab green +1s energy orbs to replenish your countdown.
              </Text>
              <Text style={styles.guideText}>
                🚧 <Text style={{ color: COLORS.red, fontWeight: '700' }}>DODGE OBSTACLES:</Text> Swipe Left / Right to shift between 3 lanes. Hitting a barrier ends your run!
              </Text>
              <Text style={styles.guideText}>
                ⚡ <Text style={{ color: COLORS.amber, fontWeight: '700' }}>TIME POWERS:</Text> Use Freeze (stops obstacles 2s), Rewind (step back 3s), and Steal (+5s)!
              </Text>
            </ScrollView>
            <NeonButton
              title="GOT IT"
              onPress={() => setHelpModalVisible(false)}
              size="medium"
              variant="cyan"
            />
          </View>
        </View>
      </Modal>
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
    paddingBottom: 24,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    position: 'relative',
    marginRight: 10,
  },
  levelBadge: {
    position: 'absolute',
    top: -4,
    left: -4,
    backgroundColor: 'rgba(121, 40, 202, 0.9)',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: COLORS.cyan,
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  editIcon: {
    marginLeft: 6,
  },
  brandContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    position: 'relative',
  },
  orbBackdrop: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circularGlow: {
    width: 220,
    height: 120,
    borderRadius: 60,
  },
  brandTitleSub: {
    color: COLORS.cyan,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 4,
    textShadowColor: COLORS.cyan,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  brandTitleMain: {
    color: COLORS.magenta,
    fontSize: 36,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 3,
    marginTop: -2,
    textShadowColor: COLORS.magenta,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  playButtonWrapper: {
    marginVertical: 14,
    alignItems: 'center',
  },
  playBtn: {
    width: '100%',
  },
  menuGrid: {
    marginVertical: 10,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  menuCard: {
    width: '48%',
    backgroundColor: 'rgba(18, 23, 52, 0.82)',
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(56, 68, 128, 0.5)',
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cardPressed: {
    transform: [{ scale: 0.97 }],
    backgroundColor: 'rgba(28, 36, 78, 0.9)',
    borderColor: COLORS.cyan,
  },
  badgeDot: {
    position: 'absolute',
    top: 10,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3366',
    shadowColor: '#FF3366',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 4,
  },
  menuCardText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
  bottomQuickRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 10,
  },
  quickActionBtn: {
    alignItems: 'center',
    padding: 8,
  },
  quickActionLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBox: {
    width: '100%',
    backgroundColor: '#0F1433',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 240, 255, 0.4)',
    padding: 24,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  modalSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 18,
  },
  nameInput: {
    backgroundColor: 'rgba(20, 26, 60, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.5)',
    borderRadius: 14,
    color: '#FFFFFF',
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalBtnCancel: {
    backgroundColor: 'rgba(30, 36, 72, 0.8)',
    marginRight: 8,
  },
  modalBtnCancelText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  modalBtnSave: {
    backgroundColor: COLORS.cyan,
    marginLeft: 8,
  },
  modalBtnSaveText: {
    color: '#070814',
    fontWeight: '800',
  },
  guideText: {
    color: '#E0E7FF',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
});
