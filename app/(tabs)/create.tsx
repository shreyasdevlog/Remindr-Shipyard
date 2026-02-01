import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { colors, spacing, borderRadius, fontSize, fontWeight, shadows } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { scheduleReminderNotification, cancelNotification } from '@/lib/notifications';
import {
  isGuestMode,
  addGuestReminder,
  updateGuestReminder,
  deleteGuestReminder,
  getGuestReminder,
} from '@/lib/guestMode';
import { useSubscription } from '@/lib/subscription';
import { ProPaywall } from '@/components/ProPaywall';
import { isRecurrenceRuleLocked } from '@/lib/featureGating';

type RecurrenceType = 'none' | 'daily' | 'weekdays' | 'weekly';

export default function CreateReminderScreen() {
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const router = useRouter();
  const params = useLocalSearchParams();
  const editingId = params.id as string | undefined;

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingReminder, setLoadingReminder] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);

  const loadReminder = useCallback(async () => {
    if (!editingId) return;

    const guestMode = await isGuestMode();

    setLoadingReminder(true);
    try {
      if (guestMode) {
        // Load guest reminder
        const guestReminder = await getGuestReminder(editingId);
        if (guestReminder) {
          setTitle(guestReminder.title);
          setNotes(guestReminder.notes || '');
          const scheduledDate = new Date(guestReminder.scheduled_at);
          setDate(scheduledDate);
          setTime(scheduledDate);
          setRecurrence(guestReminder.recurrence as RecurrenceType);
        }
      } else if (user) {
        // Load authenticated reminder
        const { data, error } = await supabase
          .from('reminders')
          .select('*')
          .eq('id', editingId)
          .eq('user_id', user.id)
          .single();

        if (error) throw error;

        if (data) {
          setTitle(data.title);
          setNotes(data.notes || '');
          const scheduledDate = new Date(data.scheduled_at);
          setDate(scheduledDate);
          setTime(scheduledDate);
          setRecurrence(data.recurrence);
        }
      }
    } catch (error) {
      console.error('Error loading reminder:', error);
      Alert.alert('Error', 'Failed to load reminder');
    } finally {
      setLoadingReminder(false);
    }
  }, [editingId, user]);

  useEffect(() => {
    (async () => {
      const guestMode = await isGuestMode();
      setIsGuest(guestMode);
    })();

    if (editingId) {
      loadReminder();
    }
  }, [editingId, loadReminder]);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    if (!isGuest && !user) {
      Alert.alert('Error', 'You must be logged in');
      return;
    }

    setLoading(true);
    try {
      const scheduledAt = new Date(date);
      scheduledAt.setHours(time.getHours(), time.getMinutes(), 0, 0);

      // Allow reminders scheduled within the next minute (for "now" reminders)
      const minTime = new Date(Date.now() - 60 * 1000);
      if (scheduledAt < minTime) {
        Alert.alert('Error', 'Please select a current or future time');
        setLoading(false);
        return;
      }

      if (isGuest) {
        // Handle guest mode
        if (editingId) {
          // Update existing guest reminder
          const existingReminder = await getGuestReminder(editingId);
          if (existingReminder?.notification_id) {
            await cancelNotification(existingReminder.notification_id);
          }

          await updateGuestReminder(editingId, {
            title: title.trim(),
            notes: notes.trim() || null,
            scheduled_at: scheduledAt.toISOString(),
            recurrence,
          });

          const updatedReminder = await getGuestReminder(editingId);
          if (updatedReminder) {
            const notificationId = await scheduleReminderNotification({
              reminder: updatedReminder as any,
            });
            await updateGuestReminder(editingId, { notification_id: notificationId });
          }
        } else {
          // Create new guest reminder
          const newReminder = await addGuestReminder({
            title: title.trim(),
            notes: notes.trim() || null,
            scheduled_at: scheduledAt.toISOString(),
            recurrence,
            status: 'pending',
            completed_at: null,
            notification_id: null,
          });

          const notificationId = await scheduleReminderNotification({
            reminder: newReminder as any,
          });
          await updateGuestReminder(newReminder.id, { notification_id: notificationId });
        }

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.back();
      } else if (user) {
        // Handle authenticated mode
        if (editingId) {
          // Update existing reminder
          const { data: existingReminder } = await supabase
            .from('reminders')
            .select('notification_id')
            .eq('id', editingId)
            .single();

          if (existingReminder?.notification_id) {
            await cancelNotification(existingReminder.notification_id);
          }

          const { error: updateError } = await supabase
            .from('reminders')
            .update({
              title: title.trim(),
              notes: notes.trim() || null,
              scheduled_at: scheduledAt.toISOString(),
              recurrence,
            })
            .eq('id', editingId);

          if (updateError) throw updateError;

          // Schedule new notification
          const { data: updatedReminder } = await supabase
            .from('reminders')
            .select('*')
            .eq('id', editingId)
            .single();

          if (updatedReminder) {
            const notificationId = await scheduleReminderNotification({
              reminder: updatedReminder,
            });

            await supabase
              .from('reminders')
              .update({ notification_id: notificationId })
              .eq('id', editingId);
          }

          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.back();
        } else {
          // Create new reminder
          const { data: newReminder, error: insertError } = await supabase
            .from('reminders')
            .insert({
              user_id: user.id,
              title: title.trim(),
              notes: notes.trim() || null,
              scheduled_at: scheduledAt.toISOString(),
              recurrence,
              status: 'pending',
            })
            .select()
            .single();

          if (insertError) throw insertError;

          // Schedule notification
          if (newReminder) {
            const notificationId = await scheduleReminderNotification({
              reminder: newReminder,
            });

            await supabase
              .from('reminders')
              .update({ notification_id: notificationId })
              .eq('id', newReminder.id);
          }

          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.back();
        }
      }
    } catch (error) {
      console.error('Error saving reminder:', error);
      Alert.alert('Error', 'Failed to save reminder');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!editingId) return;

    Alert.alert(
      'Delete Reminder',
      'Are you sure you want to delete this reminder?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              if (isGuest) {
                // Delete guest reminder
                const reminder = await getGuestReminder(editingId);
                if (reminder?.notification_id) {
                  await cancelNotification(reminder.notification_id);
                }
                await deleteGuestReminder(editingId);
              } else {
                // Delete authenticated reminder
                const { data: reminder } = await supabase
                  .from('reminders')
                  .select('notification_id')
                  .eq('id', editingId)
                  .single();

                if (reminder?.notification_id) {
                  await cancelNotification(reminder.notification_id);
                }

                const { error } = await supabase
                  .from('reminders')
                  .delete()
                  .eq('id', editingId);

                if (error) throw error;
              }

              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.back();
            } catch (error) {
              console.error('Error deleting reminder:', error);
              Alert.alert('Error', 'Failed to delete reminder');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (loadingReminder) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
          <Ionicons name="close" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{editingId ? 'Edit Reminder' : 'Add Reminder'}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Title */}
        <View style={styles.section}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            placeholder="What needs to be done?"
            placeholderTextColor={colors.textTertiary}
            value={title}
            onChangeText={setTitle}
            autoFocus={!editingId}
          />
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add notes..."
            placeholderTextColor={colors.textTertiary}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Date & Time */}
        <View style={styles.section}>
          <Text style={styles.label}>Date & Time</Text>

          <View style={styles.dateTimeRow}>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color={colors.accent} />
              <Text style={styles.dateTimeText}>
                {date.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowTimePicker(true)}
            >
              <Ionicons name="time-outline" size={20} color={colors.accent} />
              <Text style={styles.dateTimeText}>
                {time.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })}
              </Text>
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) setDate(selectedDate);
              }}
              minimumDate={new Date()}
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={time}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedTime) => {
                setShowTimePicker(Platform.OS === 'ios');
                if (selectedTime) setTime(selectedTime);
              }}
            />
          )}
        </View>

        {/* Repeat */}
        <View style={styles.section}>
          <Text style={styles.label}>Repeat</Text>
          <View style={styles.repeatOptions}>
            {(['none', 'daily', 'weekdays', 'weekly'] as RecurrenceType[]).map((option) => {
              const isLocked = isRecurrenceRuleLocked(option, isPro);
              return (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.repeatOption,
                    recurrence === option && styles.repeatOptionActive,
                    isLocked && styles.repeatOptionLocked,
                  ]}
                  onPress={() => {
                    if (isLocked) {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                      setPaywallVisible(true);
                      return;
                    }
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRecurrence(option);
                  }}
                >
                  <Text
                    style={[
                      styles.repeatOptionText,
                      recurrence === option && styles.repeatOptionTextActive,
                      isLocked && styles.repeatOptionTextLocked,
                    ]}
                  >
                    {option === 'none' ? 'None' : option.charAt(0).toUpperCase() + option.slice(1)}
                  </Text>
                  {isLocked && (
                    <View style={styles.lockIcon}>
                      <Ionicons name="star" size={12} color="#FFD700" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>Save</Text>
          )}
        </TouchableOpacity>

        {/* Delete Button (only when editing) */}
        {editingId && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDelete}
            disabled={loading}
          >
            <Text style={styles.deleteButtonText}>Delete Reminder</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <ProPaywall
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  closeButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    ...shadows.card,
  },
  textArea: {
    minHeight: 100,
    paddingTop: spacing.md,
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dateTimeButton: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    ...shadows.card,
  },
  dateTimeText: {
    fontSize: fontSize.md,
    color: colors.textPrimary,
    fontWeight: fontWeight.medium,
  },
  repeatOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  repeatOption: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  repeatOptionActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  repeatOptionText: {
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    fontWeight: fontWeight.medium,
  },
  repeatOptionTextActive: {
    color: '#FFFFFF',
  },
  repeatOptionLocked: {
    opacity: 0.5,
  },
  repeatOptionTextLocked: {
    color: colors.textTertiary,
  },
  lockIcon: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.card,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  deleteButton: {
    marginTop: spacing.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: colors.overdue,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
});
