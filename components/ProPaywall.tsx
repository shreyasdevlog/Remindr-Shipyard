import { View, Text, StyleSheet, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { BlurView } from 'expo-blur';
import { getColors, spacing, borderRadius, fontSize, fontWeight, shadows } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSubscription } from '@/lib/subscription';
import { useState } from 'react';
import { useTheme } from '@/lib/themeContext';

interface ProPaywallProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ProPaywall({ visible, onClose, onSuccess }: ProPaywallProps) {
  const { offerings, purchasePackage, restorePurchases } = useSubscription();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const handlePurchase = async () => {
    if (offerings.length === 0) return;

    setPurchasing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const success = await purchasePackage(offerings[0]);

    setPurchasing(false);

    if (success) {
      onSuccess?.();
      onClose();
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const success = await restorePurchases();

    setRestoring(false);

    if (success) {
      onSuccess?.();
      onClose();
    }
  };

  const handleContinueFree = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <Animated.View
        style={styles.overlay}
        entering={FadeIn.duration(300)}
        exiting={FadeOut.duration(200)}
      >
        <BlurView intensity={40} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />

        <Animated.View
          style={[styles.container, { backgroundColor: colors.card }]}
          entering={SlideInDown.springify().damping(20).stiffness(90)}
          exiting={SlideOutDown.duration(200)}
        >
          {/* Close Button */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleContinueFree}
            disabled={purchasing || restoring}
          >
            <View style={[styles.closeButtonCircle, { backgroundColor: colors.background }]}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.iconContainer, { backgroundColor: colors.background }]}>
              <Ionicons name="star" size={48} color={colors.proGold} />
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Unlock Pro</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Your life, synced across all devices</Text>
          </View>

          {/* Benefits */}
          <View style={styles.benefits}>
            <BenefitItem
              icon="time"
              title="Custom snooze presets"
              description="Access Tonight & Tomorrow morning options"
            />
            <BenefitItem
              icon="repeat"
              title="Advanced recurrence rules"
              description="Set Weekdays and Weekly repeating reminders"
            />
            <BenefitItem
              icon="phone-portrait"
              title="Unlimited devices"
              description="Seamlessly sync across all your devices"
            />
          </View>

          {/* Pricing */}
          <View style={[styles.pricingCard, { backgroundColor: colors.background, borderColor: colors.accent }]}>
            <View style={styles.pricingHeader}>
              <Text style={[styles.pricingTitle, { color: colors.textPrimary }]}>Monthly Subscription</Text>
              <View style={styles.priceContainer}>
                <Text style={[styles.price, { color: colors.accent }]}>$4.99</Text>
                <Text style={[styles.priceUnit, { color: colors.textSecondary }]}>/mo</Text>
              </View>
            </View>
            <Text style={[styles.pricingDetails, { color: colors.textSecondary }]}>
              Cancel anytime • Instant access • Secure payment
            </Text>
          </View>

          {/* Primary CTA */}
          <TouchableOpacity
            style={[styles.upgradeButton, { backgroundColor: colors.accent }, (purchasing || restoring) && styles.upgradeButtonDisabled]}
            onPress={handlePurchase}
            disabled={purchasing || restoring || offerings.length === 0}
          >
            {purchasing ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons name="star" size={20} color="#FFFFFF" />
                <Text style={styles.upgradeButtonText}>Upgrade to Pro $4.99/mo</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Secondary Actions */}
          <View style={styles.secondaryActions}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleContinueFree}
              disabled={purchasing || restoring}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.textSecondary }]}>Continue free</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleRestore}
              disabled={purchasing || restoring}
            >
              {restoring ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <Text style={[styles.secondaryButtonText, { color: colors.textSecondary }]}>Restore purchases</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Legal */}
          <Text style={[styles.legal, { color: colors.textTertiary }]}>
            Subscription automatically renews unless cancelled. Terms of Service and Privacy Policy apply.
          </Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function BenefitItem({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <View style={styles.benefitItem}>
      <View style={styles.benefitIconContainer}>
        <View style={[styles.checkmarkCircle, { backgroundColor: colors.accent }]}>
          <Ionicons name="checkmark" size={16} color="#FFFFFF" />
        </View>
      </View>
      <View style={styles.benefitContent}>
        <View style={styles.benefitHeader}>
          <Ionicons name={icon as any} size={18} color={colors.accent} />
          <Text style={[styles.benefitTitle, { color: colors.textPrimary }]}>{title}</Text>
        </View>
        <Text style={[styles.benefitDescription, { color: colors.textSecondary }]}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: 500,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    ...shadows.overlay,
  },
  closeButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    zIndex: 10,
  },
  closeButtonCircle: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.card,
  },
  title: {
    fontSize: fontSize.display,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSize.md,
    textAlign: 'center',
  },
  benefits: {
    marginBottom: spacing.xl,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  benefitIconContainer: {
    marginRight: spacing.md,
  },
  checkmarkCircle: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitContent: {
    flex: 1,
  },
  benefitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.xs,
  },
  benefitTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  benefitDescription: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  pricingCard: {
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 2,
  },
  pricingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  pricingTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
  },
  priceUnit: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    marginLeft: spacing.xs,
  },
  pricingDetails: {
    fontSize: fontSize.xs,
  },
  upgradeButton: {
    borderRadius: borderRadius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  upgradeButtonDisabled: {
    opacity: 0.6,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  secondaryButton: {
    flex: 1,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  secondaryButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  legal: {
    fontSize: fontSize.xs,
    textAlign: 'center',
    lineHeight: 16,
  },
});
