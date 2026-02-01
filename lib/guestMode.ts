import AsyncStorage from '@react-native-async-storage/async-storage';

const GUEST_MODE_KEY = '@remindr_guest_mode';
const GUEST_REMINDERS_KEY = '@remindr_guest_reminders';

export interface GuestReminder {
  id: string;
  title: string;
  notes: string | null;
  scheduled_at: string;
  recurrence: string;
  status: 'pending' | 'snoozed' | 'completed';
  completed_at: string | null;
  notification_id: string | null;
  created_at: string;
}

export async function isGuestMode(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(GUEST_MODE_KEY);
    return value === 'true';
  } catch (error) {
    console.error('Error checking guest mode:', error);
    return false;
  }
}

export async function enableGuestMode(): Promise<void> {
  try {
    await AsyncStorage.setItem(GUEST_MODE_KEY, 'true');
  } catch (error) {
    console.error('Error enabling guest mode:', error);
    throw error;
  }
}

export async function disableGuestMode(): Promise<void> {
  try {
    await AsyncStorage.removeItem(GUEST_MODE_KEY);
    // Don't remove reminders in case user wants to migrate them later
  } catch (error) {
    console.error('Error disabling guest mode:', error);
    throw error;
  }
}

export async function getGuestReminders(): Promise<GuestReminder[]> {
  try {
    const value = await AsyncStorage.getItem(GUEST_REMINDERS_KEY);
    return value ? JSON.parse(value) : [];
  } catch (error) {
    console.error('Error getting guest reminders:', error);
    return [];
  }
}

export async function saveGuestReminders(reminders: GuestReminder[]): Promise<void> {
  try {
    await AsyncStorage.setItem(GUEST_REMINDERS_KEY, JSON.stringify(reminders));
  } catch (error) {
    console.error('Error saving guest reminders:', error);
    throw error;
  }
}

export async function addGuestReminder(reminder: Omit<GuestReminder, 'id' | 'created_at'>): Promise<GuestReminder> {
  try {
    const reminders = await getGuestReminders();
    const newReminder: GuestReminder = {
      ...reminder,
      id: `guest_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      created_at: new Date().toISOString(),
    };
    reminders.push(newReminder);
    await saveGuestReminders(reminders);
    return newReminder;
  } catch (error) {
    console.error('Error adding guest reminder:', error);
    throw error;
  }
}

export async function updateGuestReminder(id: string, updates: Partial<GuestReminder>): Promise<void> {
  try {
    const reminders = await getGuestReminders();
    const index = reminders.findIndex((r) => r.id === id);
    if (index !== -1) {
      reminders[index] = { ...reminders[index], ...updates };
      await saveGuestReminders(reminders);
    }
  } catch (error) {
    console.error('Error updating guest reminder:', error);
    throw error;
  }
}

export async function deleteGuestReminder(id: string): Promise<void> {
  try {
    const reminders = await getGuestReminders();
    const filtered = reminders.filter((r) => r.id !== id);
    await saveGuestReminders(filtered);
  } catch (error) {
    console.error('Error deleting guest reminder:', error);
    throw error;
  }
}

export async function getGuestReminder(id: string): Promise<GuestReminder | null> {
  try {
    const reminders = await getGuestReminders();
    return reminders.find((r) => r.id === id) || null;
  } catch (error) {
    console.error('Error getting guest reminder:', error);
    return null;
  }
}

export async function clearGuestData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([GUEST_MODE_KEY, GUEST_REMINDERS_KEY]);
  } catch (error) {
    console.error('Error clearing guest data:', error);
    throw error;
  }
}
