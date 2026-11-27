import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Dimensions,
  Pressable,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  GestureDetector,
  Gesture,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  runOnJS,
} from 'react-native-reanimated';
import Svg, {
  Line,
  Polygon,
  Rect,
  Circle,
  G,
  Defs,
  LinearGradient as SvgGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { COLORS } from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import { GameEngine } from '../src/game/GameEngine';
import GameTimer from '../src/components/GameTimer';
import EnergyOrb from '../src/components/EnergyOrb';
import NeonButton from '../src/components/NeonButton';
import { triggerHaptic } from '../src/services/hapticsService';
import { audio } from '../src/services/audioService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function GameplayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Store state & powers
  const equippedSkin = useGameStore((state) => state.equippedSkin);
  const freezeUses = useGameStore((state) => state.freezeUses);
  const rewindUses = useGameStore((state) => state.rewindUses);
  const stealUses = useGameStore((state) => state.stealUses);
  const recordGameFinished = useGameStore((state) => state.recordGameFinished);
  const addCoins = useGameStore((state) => state.addCoins);

  // Gameplay state
  const [gameState, setGameState] = useState(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [timeRemaining, setTimeRemaining] = useState(15.0);
  const [floatingBonus, setFloatingBonus] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Powers inventory for current run
  const [powersLeft, setPowersLeft] = useState({
    freeze: freezeUses,
    rewind: rewindUses,
    steal: stealUses,
  });

  // Reanimated values for player smooth lane transition & effects
  const playerXAnim = useSharedValue(SCREEN_WIDTH / 2);
  const shakeX = useSharedValue(0);
  const freezeOverlayOpacity = useSharedValue(0);
  const rewindOverlayOpacity = useSharedValue(0);

  const engineRef = useRef(null);
  const animFrameRef = useRef(null);

  // Game over handler
  const handleGameOver = (results) => {
    triggerHaptic('error');
    audio.playSfx('game_over');

    const { isNewRecord, coinsEarned } = recordGameFinished(results);

    setTimeout(() => {
      router.replace({
        pathname: '/game-over',
        params: {
          score: results.score,
          survivalTime: results.survivalTime,
          timeEarned: results.timeEarned,
          fragments: results.fragments,
          isNewRecord: isNewRecord ? '1' : '0',
          coinsEarned,
        },
      });
    }, 400);
  };

  const handleCrash = () => {
    triggerHaptic('heavy');
    audio.playSfx('crash');
    shakeX.value = withSequence(
      withTiming(-14, { duration: 40 }),
      withTiming(14, { duration: 40 }),
      withTiming(-8, { duration: 40 }),
      withTiming(8, { duration: 40 }),
      withTiming(0, { duration: 40 })
    );
  };

  const handleTimeBonus = (bonus) => {
    triggerHaptic('medium');
    audio.playSfx('fragment');
    setFloatingBonus(bonus);
    setTimeout(() => setFloatingBonus(0), 700);
  };

  const handleCoinCollected = () => {
    triggerHaptic('light');
    audio.playSfx('click');
    addCoins(1);
  };

  // Initialize engine & background music
  useEffect(() => {
    audio.startMusic();

    const engine = new GameEngine({
      screenWidth: SCREEN_WIDTH,
      screenHeight: SCREEN_HEIGHT,
      onGameOver: handleGameOver,
      onScoreUpdate: (newScore, newCombo) => {
        setScore(newScore);
        setCombo(newCombo);
      },
      onTimeBonus: handleTimeBonus,
      onCoinCollected: handleCoinCollected,
      onCrash: handleCrash,
    });

    engineRef.current = engine;
    playerXAnim.value = engine.getPlayerX();
    setGameState(engine.getState());
    engine.start();

    let isMounted = true;
    let lastUiUpdate = Date.now();

    const loop = () => {
      if (!isMounted) return;
      if (engineRef.current) {
        const state = engineRef.current.update();
        setGameState(state);

        // Update UI state at controlled intervals
        const now = Date.now();
        if (now - lastUiUpdate > 80) {
          lastUiUpdate = now;
          setTimeRemaining(state.timeRemaining);
        }

        // Smoothly interpolate player X position
        playerXAnim.value = withSpring(state.playerX, {
          damping: 20,
          stiffness: 280,
          mass: 0.6,
        });
      }
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      isMounted = false;
      audio.stopMusic();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Lane movement triggers
  const shiftLeft = () => {
    if (engineRef.current && !isPaused) {
      if (engineRef.current.moveLeft()) {
        triggerHaptic('selection');
        audio.playSfx('lane_switch');
      }
    }
  };

  const shiftRight = () => {
    if (engineRef.current && !isPaused) {
      if (engineRef.current.moveRight()) {
        triggerHaptic('selection');
        audio.playSfx('lane_switch');
      }
    }
  };

  // Pan & tap gesture controls
  const swipeGesture = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .onEnd((e) => {
      if (e.translationX < -20) {
        runOnJS(shiftLeft)();
      } else if (e.translationX > 20) {
        runOnJS(shiftRight)();
      }
    });

  const tapGesture = Gesture.Tap().onEnd((e) => {
    if (e.x < SCREEN_WIDTH * 0.45) {
      runOnJS(shiftLeft)();
    } else if (e.x > SCREEN_WIDTH * 0.55) {
      runOnJS(shiftRight)();
    }
  });

  const combinedGestures = Gesture.Race(swipeGesture, tapGesture);

  // Power actions
  const handleUseFreeze = () => {
    if (powersLeft.freeze <= 0 || isPaused) return;
    triggerHaptic('heavy');
    audio.playSfx('freeze');
    setPowersLeft((prev) => ({ ...prev, freeze: prev.freeze - 1 }));
    engineRef.current?.triggerFreeze();

    freezeOverlayOpacity.value = withSequence(
      withTiming(0.65, { duration: 150 }),
      withTiming(0.35, { duration: 1700 }),
      withTiming(0, { duration: 300 })
    );
  };

  const handleUseRewind = () => {
    if (powersLeft.rewind <= 0 || isPaused) return;
    triggerHaptic('heavy');
    audio.playSfx('rewind');
    setPowersLeft((prev) => ({ ...prev, rewind: prev.rewind - 1 }));
    const success = engineRef.current?.triggerRewind();

    if (success) {
      rewindOverlayOpacity.value = withSequence(
        withTiming(0.8, { duration: 100 }),
        withTiming(0, { duration: 400 })
      );
    }
  };

  const handleUseSteal = () => {
    if (powersLeft.steal <= 0 || isPaused) return;
    triggerHaptic('heavy');
    audio.playSfx('steal');
    setPowersLeft((prev) => ({ ...prev, steal: prev.steal - 1 }));
    engineRef.current?.triggerSteal();
  };

  const handlePause = () => {
    triggerHaptic('light');
    audio.playSfx('click');
    engineRef.current?.pause();
    setIsPaused(true);
  };

  const handleResume = () => {
    triggerHaptic('light');
    audio.playSfx('click');
    engineRef.current?.resume();
    setIsPaused(false);
  };

  const handleQuit = () => {
    triggerHaptic('medium');
    setIsPaused(false);
    router.replace('/home');
  };

  // Animated styles
  const animatedPlayerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: playerXAnim.value - 24 }],
  }));

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const animatedFreezeOverlayStyle = useAnimatedStyle(() => ({
    opacity: freezeOverlayOpacity.value,
  }));

  const animatedRewindOverlayStyle = useAnimatedStyle(() => ({
    opacity: rewindOverlayOpacity.value,
  }));

  const yHorizon = SCREEN_HEIGHT * 0.12;
  const yBottom = SCREEN_HEIGHT;
  const playerY = yHorizon + 0.72 * (yBottom - yHorizon);

  return (
    <GestureDetector gesture={combinedGestures}>
      <Animated.View style={[styles.container, animatedContainerStyle]}>
        {/* Background Dark Space Gradient */}
        <LinearGradient
          colors={['#040612', '#0A0F2B', '#050716']}
          style={StyleSheet.absoluteFillObject}
        />

        {/* 3D Track Perspective Mesh & Grid */}
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
          <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
            <Defs>
              <SvgGradient id="trackGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#0B1038" stopOpacity="0.4" />
                <Stop offset="50%" stopColor="#141B4D" stopOpacity="0.8" />
                <Stop offset="100%" stopColor="#06091F" stopOpacity="0.95" />
              </SvgGradient>

              <SvgGradient id="laneLineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="transparent" stopOpacity="0" />
                <Stop offset="30%" stopColor="#00F0FF" stopOpacity="0.4" />
                <Stop offset="100%" stopColor="#00F0FF" stopOpacity="0.9" />
              </SvgGradient>

              <SvgGradient id="sideWallLeft" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#00F0FF" stopOpacity="0.35" />
                <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
              </SvgGradient>

              <SvgGradient id="sideWallRight" x1="100%" y1="0%" x2="0%" y2="0%">
                <Stop offset="0%" stopColor="#D946EF" stopOpacity="0.35" />
                <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
              </SvgGradient>
            </Defs>

            {/* Receding Perspective Track Polygon */}
            <Polygon
              points={`
                ${SCREEN_WIDTH * 0.30},${yHorizon}
                ${SCREEN_WIDTH * 0.70},${yHorizon}
                ${SCREEN_WIDTH * 0.94},${yBottom}
                ${SCREEN_WIDTH * 0.06},${yBottom}
              `}
              fill="url(#trackGrad)"
            />

            {/* Side wall glow bands */}
            <Polygon
              points={`0,0 ${SCREEN_WIDTH * 0.30},${yHorizon} ${SCREEN_WIDTH * 0.06},${yBottom} 0,${yBottom}`}
              fill="url(#sideWallLeft)"
            />
            <Polygon
              points={`${SCREEN_WIDTH},0 ${SCREEN_WIDTH * 0.70},${yHorizon} ${SCREEN_WIDTH * 0.94},${yBottom} ${SCREEN_WIDTH},${yBottom}`}
              fill="url(#sideWallRight)"
            />

            {/* Perspective Lane Dividers (Lane 0|1 and Lane 1|2) */}
            <Line
              x1={SCREEN_WIDTH * 0.433}
              y1={yHorizon}
              x2={SCREEN_WIDTH * 0.353}
              y2={yBottom}
              stroke="url(#laneLineGrad)"
              strokeWidth="2.5"
            />
            <Line
              x1={SCREEN_WIDTH * 0.567}
              y1={yHorizon}
              x2={SCREEN_WIDTH * 0.647}
              y2={yBottom}
              stroke="url(#laneLineGrad)"
              strokeWidth="2.5"
            />

            {/* Horizontal Grid speed lines */}
            {[0.18, 0.32, 0.48, 0.65, 0.82].map((t, idx) => {
              const y = yHorizon + t * (yBottom - yHorizon);
              const left = SCREEN_WIDTH * (0.30 + t * (0.06 - 0.30));
              const right = SCREEN_WIDTH * (0.70 + t * (0.94 - 0.70));
              return (
                <Line
                  key={idx}
                  x1={left}
                  y1={y}
                  x2={right}
                  y2={y}
                  stroke="#3B488C"
                  strokeWidth="1.2"
                  strokeOpacity={0.25 + t * 0.5}
                />
              );
            })}
          </Svg>
        </View>

        {/* Dynamic Obstacles & Collectibles on Track */}
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
          <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
            {/* Obstacles (Neon Purple 3D Barriers) */}
            {gameState?.obstacles?.map((obs) => (
              <G key={obs.id}>
                <Rect
                  x={obs.x - obs.width / 2}
                  y={obs.y - obs.height / 2}
                  width={obs.width}
                  height={obs.height}
                  rx={6 * obs.scale}
                  fill="#6B13A8"
                  stroke="#D946EF"
                  strokeWidth={2.5 * obs.scale}
                />
                <Rect
                  x={obs.x - obs.width / 2 + 3}
                  y={obs.y - obs.height / 2 + 2}
                  width={obs.width - 6}
                  height={5 * obs.scale}
                  rx={2}
                  fill="#FF80F5"
                />
              </G>
            ))}

            {/* Collectibles (Fragments, Coins, Steal Orbs) */}
            {gameState?.collectibles?.map((item) => (
              <G key={item.id}>
                {item.type === 'coin' ? (
                  // Golden Coin
                  <G>
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius + 6 * item.scale}
                      fill="rgba(255, 184, 0, 0.35)"
                    />
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius}
                      fill="#FFD700"
                      stroke="#FFA500"
                      strokeWidth={2 * item.scale}
                    />
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius * 0.65}
                      stroke="#FFB800"
                      strokeWidth={1.5}
                      fill="none"
                    />
                    <SvgText
                      x={item.x}
                      y={item.y + 4 * item.scale}
                      fill="#7A4E00"
                      fontSize={11 * item.scale}
                      fontWeight="900"
                      textAnchor="middle"
                    >
                      $
                    </SvgText>
                  </G>
                ) : item.type === 'steal_orb' ? (
                  // +5s Golden Steal Orb
                  <G>
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius + 8 * item.scale}
                      fill="rgba(255, 184, 0, 0.4)"
                    />
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius}
                      fill="#FF9900"
                      stroke="#FFFFFF"
                      strokeWidth={2 * item.scale}
                    />
                    <SvgText
                      x={item.x}
                      y={item.y + 4 * item.scale}
                      fill="#070814"
                      fontSize={11 * item.scale}
                      fontWeight="900"
                      textAnchor="middle"
                    >
                      +5s
                    </SvgText>
                  </G>
                ) : (
                  // +1s Glowing Emerald/Cyan Energy Fragment
                  <G>
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius + 7 * item.scale}
                      fill="rgba(0, 255, 157, 0.3)"
                    />
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius}
                      fill="#00FF9D"
                      stroke="#FFFFFF"
                      strokeWidth={1.8 * item.scale}
                    />
                    <SvgText
                      x={item.x}
                      y={item.y + 4 * item.scale}
                      fill="#070814"
                      fontSize={11 * item.scale}
                      fontWeight="900"
                      textAnchor="middle"
                    >
                      +1s
                    </SvgText>
                  </G>
                )}
              </G>
            ))}
          </Svg>
        </View>

        {/* Player Energy Orb */}
        <Animated.View
          style={[
            styles.playerContainer,
            { top: playerY - 24 },
            animatedPlayerStyle,
          ]}
          pointerEvents="none"
        >
          <LinearGradient
            colors={['transparent', 'rgba(0, 240, 255, 0.45)']}
            style={styles.playerTrail}
          />
          <EnergyOrb skinId={equippedSkin} size={48} animated={true} glow={true} />
        </Animated.View>

        {/* Pin HUD Layer strictly on top using absolute positioning & safe area */}
        <View
          style={[
            styles.hudOverlay,
            {
              paddingTop: insets.top + 10,
              paddingBottom: insets.bottom + 16,
            },
          ]}
          pointerEvents="box-none"
        >
          {/* Top HUD Row */}
          <View style={styles.topHudRow}>
            {/* Pause Button */}
            <Pressable onPress={handlePause} style={styles.pauseBtn}>
              <Ionicons name="pause" size={20} color={COLORS.cyan} />
            </Pressable>

            {/* Center Circular Countdown Ring with floating bonus */}
            <GameTimer seconds={timeRemaining} floatingBonus={floatingBonus} />

            {/* Score & Combo */}
            <View style={styles.scoreContainer}>
              <Text style={styles.scoreLabel}>Score</Text>
              <Text style={styles.scoreValue}>{score.toLocaleString()}</Text>
              {combo > 1 && (
                <Text style={styles.comboValue}>Combo x{combo}</Text>
              )}
            </View>
          </View>

          {/* Bottom Powers Action Bar */}
          <View style={styles.bottomPowersBar}>
            {/* Freeze */}
            <Pressable
              onPress={handleUseFreeze}
              disabled={powersLeft.freeze <= 0}
              style={({ pressed }) => [
                styles.powerBtn,
                styles.freezeBtn,
                pressed && styles.powerBtnPressed,
                powersLeft.freeze <= 0 && styles.powerBtnDisabled,
              ]}
            >
              <Ionicons name="snow" size={24} color="#00F0FF" />
              <View style={[styles.powerBadge, { backgroundColor: '#00F0FF' }]}>
                <Text style={styles.powerBadgeText}>{powersLeft.freeze}</Text>
              </View>
            </Pressable>

            {/* Rewind */}
            <Pressable
              onPress={handleUseRewind}
              disabled={powersLeft.rewind <= 0}
              style={({ pressed }) => [
                styles.powerBtn,
                styles.rewindBtn,
                pressed && styles.powerBtnPressed,
                powersLeft.rewind <= 0 && styles.powerBtnDisabled,
              ]}
            >
              <Ionicons name="play-back" size={24} color="#D946EF" />
              <View style={[styles.powerBadge, { backgroundColor: '#D946EF' }]}>
                <Text style={styles.powerBadgeText}>{powersLeft.rewind}</Text>
              </View>
            </Pressable>

            {/* Steal */}
            <Pressable
              onPress={handleUseSteal}
              disabled={powersLeft.steal <= 0}
              style={({ pressed }) => [
                styles.powerBtn,
                styles.stealBtn,
                pressed && styles.powerBtnPressed,
                powersLeft.steal <= 0 && styles.powerBtnDisabled,
              ]}
            >
              <Ionicons name="flash" size={24} color="#FFB800" />
              <View style={[styles.powerBadge, { backgroundColor: '#FFB800' }]}>
                <Text style={styles.powerBadgeText}>{powersLeft.steal}</Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* Freeze Screen Overlay */}
        <Animated.View
          style={[styles.fullscreenOverlay, styles.freezeOverlay, animatedFreezeOverlayStyle]}
          pointerEvents="none"
        >
          <Text style={styles.freezeBannerText}>TIME FROZEN</Text>
        </Animated.View>

        {/* Rewind Screen Overlay */}
        <Animated.View
          style={[styles.fullscreenOverlay, styles.rewindOverlay, animatedRewindOverlayStyle]}
          pointerEvents="none"
        >
          <Text style={styles.rewindBannerText}>REWINDING...</Text>
        </Animated.View>

        {/* Pause Modal */}
        <Modal visible={isPaused} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>GAME PAUSED</Text>

              <NeonButton
                title="RESUME"
                icon={<Ionicons name="play" size={20} color="#FFFFFF" />}
                onPress={handleResume}
                size="medium"
                variant="primary"
                style={{ width: '100%', marginBottom: 12 }}
              />

              <NeonButton
                title="QUIT RUN"
                onPress={handleQuit}
                size="medium"
                variant="glass"
                style={{ width: '100%' }}
              />
            </View>
          </View>
        </Modal>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgDark,
  },
  playerContainer: {
    position: 'absolute',
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  playerTrail: {
    position: 'absolute',
    bottom: -36,
    width: 22,
    height: 36,
    borderRadius: 11,
  },
  hudOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 25,
  },
  topHudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pauseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(23, 29, 64, 0.85)',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 240, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreContainer: {
    alignItems: 'flex-end',
    minWidth: 84,
  },
  scoreLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  scoreValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  comboValue: {
    color: COLORS.magenta,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
    textShadowColor: COLORS.magenta,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  bottomPowersBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 22,
  },
  powerBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(18, 23, 52, 0.9)',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  powerBtnPressed: {
    transform: [{ scale: 0.92 }],
  },
  powerBtnDisabled: {
    opacity: 0.35,
  },
  freezeBtn: {
    borderColor: '#00F0FF',
    shadowColor: '#00F0FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  rewindBtn: {
    borderColor: '#D946EF',
    shadowColor: '#D946EF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  stealBtn: {
    borderColor: '#FFB800',
    shadowColor: '#FFB800',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  powerBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#070814',
  },
  powerBadgeText: {
    color: '#070814',
    fontSize: 11,
    fontWeight: '900',
  },
  fullscreenOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freezeOverlay: {
    backgroundColor: 'rgba(0, 240, 255, 0.25)',
    borderWidth: 6,
    borderColor: '#00F0FF',
  },
  freezeBannerText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: '#00F0FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
  rewindOverlay: {
    backgroundColor: 'rgba(217, 70, 239, 0.3)',
    borderWidth: 6,
    borderColor: '#D946EF',
  },
  rewindBannerText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: '#D946EF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#0F1433',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: COLORS.cyan,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 20,
  },
});
