import { View, Text, StyleSheet, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, spacing, borderRadius, fontSize, fontWeight, shadows } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSubscription } from '@/lib/subscription';
import { useState } from 'react';

interface ProPaywallProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ProPaywall({ visible, onClose, onSuccess }: ProPaywallProps) {
  const { offerings, purchasePackage, restorePurchases } = useSubscription();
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
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />

        <Animated.View
          style={styles.container}
          entering={SlideInDown.springify().damping(20).stiffness(90)}
          exiting={SlideOutDown.duration(200)}
        >
          {/* Close Button */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleContinueFree}
            disabled={purchasing || restoring}
          >
            <View style={styles.closeButtonCircle}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Ionicons name="star" size={48} color="#FFD700" />
            </View>
            <Text style={styles.title}>Unlock Pro</Text>
            <Text style={styles.subtitle}>Your life, synced across all devices</Text>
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
          <View style={styles.pricingCard}>
            <View style={styles.pricingHeader}>
              <Text style={styles.pricingTitle}>Monthly Subscription</Text>
              <View style={styles.priceContainer}>
                <Text style={styles.price}>$4.99</Text>
                <Text style={styles.priceUnit}>/mo</Text>
              </View>
            </View>
            <Text style={styles.pricingDetails}>
              Cancel anytime • Instant access • Secure payment
            </Text>
          </View>

          {/* Primary CTA */}
          <TouchableOpacity
            style={[styles.upgradeButton, (purchasing || restoring) && styles.upgradeButtonDisabled]}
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
              <Text style={styles.secondaryButtonText}>Continue free</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleRestore}
              disabled={purchasing || restoring}
            >
              {restoring ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <Text style={styles.secondaryButtonText}>Restore purchases</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Legal */}
          <Text style={styles.legal}>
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
  return (
    <View style={styles.benefitItem}>
      <View style={styles.benefitIconContainer}>
        <View style={styles.checkmarkCircle}>
          <Ionicons name="checkmark" size={16} color="#FFFFFF" />
        </View>
      </View>
      <View style={styles.benefitContent}>
        <View style={styles.benefitHeader}>
          <Ionicons name={icon as any} size={18} color={colors.accent} />
          <Text style={styles.benefitTitle}>{title}</Text>
        </View>
        <Text style={styles.benefitDescription}>{description}</Text>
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
    backgroundColor: colors.card,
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
    backgroundColor: colors.background,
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
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.card,
  },
  title: {
    fontSize: fontSize.display,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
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
    backgroundColor: colors.completed,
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
    color: colors.textPrimary,
  },
  benefitDescription: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  pricingCard: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 2,
    borderColor: colors.accent,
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
    color: colors.textPrimary,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.accent,
  },
  priceUnit: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
  },
  pricingDetails: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  upgradeButton: {
    backgroundColor: colors.accent,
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
    color: colors.accent,
  },
  legal: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 16,
  },
});
