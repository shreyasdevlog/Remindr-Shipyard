// REMINDR Design System - Premium Edition

// Light Mode Colors
const lightColors = {
  background: '#F8F9FA',
  card: '#FFFFFF',
  accent: '#5856D6',
  textPrimary: '#000000',
  textSecondary: '#8E8E93',
  textTertiary: '#C7C7CC',
  overdue: '#FF3B30',
  pending: '#5856D6',
  completed: '#34C759',
  border: '#E5E5EA',
  divider: '#F2F2F7',
  overlay: 'rgba(0, 0, 0, 0.5)',
  glass: 'rgba(255, 255, 255, 0.2)',
  glassBorder: 'rgba(255, 255, 255, 0.3)',
  dockGlass: 'rgba(255, 255, 255, 0.2)',
  accentGlow: 'rgba(88, 86, 214, 0.3)',
  cardGradient: ['#5856D6', '#7C7AE8'],
  proGold: '#FFD700',
};

// Dark Mode Colors
const darkColors = {
  background: '#1a1a1a',
  card: '#2a2a2a',
  accent: '#7C7AE8',
  textPrimary: '#f5f5f5',
  textSecondary: '#a0a0a0',
  textTertiary: '#6a6a6a',
  overdue: '#FF453A',
  pending: '#7C7AE8',
  completed: '#32D74B',
  border: '#3a3a3a',
  divider: '#2f2f2f',
  overlay: 'rgba(0, 0, 0, 0.7)',
  glass: 'rgba(42, 42, 42, 0.8)',
  glassBorder: 'rgba(255, 255, 255, 0.1)',
  dockGlass: 'rgba(42, 42, 42, 0.8)',
  accentGlow: 'rgba(124, 122, 232, 0.4)',
  cardGradient: ['#7C7AE8', '#9F9DF0'],
  proGold: '#FFD700',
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
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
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
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  dock: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  overlay: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
};
