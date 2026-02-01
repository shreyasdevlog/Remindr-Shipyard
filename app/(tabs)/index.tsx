import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { supabase, Reminder } from '@/lib/supabase';
import { getColors, spacing, borderRadius, fontSize, fontWeight, shadows } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { SnoozeSheet } from '@/components/SnoozeSheet';
import { snoozeReminder, getSnoozeOptions } from '@/lib/notifications';
import {
  isGuestMode,
  getGuestReminders,
  updateGuestReminder,
} from '@/lib/guestMode';
import { useSubscription } from '@/lib/subscription';
import { ProPaywall } from '@/components/ProPaywall';
import { syncFromCloud, getLastSyncTime, formatSyncTime } from '@/lib/sync';
import { useTheme } from '@/lib/themeContext';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';

interface ReminderGroup {
  title: string;
  reminders: Reminder[];
  highlight?: boolean;
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const router = useRouter();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [snoozeSheetVisible, setSnoozeSheetVisible] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  const loadReminders = useCallback(async () => {
    const guestMode = await isGuestMode();
    setIsGuest(guestMode);

    try {
      if (guestMode) {
        // Load guest reminders from AsyncStorage
        const guestReminders = await getGuestReminders();
        const activeReminders = guestReminders.filter(
          (r) => r.status === 'pending' || r.status === 'snoozed'
        );
        setReminders(activeReminders as any);
      } else if (user) {
        // Sync from cloud for authenticated users
        try {
          await syncFromCloud(user.id);
        } catch (syncError) {
          console.error('Sync error:', syncError);
          // Continue to load reminders even if sync fails
        }

        // Load authenticated reminders from Supabase
        const { data, error } = await supabase
          .from('reminders')
          .select('*')
          .eq('user_id', user.id)
          .in('status', ['pending', 'snoozed'])
          .order('scheduled_at', { ascending: true });

        if (error) throw error;

        setReminders(data || []);

        // Update last sync time
        const syncTime = await getLastSyncTime();
        setLastSyncTime(syncTime);
      }
    } catch (error) {
      console.error('Error loading reminders:', error);
      Alert.alert('Error', 'Failed to load reminders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  // Reload reminders when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadReminders();
    }, [loadReminders])
  );

  useEffect(() => {
    // Update last_sync_at for authenticated users
    if (user && !isGuest) {
      supabase
        .from('users')
        .update({ last_sync_at: new Date().toISOString() })
        .eq('id', user.id)
        .then();
    }

    // Set up real-time subscription only for authenticated users
    if (user && !isGuest) {
      const channel = supabase
        .channel('reminders-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'reminders',
            filter: `user_id=eq.${user?.id}`,
          },
          () => {
            loadReminders();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user, isGuest, loadReminders]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadReminders();
  }, [loadReminders]);

  const markAsDone = async (reminder: Reminder) => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      if (isGuest) {
        // For guest mode, cancel notification
        const { cancelNotification } = await import('@/lib/notifications');

        if (reminder.notification_id) {
          await cancelNotification(reminder.notification_id);
        }

        // Update guest reminder
        await updateGuestReminder(reminder.id, {
          status: 'completed',
          completed_at: new Date().toISOString(),
        });
      } else {
        // Update Supabase reminder
        const { error } = await supabase
          .from('reminders')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
          })
          .eq('id', reminder.id);

        if (error) throw error;
      }

      setReminders((prev) => prev.filter((r) => r.id !== reminder.id));
    } catch (error) {
      console.error('Error marking as done:', error);
      Alert.alert('Error', 'Failed to mark reminder as done');
    }
  };

  const handleSnooze = (reminder: Reminder) => {
    setSelectedReminder(reminder);
    setSnoozeSheetVisible(true);
  };

  const handleSnoozeSelect = async (snoozeUntil: Date) => {
    if (!selectedReminder) return;

    try {
      if (isGuest) {
        // For guest mode, cancel old notification and schedule new one
        const { scheduleReminderNotification, cancelNotification } = await import('@/lib/notifications');

        if (selectedReminder.notification_id) {
          await cancelNotification(selectedReminder.notification_id);
        }

        const newNotificationId = await scheduleReminderNotification({
          reminder: {
            ...selectedReminder,
            scheduled_at: snoozeUntil.toISOString(),
          },
        });

        await updateGuestReminder(selectedReminder.id, {
          status: 'snoozed',
          scheduled_at: snoozeUntil.toISOString(),
          notification_id: newNotificationId,
        });
      } else {
        // Use Supabase snooze
        await snoozeReminder(selectedReminder.id, snoozeUntil);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setReminders((prev) => prev.filter((r) => r.id !== selectedReminder.id));
    } catch (error) {
      console.error('Error snoozing reminder:', error);
      Alert.alert('Error', 'Failed to snooze reminder');
    } finally {
      setSelectedReminder(null);
    }
  };

  const groupReminders = (): ReminderGroup[] => {
    const now = new Date();
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    const nowAndOverdue: Reminder[] = [];
    const laterToday: Reminder[] = [];
    const upcoming: Reminder[] = [];

    reminders.forEach((reminder) => {
      const scheduledDate = new Date(reminder.scheduled_at);

      if (scheduledDate <= now) {
        nowAndOverdue.push(reminder);
      } else if (scheduledDate <= todayEnd) {
        laterToday.push(reminder);
      } else {
        upcoming.push(reminder);
      }
    });

    return [
      { title: 'Now & Overdue', reminders: nowAndOverdue, highlight: true },
      { title: 'Later Today', reminders: laterToday },
      { title: 'Upcoming', reminders: upcoming },
    ].filter((group) => group.reminders.length > 0);
  };

  const groups = groupReminders();

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Premium Apple-Style Header */}
      <LinearGradient
        colors={[colors.headerGradientStart, colors.headerGradientEnd] as unknown as readonly [string, string, ...string[]]}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.logo, { color: colors.accent }]}>REMINDR</Text>
            <View style={styles.taglineRow}>
              <Text style={[styles.tagline, { color: colors.textSecondary }]}>Your life, synced.</Text>
              {!isGuest && lastSyncTime && (
                <Text style={[styles.syncStatus, { color: colors.textTertiary }]}>
                  {' • '}{formatSyncTime(lastSyncTime)}
                </Text>
              )}
            </View>
          </View>
          <View style={styles.headerRight}>
            {isGuest ? (
              <TouchableOpacity
                style={[styles.signInButton, { borderColor: colors.accent }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/(auth)/login');
                }}
              >
                <Text style={[styles.signInText, { color: colors.accent }]}>Sign In</Text>
              </TouchableOpacity>
            ) : isPro ? (
              <View style={[styles.proBadge, { backgroundColor: colors.accent }]}>
                <Ionicons name="star" size={14} color="#FFFFFF" />
                <Text style={styles.proBadgeText}>Pro</Text>
              </View>
            ) : null}
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
      >
        {groups.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.background }]}>
            {/* Minimalist checkmark illustration */}
            <Svg width="120" height="120" viewBox="0 0 120 120">
              <Circle
                cx="60"
                cy="60"
                r="50"
                stroke={colors.accent}
                strokeWidth="2"
                fill="none"
                opacity="0.2"
              />
              <Path
                d="M 40 60 L 52 72 L 80 44"
                stroke={colors.accent}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity="0.6"
              />
            </Svg>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>All caught up!</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              You have no pending reminders. Tap the + button to create one.
            </Text>
          </View>
        ) : (
          groups.map((group, index) => (
            <View key={index} style={styles.group}>
              <Text style={[
                styles.groupTitle,
                { color: group.highlight ? colors.overdue : colors.textSecondary }
              ]}>
                {group.title}
              </Text>
              {group.reminders.map((reminder) => (
                <ReminderCard
                  key={reminder.id}
                  reminder={reminder}
                  onMarkDone={markAsDone}
                  onEdit={() => router.push(`/(tabs)/create?id=${reminder.id}` as any)}
                  onSnooze={handleSnooze}
                  colors={colors}
                />
              ))}
            </View>
          ))
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <SnoozeSheet
        visible={snoozeSheetVisible}
        onClose={() => setSnoozeSheetVisible(false)}
        onSelect={handleSnoozeSelect}
        onUpgradeRequired={() => setPaywallVisible(true)}
        options={getSnoozeOptions(isPro).map((opt) => ({
          label: opt.label,
          value: opt.value,
          icon: 'time-outline',
          isProFeature: opt.isProFeature,
        }))}
      />

      <ProPaywall
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
      />
    </SafeAreaView>
  );
}

function ReminderCard({
  reminder,
  onMarkDone,
  onEdit,
  onSnooze,
  colors,
}: {
  reminder: Reminder;
  onMarkDone: (reminder: Reminder) => void;
  onEdit: () => void;
  onSnooze: (reminder: Reminder) => void;
  colors: ReturnType<typeof getColors>;
}) {
  const translateX = useSharedValue(0);

  const scheduledDate = new Date(reminder.scheduled_at);
  const now = new Date();
  const isOverdue = scheduledDate < now;

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatRecurrence = (recurrence: string) => {
    switch (recurrence) {
      case 'daily':
        return '🔁 Daily';
      case 'weekdays':
        return '🔁 Weekdays';
      case 'weekly':
        return '🔁 Weekly';
      default:
        return null;
    }
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      if (event.translationX > 0) {
        translateX.value = Math.min(event.translationX, 80);
      } else {
        translateX.value = Math.max(event.translationX, -80);
      }
    })
    .onEnd((event) => {
      if (event.translationX > 40) {
        // Swipe right - Mark as done
        translateX.value = withTiming(100, { duration: 200 }, () => {
          runOnJS(onMarkDone)(reminder);
        });
      } else if (event.translationX < -40) {
        // Swipe left - Snooze
        translateX.value = withTiming(0, { duration: 200 });
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
        runOnJS(onSnooze)(reminder);
      } else {
        translateX.value = withTiming(0);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={styles.cardWrapper}>
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.card, { backgroundColor: colors.card }, animatedStyle]}>
          {/* Premium gradient border at top */}
          {!isOverdue && (
            <LinearGradient
              colors={colors.cardGradient as unknown as readonly [string, string, ...string[]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.cardGradientBorder}
            />
          )}
          {isOverdue && (
            <View style={[styles.cardGradientBorder, { backgroundColor: colors.overdue }]} />
          )}

          <TouchableOpacity
            style={styles.cardContent}
            onPress={onEdit}
            activeOpacity={0.7}
          >
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                {reminder.title}
              </Text>
              {formatRecurrence(reminder.recurrence) && (
                <Text style={[styles.recurrenceLabel, { color: colors.textSecondary }]}>
                  {formatRecurrence(reminder.recurrence)}
                </Text>
              )}
            </View>
            <View style={styles.cardFooter}>
              <Text style={[styles.cardTime, { color: isOverdue ? colors.overdue : colors.textSecondary }]}>
                {isOverdue ? 'Overdue · ' : ''}
                {formatTime(scheduledDate)}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.checkButton}
            onPress={() => onMarkDone(reminder)}
          >
            <View style={[styles.checkCircle, { borderColor: colors.accent }]}>
              <Ionicons name="checkmark" size={20} color={colors.accent} />
            </View>
          </TouchableOpacity>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerGradient: {
    paddingBottom: spacing.sm,
  },
  header: {
    height: 80,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logo: {
    fontSize: 28,
    fontWeight: fontWeight.bold,
    letterSpacing: -0.5,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  tagline: {
    fontSize: 16,
    fontWeight: fontWeight.medium,
  },
  syncStatus: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  signInButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
  },
  signInText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
  },
  proBadgeText: {
    color: '#FFFFFF',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  group: {
    marginBottom: spacing.xl,
  },
  groupTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  cardWrapper: {
    marginBottom: spacing.sm,
    position: 'relative',
  },
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    ...shadows.card,
    overflow: 'hidden',
  },
  cardGradientBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  cardOverdue: {
    borderLeftWidth: 4,
    borderLeftColor: 'transparent',
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  cardTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    flex: 1,
  },
  recurrenceLabel: {
    fontSize: fontSize.xs,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTime: {
    fontSize: fontSize.sm,
  },
  cardTimeOverdue: {
    fontWeight: fontWeight.medium,
  },
  checkButton: {
    padding: spacing.xs,
  },
  checkCircle: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.md,
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl * 2,
  },
  emptyTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  emptyText: {
    fontSize: fontSize.md,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
    lineHeight: 22,
  },
});
