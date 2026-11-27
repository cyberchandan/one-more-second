import React from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import { COLORS } from '../constants/theme';

export default function GlassCard({
  children,
  style,
  glowColor,
  borderColor,
  active = false,
  onPress,
}) {
  const CardContainer = onPress ? Pressable : View;

  return (
    <CardContainer
      onPress={onPress}
      style={[
        styles.card,
        {
          borderColor: borderColor || (active ? COLORS.cyan : COLORS.cardBorder),
          shadowColor: glowColor || (active ? COLORS.cyan : '#000000'),
          shadowOpacity: active ? 0.6 : 0.3,
          shadowRadius: active ? 10 : 6,
          elevation: active ? 6 : 3,
        },
        active && styles.activeCard,
        style,
      ]}
    >
      {children}
    </CardContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(16, 21, 48, 0.85)',
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 16,
    overflow: 'hidden',
  },
  activeCard: {
    backgroundColor: 'rgba(25, 33, 72, 0.9)',
    borderColor: COLORS.cyan,
  },
});
