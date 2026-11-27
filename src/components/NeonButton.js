import React from 'react';
import { StyleSheet, Text, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/theme';
import { triggerHaptic } from '../services/hapticsService';
import { audio } from '../services/audioService';

export default function NeonButton({
  title,
  icon,
  onPress,
  variant = 'primary', // 'primary' | 'secondary' | 'glass' | 'danger'
  size = 'large', // 'large' | 'medium' | 'small'
  style,
  textStyle,
  disabled = false,
  glowColor,
}) {
  const handlePress = () => {
    if (disabled) return;
    triggerHaptic('medium');
    audio.playSfx('click');
    if (onPress) onPress();
  };

  const getGradientColors = () => {
    if (disabled) return ['#2A2E44', '#1E2133'];
    if (variant === 'primary') return COLORS.playBtnGradient;
    if (variant === 'cyan') return COLORS.cyanBtnGradient;
    if (variant === 'gold') return COLORS.goldBtnGradient;
    if (variant === 'danger') return ['#E11D48', '#FF3366'];
    return null;
  };

  const gradientColors = getGradientColors();

  const isSmall = size === 'small';
  const isMedium = size === 'medium';

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.buttonWrapper,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {gradientColors ? (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.gradientContainer,
            isSmall && styles.containerSmall,
            isMedium && styles.containerMedium,
            {
              shadowColor: glowColor || (variant === 'cyan' ? COLORS.cyan : COLORS.magenta),
              shadowOpacity: disabled ? 0 : 0.8,
              shadowRadius: 12,
              elevation: disabled ? 0 : 8,
            },
          ]}
        >
          <View style={styles.contentRow}>
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            {title ? (
              <Text
                style={[
                  styles.buttonText,
                  isSmall && styles.textSmall,
                  isMedium && styles.textMedium,
                  textStyle,
                ]}
              >
                {title}
              </Text>
            ) : null}
          </View>
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.glassContainer,
            isSmall && styles.containerSmall,
            isMedium && styles.containerMedium,
          ]}
        >
          <View style={styles.contentRow}>
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            {title ? (
              <Text
                style={[
                  styles.glassText,
                  isSmall && styles.textSmall,
                  isMedium && styles.textMedium,
                  textStyle,
                ]}
              >
                {title}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttonWrapper: {
    borderRadius: 30,
    overflow: 'hidden',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.5,
  },
  gradientContainer: {
    paddingVertical: 16,
    paddingHorizontal: 28,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassContainer: {
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 30,
    backgroundColor: 'rgba(23, 29, 64, 0.75)',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 240, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  containerMedium: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 22,
  },
  containerSmall: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  glassText: {
    color: COLORS.cyan,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  textMedium: {
    fontSize: 15,
  },
  textSmall: {
    fontSize: 13,
  },
});
