import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase, Reminder } from './supabase';

export interface ScheduleNotificationParams {
  reminder: Reminder;
}

export async function scheduleReminderNotification(
  params: ScheduleNotificationParams
): Promise<string> {
  const { reminder } = params;

  const scheduledDate = new Date(reminder.scheduled_at);
  const now = new Date();

  // Calculate seconds from now
  const secondsFromNow = Math.floor((scheduledDate.getTime() - now.getTime()) / 1000);

  // Ensure at least 1 second in the future
  const seconds = secondsFromNow > 0 ? secondsFromNow : 1;

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'REMINDR',
      body: reminder.title,
      data: {
        reminderId: reminder.id,
        action: 'reminder',
      },
      categoryIdentifier: 'reminder-actions',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
    },
  });

  return notificationId;
}

export async function cancelNotification(notificationId: string) {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error('Error canceling notification:', error);
  }
}

export async function cancelAllNotifications() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error canceling all notifications:', error);
  }
}

export async function setupNotificationCategories() {
  if (Platform.OS === 'ios') {
    await Notifications.setNotificationCategoryAsync('reminder-actions', [
      {
        identifier: 'done',
        buttonTitle: 'Done',
        options: {
          opensAppToForeground: false,
        },
      },
      {
        identifier: 'snooze-15',
        buttonTitle: 'Snooze 15m',
        options: {
          opensAppToForeground: false,
        },
      },
      {
        identifier: 'snooze-60',
        buttonTitle: 'Snooze 1h',
        options: {
          opensAppToForeground: false,
        },
      },
    ]);
  }
}

export async function handleNotificationAction(
  actionIdentifier: string,
  reminderId: string
) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  if (actionIdentifier === 'done') {
    // Mark reminder as completed
    await supabase
      .from('reminders')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', reminderId)
      .eq('user_id', user.id);
  } else if (actionIdentifier === 'snooze-15') {
    // Snooze for 15 minutes
    const snoozeUntil = new Date(Date.now() + 15 * 60 * 1000);
    await snoozeReminder(reminderId, snoozeUntil);
  } else if (actionIdentifier === 'snooze-60') {
    // Snooze for 1 hour
    const snoozeUntil = new Date(Date.now() + 60 * 60 * 1000);
    await snoozeReminder(reminderId, snoozeUntil);
  }
}

export async function snoozeReminder(reminderId: string, snoozeUntil: Date) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  // Get the reminder
  const { data: reminder } = await supabase
    .from('reminders')
    .select('*')
    .eq('id', reminderId)
    .single();

  if (!reminder) return;

  // Cancel existing notification
  if (reminder.notification_id) {
    await cancelNotification(reminder.notification_id);
  }

  // Create snooze event
  await supabase.from('snooze_events').insert({
    reminder_id: reminderId,
    user_id: user.id,
    snoozed_from: reminder.scheduled_at,
    snoozed_until: snoozeUntil.toISOString(),
  });

  // Update reminder
  const newNotificationId = await scheduleReminderNotification({
    reminder: {
      ...reminder,
      scheduled_at: snoozeUntil.toISOString(),
    },
  });

  await supabase
    .from('reminders')
    .update({
      scheduled_at: snoozeUntil.toISOString(),
      status: 'snoozed',
      notification_id: newNotificationId,
    })
    .eq('id', reminderId);
}

export interface SnoozeOption {
  label: string;
  value: Date;
  preset: '15m' | '1h' | 'tonight' | 'tomorrow';
  isProFeature: boolean;
}

export function getSnoozeOptions(isPro: boolean = false): SnoozeOption[] {
  const now = new Date();

  const allOptions: SnoozeOption[] = [
    {
      label: '15 minutes',
      value: new Date(now.getTime() + 15 * 60 * 1000),
      preset: '15m',
      isProFeature: false,
    },
    {
      label: '1 hour',
      value: new Date(now.getTime() + 60 * 60 * 1000),
      preset: '1h',
      isProFeature: false,
    },
    {
      label: 'Tonight (9:00 PM)',
      value: (() => {
        const tonight = new Date(now);
        tonight.setHours(21, 0, 0, 0);
        if (tonight <= now) {
          tonight.setDate(tonight.getDate() + 1);
        }
        return tonight;
      })(),
      preset: 'tonight',
      isProFeature: true,
    },
    {
      label: 'Tomorrow Morning (9:00 AM)',
      value: (() => {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(9, 0, 0, 0);
        return tomorrow;
      })(),
      preset: 'tomorrow',
      isProFeature: true,
    },
  ];

  // Filter based on Pro status
  if (!isPro) {
    return allOptions.filter((option) => !option.isProFeature);
  }

  return allOptions;
}
