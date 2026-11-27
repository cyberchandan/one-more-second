import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop, Path } from 'react-native-svg';
import { COLORS } from '../src/constants/theme';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);

  const ringScale = useSharedValue(0.9);
  const ringGlow = useSharedValue(0.5);
  const barProgress = useSharedValue(0);

  useEffect(() => {
    // Pulse animation for the celestial time portal
    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.95, { duration: 1400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    ringGlow.value = withRepeat(
      withSequence(
        withTiming(0.9, { duration: 1200 }),
        withTiming(0.4, { duration: 1200 })
      ),
      -1,
      true
    );

    // Simulated authentic loading progress
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            router.replace('/home');
          }, 350);
          return 100;
        }
        const step = Math.floor(Math.random() * 8) + 4;
        const next = Math.min(100, prev + step);
        barProgress.value = withTiming(next / 100, { duration: 120 });
        return next;
      });
    }, 110);

    return () => clearInterval(interval);
  }, []);

  const animatedRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringGlow.value,
  }));

  const animatedBarStyle = useAnimatedStyle(() => ({
    width: `${barProgress.value * 100}%`,
  }));

  return (
    <View style={styles.container}>
      {/* Background synthwave deep gradient */}
      <LinearGradient
        colors={['#050716', '#090D28', '#040510']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Center Celestial Time Portal & Logo */}
      <View style={styles.centerSection}>
        <View style={styles.portalWrapper}>
          {/* Outer glowing halo ring */}
          <Animated.View style={[styles.haloRing, animatedRingStyle]}>
            <LinearGradient
              colors={['#00F0FF', '#D946EF', 'transparent']}
              style={styles.gradientRing}
            />
          </Animated.View>

          {/* SVG Eclipse & Celestial Aura */}
          <Svg width={260} height={260} viewBox="0 0 260 260">
            <Defs>
              <RadialGradient id="portalGrad" cx="50%" cy="40%" r="55%">
                <Stop offset="0%" stopColor="#00F0FF" stopOpacity="0.8" />
                <Stop offset="30%" stopColor="#7928CA" stopOpacity="0.4" />
                <Stop offset="70%" stopColor="#070814" stopOpacity="0.95" />
                <Stop offset="100%" stopColor="#070814" stopOpacity="1" />
              </RadialGradient>
              <RadialGradient id="sunCrest" cx="50%" cy="10%" r="35%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <Stop offset="60%" stopColor="#00F0FF" stopOpacity="0.7" />
                <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
              </RadialGradient>
            </Defs>

            <Circle cx="130" cy="130" r="115" fill="url(#portalGrad)" />
            {/* Top crest burst */}
            <Circle cx="130" cy="18" r="45" fill="url(#sunCrest)" />
            {/* Glowing neon ring boundary */}
            <Circle
              cx="130"
              cy="130"
              r="110"
              stroke="#00F0FF"
              strokeWidth="2.5"
              strokeDasharray="8 6"
              fill="none"
              opacity="0.8"
            />
          </Svg>

          {/* Center Title Logo */}
          <View style={styles.logoTextContainer}>
            <Text style={styles.subLogoText}>ONE MORE</Text>
            <Text style={styles.mainLogoText}>SECOND</Text>
          </View>
        </View>

        {/* Silhouette Mountains & Peak with solitary traveler */}
        <View style={styles.mountainGraphic}>
          <Svg width={width} height={140} viewBox={`0 0 ${width} 140`}>
            {/* Distant mountain layers */}
            <Path
              d={`M0 140 L${width * 0.25} 60 L${width * 0.5} 95 L${width * 0.75} 55 L${width} 140 Z`}
              fill="#0F1538"
              opacity="0.6"
            />
            {/* Mid mountain with neon peak edge */}
            <Path
              d={`M0 140 L${width * 0.35} 70 L${width * 0.5} 30 L${width * 0.7} 75 L${width} 140 Z`}
              fill="#090E26"
            />
            {/* Center Peak Rim Highlight */}
            <Path
              d={`M${width * 0.35} 70 L${width * 0.5} 30 L${width * 0.7} 75`}
              stroke="#00F0FF"
              strokeWidth="2"
              fill="none"
              opacity="0.75"
            />
            {/* Solitary silhouette figure standing on peak */}
            <Circle cx={width * 0.5} cy={23} r="3" fill="#FFFFFF" />
            <Path
              d={`M${width * 0.5} 25 L${width * 0.5} 32 M${width * 0.49} 32 L${width * 0.48} 38 M${width * 0.51} 32 L${width * 0.52} 38`}
              stroke="#FFFFFF"
              strokeWidth="1.6"
            />
          </Svg>
        </View>
      </View>

      {/* Bottom Loading Progress Section */}
      <View style={styles.bottomSection}>
        <Text style={styles.loadingText}>Loading... {progress}%</Text>

        <View style={styles.progressBarTrack}>
          <Animated.View style={[styles.progressBarFill, animatedBarStyle]}>
            <LinearGradient
              colors={['#00F0FF', '#D946EF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFillObject}
            />
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgDark,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 40,
  },
  centerSection: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
  },
  portalWrapper: {
    width: 270,
    height: 270,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  haloRing: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    overflow: 'hidden',
  },
  gradientRing: {
    width: '100%',
    height: '100%',
    opacity: 0.35,
  },
  logoTextContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subLogoText: {
    color: '#00F0FF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 4,
    marginBottom: 4,
    textShadowColor: '#00F0FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  mainLogoText: {
    color: '#D946EF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 3,
    fontStyle: 'italic',
    textShadowColor: '#D946EF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  mountainGraphic: {
    position: 'absolute',
    bottom: -10,
    width: '100%',
  },
  bottomSection: {
    width: '80%',
    alignItems: 'center',
    marginBottom: 30,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 10,
  },
  progressBarTrack: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(23, 29, 64, 0.7)',
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.25)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
});
