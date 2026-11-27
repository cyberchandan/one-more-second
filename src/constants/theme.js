export const COLORS = {
  bgDark: '#070814',
  bgDarkSecondary: '#0c0f24',
  cardBg: 'rgba(18, 22, 49, 0.82)',
  cardBgActive: 'rgba(32, 40, 88, 0.9)',
  cardBorder: 'rgba(56, 68, 128, 0.45)',
  cardBorderNeon: 'rgba(0, 240, 255, 0.5)',
  
  // Neon accents
  cyan: '#00F0FF',
  cyanGlow: 'rgba(0, 240, 255, 0.4)',
  purple: '#A855F7',
  magenta: '#D946EF',
  magentaGlow: 'rgba(217, 70, 239, 0.45)',
  blue: '#0070F3',
  green: '#00FF9D',
  greenGlow: 'rgba(0, 255, 157, 0.4)',
  amber: '#FFB800',
  amberGlow: 'rgba(255, 184, 0, 0.4)',
  red: '#FF3366',

  // UI colors
  textPrimary: '#FFFFFF',
  textSecondary: '#8E9BB5',
  textMuted: '#525E7A',
  
  // Buttons
  playBtnGradient: ['#7928CA', '#D946EF'],
  cyanBtnGradient: ['#0070F3', '#00F0FF'],
  goldBtnGradient: ['#FF8800', '#FFB800'],
  darkGlass: 'rgba(15, 20, 45, 0.75)',
};

export const SHADOWS = {
  neonCyan: {
    shadowColor: COLORS.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 8,
  },
  neonMagenta: {
    shadowColor: COLORS.magenta,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 14,
    elevation: 10,
  },
  neonGreen: {
    shadowColor: COLORS.green,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 6,
  },
  neonAmber: {
    shadowColor: COLORS.amber,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 6,
  },
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 5,
  },
};
