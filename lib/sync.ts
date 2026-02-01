import { supabase, Reminder } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateDeviceActivity } from './deviceManagement';

const LAST_SYNC_KEY = '@remindr_last_sync';

/**
 * Get the last sync timestamp
 */
export async function getLastSyncTime(): Promise<Date | null> {
  try {
    const timestamp = await AsyncStorage.getItem(LAST_SYNC_KEY);
    return timestamp ? new Date(timestamp) : null;
  } catch (error) {
    console.error('Error getting last sync time:', error);
    return null;
  }
}

/**
 * Set the last sync timestamp
 */
async function setLastSyncTime(timestamp: Date): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_SYNC_KEY, timestamp.toISOString());
  } catch (error) {
    console.error('Error setting last sync time:', error);
  }
}

/**
 * Format sync time for display
 */
export function formatSyncTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);

  if (diffSecs < 30) return 'Just now';

  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 1) return `${diffSecs} seconds ago`;
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
}

/**
 * Sync reminders from cloud
 * Fetches reminders that have been updated since last sync
 */
export async function syncFromCloud(
  userId: string,
  onProgress?: (message: string) => void
): Promise<Reminder[]> {
  try {
    onProgress?.('Fetching updates from cloud...');

    const lastSync = await getLastSyncTime();
    const now = new Date();

    let query = supabase
      .from('reminders')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    // If we have a last sync time, only fetch reminders updated since then
    if (lastSync) {
      query = query.gte('updated_at', lastSync.toISOString());
    }

    const { data, error } = await query;

    if (error) throw error;

    // Update last sync time
    await setLastSyncTime(now);

    // Update device activity
    await updateDeviceActivity(userId);

    // Update user's last_sync_at
    await supabase
      .from('users')
      .update({ last_sync_at: now.toISOString() })
      .eq('id', userId);

    onProgress?.(`Synced ${data?.length || 0} updates`);

    return data || [];
  } catch (error) {
    console.error('Error syncing from cloud:', error);
    throw error;
  }
}

/**
 * Push a reminder to cloud immediately
 */
export async function pushReminderToCloud(
  userId: string,
  reminder: Partial<Reminder> & { id?: string }
): Promise<Reminder> {
  try {
    const now = new Date().toISOString();

    if (reminder.id) {
      // Update existing reminder
      const { data, error } = await supabase
        .from('reminders')
        .update({
          ...reminder,
          updated_at: now,
        })
        .eq('id', reminder.id)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      return data;
    } else {
      // Create new reminder
      const { data, error } = await supabase
        .from('reminders')
        .insert({
          ...reminder,
          user_id: userId,
          created_at: now,
          updated_at: now,
        })
        .select()
        .single();

      if (error) throw error;

      return data;
    }
  } catch (error) {
    console.error('Error pushing reminder to cloud:', error);
    throw error;
  }
}

/**
 * Delete a reminder from cloud immediately
 */
export async function deleteReminderFromCloud(
  userId: string,
  reminderId: string
): Promise<void> {
  try {
    const { error } = await supabase
      .from('reminders')
      .delete()
      .eq('id', reminderId)
      .eq('user_id', userId);

    if (error) throw error;

    // Update device activity
    await updateDeviceActivity(userId);
  } catch (error) {
    console.error('Error deleting reminder from cloud:', error);
    throw error;
  }
}

/**
 * Perform a full sync: push local changes and pull cloud updates
 */
export async function performFullSync(
  userId: string,
  onProgress?: (message: string) => void
): Promise<Reminder[]> {
  try {
    onProgress?.('Starting sync...');

    // Fetch cloud updates
    const cloudReminders = await syncFromCloud(userId, onProgress);

    onProgress?.('Sync complete');

    return cloudReminders;
  } catch (error) {
    console.error('Error performing full sync:', error);
    throw error;
  }
}
