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
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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

  // Store state & powers
  const equippedSkin = useGameStore((state) => state.equippedSkin);
  const freezeUses = useGameStore((state) => state.freezeUses);
  const rewindUses = useGameStore((state) => state.rewindUses);
  const stealUses = useGameStore((state) => state.stealUses);
  const recordGameFinished = useGameStore((state) => state.recordGameFinished);

  // Local run stats for HUD
  const [gameState, setGameState] = useState(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [timeRemaining, setTimeRemaining] = useState(15.0);
  const [floatingBonus, setFloatingBonus] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);
  const [isRewinding, setIsRewinding] = useState(false);

  // Remaining power counts during run
  const [powersLeft, setPowersLeft] = useState({
    freeze: freezeUses,
    rewind: rewindUses,
    steal: stealUses,
  });

  // Reanimated values for player smooth lane transition & screen shake
  const playerXAnim = useSharedValue(SCREEN_WIDTH / 2);
  const shakeX = useSharedValue(0);
  const freezeOverlayOpacity = useSharedValue(0);
  const rewindOverlayOpacity = useSharedValue(0);

  const engineRef = useRef(null);
  const animFrameRef = useRef(null);

  // Navigation to game over
  const handleGameOver = (results) => {
    triggerHaptic('error');
    audio.playSfx('game_over');

    // Record stats in store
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
    }, 450);
  };

  const handleCrash = () => {
    triggerHaptic('heavy');
    audio.playSfx('crash');
    // Screen shake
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

  // Initialize engine
  useEffect(() => {
    const engine = new GameEngine({
      screenWidth: SCREEN_WIDTH,
      screenHeight: SCREEN_HEIGHT,
      onGameOver: handleGameOver,
      onScoreUpdate: (newScore, newCombo) => {
        setScore(newScore);
        setCombo(newCombo);
      },
      onTimeBonus: handleTimeBonus,
      onCrash: handleCrash,
    });

    engineRef.current = engine;
    playerXAnim.value = engine.laneCenters[1]; // center lane
    engine.start();

    // 60 FPS Game Loop
    let isMounted = true;
    const loop = () => {
      if (!isMounted) return;
      if (engineRef.current) {
        const state = engineRef.current.update();
        setGameState({ ...state });
        setTimeRemaining(state.timeRemaining);
        setIsFrozen(state.isFrozen);

        // Update player X animation target
        playerXAnim.value = withSpring(state.playerX, {
          damping: 18,
          stiffness: 240,
          mass: 0.8,
        });
      }
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      isMounted = false;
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

  // Swipe gesture detection
  const swipeGesture = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .onEnd((e) => {
      if (e.translationX < -20) {
        runOnJS(shiftLeft)();
      } else if (e.translationX > 20) {
        runOnJS(shiftRight)();
      }
    });

  // Tap gesture detection (tap left third -> move left, tap right third -> move right)
  const tapGesture = Gesture.Tap().onEnd((e) => {
    const tapX = e.x;
    if (tapX < SCREEN_WIDTH * 0.4) {
      runOnJS(shiftLeft)();
    } else if (tapX > SCREEN_WIDTH * 0.6) {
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
      setIsRewinding(true);
      rewindOverlayOpacity.value = withSequence(
        withTiming(0.8, { duration: 100 }),
        withTiming(0, { duration: 400 })
      );
      setTimeout(() => setIsRewinding(false), 450);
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

  // Reanimated style bindings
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

  return (
    <GestureDetector gesture={combinedGestures}>
      <Animated.View style={[styles.container, animatedContainerStyle]}>
        {/* Background dark arcade nebula */}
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
                <Stop offset="40%" stopColor="#00F0FF" stopOpacity="0.4" />
                <Stop offset="100%" stopColor="#00F0FF" stopOpacity="0.85" />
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
                ${SCREEN_WIDTH * 0.28},${SCREEN_HEIGHT * 0.15}
                ${SCREEN_WIDTH * 0.72},${SCREEN_HEIGHT * 0.15}
                ${SCREEN_WIDTH * 0.94},${SCREEN_HEIGHT}
                ${SCREEN_WIDTH * 0.06},${SCREEN_HEIGHT}
              `}
              fill="url(#trackGrad)"
            />

            {/* Side wall glow bands */}
            <Polygon
              points={`0,0 ${SCREEN_WIDTH * 0.28},${SCREEN_HEIGHT * 0.15} ${SCREEN_WIDTH * 0.06},${SCREEN_HEIGHT} 0,${SCREEN_HEIGHT}`}
              fill="url(#sideWallLeft)"
            />
            <Polygon
              points={`${SCREEN_WIDTH},0 ${SCREEN_WIDTH * 0.72},${SCREEN_HEIGHT * 0.15} ${SCREEN_WIDTH * 0.94},${SCREEN_HEIGHT} ${SCREEN_WIDTH},${SCREEN_HEIGHT}`}
              fill="url(#sideWallRight)"
            />

            {/* Perspective Lane Dividers (2 dividing lines separating 3 lanes) */}
            <Line
              x1={SCREEN_WIDTH * 0.42}
              y1={SCREEN_HEIGHT * 0.15}
              x2={SCREEN_WIDTH * 0.35}
              y2={SCREEN_HEIGHT}
              stroke="url(#laneLineGrad)"
              strokeWidth="2.5"
            />
            <Line
              x1={SCREEN_WIDTH * 0.58}
              y1={SCREEN_HEIGHT * 0.15}
              x2={SCREEN_WIDTH * 0.65}
              y2={SCREEN_HEIGHT}
              stroke="url(#laneLineGrad)"
              strokeWidth="2.5"
            />

            {/* Horizontal Grid speed lines */}
            {[0.25, 0.38, 0.52, 0.67, 0.83].map((factor, idx) => (
              <Line
                key={idx}
                x1={SCREEN_WIDTH * (0.28 - factor * 0.22)}
                y1={SCREEN_HEIGHT * factor}
                x2={SCREEN_WIDTH * (0.72 + factor * 0.22)}
                y2={SCREEN_HEIGHT * factor}
                stroke="#3B488C"
                strokeWidth="1"
                strokeOpacity={factor * 0.6}
              />
            ))}
          </Svg>
        </View>

        {/* Dynamic Obstacles & Collectibles on Track */}
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
          <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
            {/* Obstacles */}
            {gameState?.obstacles?.map((obs) => (
              <React.Fragment key={obs.id}>
                {/* 3D floating block obstacle with glowing neon bevel */}
                <Rect
                  x={obs.x - obs.width / 2}
                  y={obs.y - obs.height / 2}
                  width={obs.width}
                  height={obs.height}
                  rx="8"
                  fill="#5A0F8F"
                  stroke="#D946EF"
                  strokeWidth="2.5"
                />
                {/* Top highlight bar */}
                <Rect
                  x={obs.x - obs.width / 2 + 3}
                  y={obs.y - obs.height / 2 + 2}
                  width={obs.width - 6}
                  height={6}
                  rx="3"
                  fill="#FF68F0"
                />
              </React.Fragment>
            ))}

            {/* Collectibles */}
            {gameState?.collectibles?.map((item) => (
              <React.Fragment key={item.id}>
                {item.type === 'fragment' ? (
                  // +1s Glowing Fragment
                  <>
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius + 6}
                      fill="rgba(0, 255, 157, 0.25)"
                    />
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius}
                      fill="#00FF9D"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    <SvgText
                      x={item.x}
                      y={item.y + 4}
                      fill="#070814"
                      fontSize="10"
                      fontWeight="900"
                      textAnchor="middle"
                    >
                      +1s
                    </SvgText>
                  </>
                ) : item.type === 'steal_orb' ? (
                  // +5s Golden Steal Orb
                  <>
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius + 8}
                      fill="rgba(255, 184, 0, 0.35)"
                    />
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius}
                      fill="#FFB800"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <SvgText
                      x={item.x}
                      y={item.y + 4}
                      fill="#070814"
                      fontSize="11"
                      fontWeight="900"
                      textAnchor="middle"
                    >
                      +5s
                    </SvgText>
                  </>
                ) : (
                  // Gold Coin
                  <>
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.radius}
                      fill="#FFD700"
                      stroke="#FFA500"
                      strokeWidth="2"
                    />
                    <SvgText
                      x={item.x}
                      y={item.y + 4}
                      fill="#7A5200"
                      fontSize="11"
                      fontWeight="900"
                      textAnchor="middle"
                    >
                      $
                    </SvgText>
                  </>
                )}
              </React.Fragment>
            ))}
          </Svg>
        </View>

        {/* Player Energy Orb */}
        <Animated.View
          style={[
            styles.playerContainer,
            { top: SCREEN_HEIGHT * 0.68 - 24 },
            animatedPlayerStyle,
          ]}
          pointerEvents="none"
        >
          {/* Light trail beam */}
          <LinearGradient
            colors={['transparent', 'rgba(0, 240, 255, 0.35)']}
            style={styles.playerTrail}
          />
          <EnergyOrb skinId={equippedSkin} size={48} animated={true} glow={true} />
        </Animated.View>

        {/* HUD Overlay (Top & Bottom) */}
        <SafeAreaView style={styles.hudOverlay} edges={['top', 'bottom']}>
          {/* Top HUD Row */}
          <View style={styles.topHudRow}>
            {/* Pause Button */}
            <Pressable onPress={handlePause} style={styles.pauseBtn}>
              <Ionicons name="pause" size={20} color={COLORS.cyan} />
            </Pressable>

            {/* Circular Countdown Ring */}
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

          {/* Bottom Time Powers Action Bar */}
          <View style={styles.bottomPowersBar}>
            {/* Freeze Power */}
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

            {/* Rewind Power */}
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

            {/* Steal Power */}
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
        </SafeAreaView>

        {/* Freeze Frost Overlay */}
        <Animated.View
          style={[styles.fullscreenOverlay, styles.freezeOverlay, animatedFreezeOverlayStyle]}
          pointerEvents="none"
        >
          <Text style={styles.freezeBannerText}>TIME FROZEN</Text>
        </Animated.View>

        {/* Rewind Time Warp Overlay */}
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
    zIndex: 5,
  },
  playerTrail: {
    position: 'absolute',
    bottom: -40,
    width: 24,
    height: 40,
    borderRadius: 12,
  },
  hudOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    pointerEvents: 'box-none',
  },
  topHudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  pauseBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(23, 29, 64, 0.75)',
    borderWidth: 1.2,
    borderColor: 'rgba(0, 240, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreContainer: {
    alignItems: 'flex-end',
    minWidth: 80,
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
    paddingBottom: 16,
    gap: 20,
  },
  powerBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(18, 23, 52, 0.88)',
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
