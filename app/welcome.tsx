import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { getColors, spacing, borderRadius, fontSize, fontWeight, shadows } from '@/lib/theme';
import { enableGuestMode } from '@/lib/guestMode';
import { useState } from 'react';
import { useTheme } from '@/lib/themeContext';
import Svg, { Path, Circle } from 'react-native-svg';

export default function WelcomeScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const [loading, setLoading] = useState(false);

  const handleContinueAsGuest = async () => {
    try {
      setLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await enableGuestMode();
      router.replace('/(tabs)');
    } catch (error) {
      console.error('Error enabling guest mode:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/(auth)/login');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      {/* Hero Section */}
      <View style={styles.hero}>
        {/* Premium Illustration */}
        <View style={styles.illustrationContainer}>
          <Svg width="200" height="200" viewBox="0 0 200 200">
            {/* Outer circle with gradient effect */}
            <Circle
              cx="100"
              cy="100"
              r="80"
              stroke={colors.accent}
              strokeWidth="2"
              fill="none"
              opacity="0.1"
            />
            <Circle
              cx="100"
              cy="100"
              r="60"
              stroke={colors.accent}
              strokeWidth="2"
              fill="none"
              opacity="0.2"
            />
            {/* Bell icon */}
            <Path
              d="M 100 50 L 100 45 M 85 85 C 85 75 92 68 100 68 C 108 68 115 75 115 85 L 115 105 C 115 110 118 112 120 115 L 80 115 C 82 112 85 110 85 105 L 85 85 Z"
              fill={colors.accent}
              opacity="0.8"
            />
            {/* Bell clapper */}
            <Circle cx="100" cy="120" r="4" fill={colors.accent} />
            {/* Notification dots */}
            <Circle cx="120" cy="60" r="8" fill={colors.proGold} opacity="0.9" />
            <Circle cx="75" cy="70" r="6" fill={colors.accent} opacity="0.6" />
            <Circle cx="125" cy="90" r="5" fill={colors.accent} opacity="0.4" />
          </Svg>
        </View>

        {/* Brand */}
        <Text style={[styles.logo, { color: colors.textPrimary }]}>REMINDR</Text>
        <Text style={[styles.tagline, { color: colors.textSecondary }]}>
          Your life, synced.
        </Text>

        {/* Value Props */}
        <View style={styles.features}>
          <FeatureItem
            icon="notifications-outline"
            text="Never miss what matters"
            colors={colors}
          />
          <FeatureItem
            icon="sync-outline"
            text="Sync across all devices"
            colors={colors}
          />
          <FeatureItem
            icon="star-outline"
            text="Unlock Pro features"
            colors={colors}
          />
        </View>
      </View>

      {/* CTA Section */}
      <View style={styles.ctaSection}>
        {/* Primary CTA */}
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: colors.accent }]}
          onPress={handleSignIn}
          disabled={loading}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>Sign In</Text>
        </TouchableOpacity>

        {/* Secondary CTA */}
        <TouchableOpacity
          style={[styles.secondaryButton, { borderColor: colors.border, backgroundColor: colors.card }]}
          onPress={handleContinueAsGuest}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <>
              <Ionicons name="person-outline" size={20} color={colors.accent} />
              <Text style={[styles.secondaryButtonText, { color: colors.accent }]}>
                Continue as Guest
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Attribution */}
        <View style={styles.attribution}>
          <View style={[styles.attributionDot, { backgroundColor: colors.accent }]} />
          <Text style={[styles.attributionText, { color: colors.textTertiary }]}>
            Built for Shipyard
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

function FeatureItem({
  icon,
  text,
  colors,
}: {
  icon: string;
  text: string;
  colors: ReturnType<typeof getColors>;
}) {
  return (
    <View style={styles.featureItem}>
      <View style={[styles.featureIcon, { backgroundColor: colors.background }]}>
        <Ionicons name={icon as any} size={18} color={colors.accent} />
      </View>
      <Text style={[styles.featureText, { color: colors.textSecondary }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  illustrationContainer: {
    marginBottom: spacing.xl,
  },
  logo: {
    fontSize: fontSize.display + 8,
    fontWeight: fontWeight.bold,
    letterSpacing: -1,
    marginBottom: spacing.xs,
  },
  tagline: {
    fontSize: fontSize.lg,
    marginBottom: spacing.xxl,
  },
  features: {
    width: '100%',
    maxWidth: 300,
    gap: spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  featureText: {
    fontSize: fontSize.md,
    flex: 1,
  },
  ctaSection: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md + spacing.xs,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md + spacing.xs,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    ...shadows.card,
  },
  secondaryButtonText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  attribution: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  attributionDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  attributionText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
});
