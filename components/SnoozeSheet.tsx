import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable } from 'react-native';
import { BlurView } from 'expo-blur';
import { getColors, spacing, borderRadius, fontSize, fontWeight, shadows } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useTheme } from '@/lib/themeContext';

interface SnoozeOption {
  label: string;
  value: Date;
  icon: string;
  isProFeature?: boolean;
}

interface SnoozeSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (date: Date) => void;
  onUpgradeRequired?: () => void;
  options: SnoozeOption[];
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function SnoozeSheet({ visible, onClose, onSelect, onUpgradeRequired, options }: SnoozeSheetProps) {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const handleSelect = (option: SnoozeOption) => {
    if (option.isProFeature) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      onClose();
      onUpgradeRequired?.();
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSelect(option.value);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <AnimatedPressable
          style={styles.backdrop}
          onPress={onClose}
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(200)}
        >
          <BlurView intensity={20} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        </AnimatedPressable>

        <Animated.View
          style={styles.sheetContainer}
          entering={SlideInDown.springify().damping(20)}
          exiting={SlideOutDown.duration(200)}
        >
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={[styles.handle, { backgroundColor: colors.divider }]} />

            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Snooze until...</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.options}>
              {options.map((option, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.option, { backgroundColor: colors.background }, option.isProFeature && styles.optionLocked]}
                  onPress={() => handleSelect(option)}
                >
                  <View style={styles.optionContent}>
                    <View style={[
                      styles.optionIconContainer,
                      { backgroundColor: colors.card },
                      option.isProFeature && styles.optionIconContainerLocked
                    ]}>
                      <Ionicons
                        name={option.icon as any}
                        size={20}
                        color={option.isProFeature ? colors.textTertiary : colors.accent}
                      />
                    </View>
                    <Text style={[
                      styles.optionLabel,
                      { color: option.isProFeature ? colors.textSecondary : colors.textPrimary },
                      option.isProFeature && styles.optionLabelLocked
                    ]}>
                      {option.label}
                    </Text>
                  </View>
                  {option.isProFeature ? (
                    <View style={[styles.proBadge, { backgroundColor: colors.background }]}>
                      <Ionicons name="star" size={14} color={colors.proGold} />
                      <Text style={[styles.proText, { color: colors.proGold }]}>PRO</Text>
                    </View>
                  ) : (
                    <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={[styles.cancelButton, { backgroundColor: colors.background }]} onPress={onClose}>
              <Text style={[styles.cancelButtonText, { color: colors.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheetContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  sheet: {
    borderRadius: borderRadius.xl,
    ...shadows.overlay,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: borderRadius.full,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.semibold,
  },
  closeButton: {
    padding: spacing.xs,
  },
  options: {
    paddingHorizontal: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xs,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  optionLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  cancelButton: {
    margin: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  optionLocked: {
    opacity: 0.6,
  },
  optionIconContainerLocked: {
  },
  optionLabelLocked: {
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    gap: 4,
  },
  proText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
});
