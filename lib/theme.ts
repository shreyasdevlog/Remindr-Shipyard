// REMINDR Design System - Premium Apple-Style Edition

// Light Mode Colors - Premium Things 3 Inspired
const lightColors = {
  background: '#fafafa',
  card: '#FFFFFF',
  accent: '#5856D6',
  textPrimary: '#1f1f1f',
  textSecondary: '#666666',
  textTertiary: '#999999',
  overdue: '#FF3B30',
  pending: '#5856D6',
  completed: '#34C759',
  border: '#E5E5EA',
  divider: '#F2F2F7',
  overlay: 'rgba(0, 0, 0, 0.5)',
  glass: 'rgba(255, 255, 255, 0.15)',
  glassBorder: 'rgba(255, 255, 255, 0.3)',
  dockGlass: 'rgba(255, 255, 255, 0.15)',
  accentGlow: 'rgba(88, 86, 214, 0.3)',
  cardGradient: ['#5856D6', '#7C7AE8'],
  proGold: '#FFD700',
  headerGradientStart: 'rgba(250, 250, 250, 0.0)',
  headerGradientEnd: 'rgba(250, 250, 250, 0.05)',
};

// Dark Mode Colors - Premium Things 3 Dark Inspired
const darkColors = {
  background: '#0f0f0f',
  card: '#1f1f1f',
  accent: '#7C7AE8',
  textPrimary: '#f5f5f5',
  textSecondary: '#aaaaaa',
  textTertiary: '#666666',
  overdue: '#FF453A',
  pending: '#7C7AE8',
  completed: '#32D74B',
  border: 'rgba(255, 255, 255, 0.08)',
  divider: 'rgba(255, 255, 255, 0.05)',
  overlay: 'rgba(0, 0, 0, 0.7)',
  glass: 'rgba(0, 0, 0, 0.2)',
  glassBorder: 'rgba(255, 255, 255, 0.1)',
  dockGlass: 'rgba(0, 0, 0, 0.2)',
  accentGlow: 'rgba(124, 122, 232, 0.4)',
  cardGradient: ['#7C7AE8', '#9F9DF0'],
  proGold: '#FFD700',
  headerGradientStart: 'rgba(15, 15, 15, 0.0)',
  headerGradientEnd: 'rgba(15, 15, 15, 0.05)',
};

// Export function to get colors based on theme
export const getColors = (isDark: boolean) => isDark ? darkColors : lightColors;

// Export default colors (light mode) for backwards compatibility
export const colors = lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 12,
  md: 12,
  lg: 12,
  xl: 12,
  xxl: 16,
  full: 9999,
};

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  display: 34,
};

export const fontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  dock: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  overlay: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
};
