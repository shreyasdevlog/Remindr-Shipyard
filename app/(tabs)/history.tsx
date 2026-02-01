import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { supabase, Reminder } from '@/lib/supabase';
import { getColors, spacing, borderRadius, fontSize, fontWeight, shadows } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { isGuestMode, getGuestReminders } from '@/lib/guestMode';
import { useTheme } from '@/lib/themeContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function HistoryScreen() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const colors = getColors(isDark);
  const [completedReminders, setCompletedReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCompletedReminders = useCallback(async () => {
    const guestMode = await isGuestMode();

    try {
      if (guestMode) {
        // Load completed guest reminders
        const guestReminders = await getGuestReminders();
        const completed = guestReminders
          .filter((r) => r.status === 'completed')
          .sort((a, b) => {
            const dateA = a.completed_at ? new Date(a.completed_at).getTime() : 0;
            const dateB = b.completed_at ? new Date(b.completed_at).getTime() : 0;
            return dateB - dateA;
          })
          .slice(0, 50);
        setCompletedReminders(completed as any);
      } else if (user) {
        // Load authenticated completed reminders
        const { data, error } = await supabase
          .from('reminders')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'completed')
          .order('completed_at', { ascending: false })
          .limit(50);

        if (error) throw error;

        setCompletedReminders(data || []);
      }
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadCompletedReminders();
  }, [loadCompletedReminders]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadCompletedReminders();
  }, [loadCompletedReminders]);

  const groupByDate = () => {
    const groups: { [key: string]: Reminder[] } = {};

    completedReminders.forEach((reminder) => {
      const completedDate = new Date(reminder.completed_at!);
      const dateKey = completedDate.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(reminder);
    });

    return groups;
  };

  const groupedReminders = groupByDate();
  const dateKeys = Object.keys(groupedReminders);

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
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>History</Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
      >
        {dateKeys.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="time-outline" size={64} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No completed tasks yet</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Your completed reminders will appear here as you finish them.
            </Text>
          </View>
        ) : (
          dateKeys.map((dateKey) => (
            <View key={dateKey} style={styles.dateGroup}>
              <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>{dateKey}</Text>
              {groupedReminders[dateKey].map((reminder) => (
                <View key={reminder.id} style={[styles.historyCard, { backgroundColor: colors.card }]}>
                  {/* Gradient border */}
                  <LinearGradient
                    colors={colors.cardGradient as unknown as readonly [string, string, ...string[]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.cardGradientBorder}
                  />
                  <View style={styles.checkIcon}>
                    <Ionicons name="checkmark-circle" size={24} color={colors.completed} />
                  </View>
                  <View style={styles.historyContent}>
                    <Text style={[styles.historyTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                      {reminder.title}
                    </Text>
                    <Text style={[styles.historyTime, { color: colors.textSecondary }]}>
                      Completed at{' '}
                      {new Date(reminder.completed_at!).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                      })}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ))
        )}

        <View style={{ height: 120 }} />
      </ScrollView>
    </SafeAreaView>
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
  header: {
    height: 80,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: fontWeight.bold,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  dateGroup: {
    marginBottom: spacing.xl,
  },
  dateLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  historyCard: {
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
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
  checkIcon: {
    marginRight: spacing.md,
  },
  historyContent: {
    flex: 1,
  },
  historyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    
    marginBottom: spacing.xs,
  },
  historyTime: {
    fontSize: fontSize.sm,
    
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
