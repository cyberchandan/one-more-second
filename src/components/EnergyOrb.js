import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop, Path, G } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { SKINS } from '../constants/skins';

export default function EnergyOrb({
  skinId = 'cyber-core',
  size = 60,
  animated = true,
  glow = true,
}) {
  const skin = SKINS.find((s) => s.id === skinId) || SKINS[0];

  const pulse = useSharedValue(1);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (animated) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.96, { duration: 900, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      rotation.value = withRepeat(
        withTiming(360, { duration: 8000, easing: Easing.linear }),
        -1,
        false
      );
    }
  }, [animated]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: animated ? pulse.value : 1 },
        { rotate: `${animated ? rotation.value : 0}deg` },
      ],
    };
  });

  const radius = size / 2;
  const innerRadius = radius * 0.75;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Outer Halo */}
      {glow && (
        <View
          style={[
            styles.glowRing,
            {
              width: size * 1.3,
              height: size * 1.3,
              borderRadius: (size * 1.3) / 2,
              backgroundColor: skin.glowColor,
              top: -(size * 0.15),
              left: -(size * 0.15),
            },
          ]}
        />
      )}

      {/* Animated Orb Core */}
      <Animated.View style={[{ width: size, height: size }, animatedStyle]}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Defs>
            <RadialGradient id={`orbGrad-${skin.id}`} cx="38%" cy="32%" r="65%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <Stop offset="25%" stopColor={skin.primaryColor} stopOpacity="0.9" />
              <Stop offset="70%" stopColor={skin.secondaryColor} stopOpacity="0.85" />
              <Stop offset="100%" stopColor="#050814" stopOpacity="0.9" />
            </RadialGradient>
            <RadialGradient id={`glowGrad-${skin.id}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={skin.primaryColor} stopOpacity="0.8" />
              <Stop offset="60%" stopColor={skin.primaryColor} stopOpacity="0.2" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          {/* Outer glow circle */}
          <Circle cx={radius} cy={radius} r={radius} fill={`url(#glowGrad-${skin.id})`} />

          {/* Solid Core */}
          <Circle
            cx={radius}
            cy={radius}
            r={innerRadius}
            fill={`url(#orbGrad-${skin.id})`}
            stroke={skin.primaryColor}
            strokeWidth="1.5"
          />

          {/* Pattern lines inside orb */}
          <G stroke={skin.primaryColor} strokeWidth="1" strokeOpacity="0.6">
            <Path
              d={`M ${radius * 0.4} ${radius} Q ${radius} ${radius * 0.5} ${radius * 1.6} ${radius}`}
              fill="none"
            />
            <Path
              d={`M ${radius * 0.4} ${radius} Q ${radius} ${radius * 1.5} ${radius * 1.6} ${radius}`}
              fill="none"
            />
            <Path
              d={`M ${radius} ${radius * 0.4} Q ${radius * 0.5} ${radius} ${radius} ${radius * 1.6}`}
              fill="none"
            />
            <Path
              d={`M ${radius} ${radius * 0.4} Q ${radius * 1.5} ${radius} ${radius} ${radius * 1.6}`}
              fill="none"
            />
          </G>

          {/* High-light sheen */}
          <Circle
            cx={radius * 0.72}
            cy={radius * 0.68}
            r={innerRadius * 0.28}
            fill="#FFFFFF"
            fillOpacity="0.5"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowRing: {
    position: 'absolute',
    opacity: 0.35,
    filter: 'blur(8px)',
  },
});
