import { supabase, Device } from './supabase';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_TOKEN_KEY = '@remindr_device_token';

// Generate a unique device token for this installation
async function getOrCreateDeviceToken(): Promise<string> {
  try {
    let token = await AsyncStorage.getItem(DEVICE_TOKEN_KEY);

    if (!token) {
      // Create a new unique device token
      token = `${Platform.OS}_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      await AsyncStorage.setItem(DEVICE_TOKEN_KEY, token);
    }

    return token;
  } catch (error) {
    console.error('Error getting device token:', error);
    // Fallback to a temporary token
    return `${Platform.OS}_${Date.now()}_temp`;
  }
}

// Get device name based on platform
function getDeviceName(): string {
  const deviceName = Constants.deviceName || 'Unknown Device';

  if (Platform.OS === 'ios') {
    return deviceName; // iOS provides device name like "John's iPhone"
  } else if (Platform.OS === 'android') {
    return deviceName; // Android provides model name
  } else {
    return 'Web Browser';
  }
}

// Get device type
function getDeviceType(): 'ios' | 'android' | 'web' {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return 'web';
}

/**
 * Register or update the current device for a user
 */
export async function registerDevice(userId: string): Promise<void> {
  try {
    const deviceToken = await getOrCreateDeviceToken();
    const deviceName = getDeviceName();
    const deviceType = getDeviceType();

    // Check if device already exists
    const { data: existingDevice } = await supabase
      .from('devices')
      .select('*')
      .eq('user_id', userId)
      .eq('device_token', deviceToken)
      .single();

    const now = new Date().toISOString();

    if (existingDevice) {
      // Update last active time
      const { error } = await supabase
        .from('devices')
        .update({
          device_name: deviceName,
          last_active_at: now,
        })
        .eq('id', existingDevice.id);

      if (error) {
        console.error('Error updating device:', error);
      }
    } else {
      // Create new device record
      const { error } = await supabase
        .from('devices')
        .insert({
          user_id: userId,
          device_token: deviceToken,
          device_name: deviceName,
          device_type: deviceType,
          last_active_at: now,
        });

      if (error) {
        console.error('Error registering device:', error);
      }
    }

    console.log(`Device registered: ${deviceName} (${deviceType})`);
  } catch (error) {
    console.error('Failed to register device:', error);
  }
}

/**
 * Update device last active timestamp
 */
export async function updateDeviceActivity(userId: string): Promise<void> {
  try {
    const deviceToken = await getOrCreateDeviceToken();

    const { error } = await supabase
      .from('devices')
      .update({
        last_active_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('device_token', deviceToken);

    if (error) {
      console.error('Error updating device activity:', error);
    }
  } catch (error) {
    console.error('Failed to update device activity:', error);
  }
}

/**
 * Get all devices for a user
 */
export async function getUserDevices(userId: string): Promise<Device[]> {
  try {
    const { data, error } = await supabase
      .from('devices')
      .select('*')
      .eq('user_id', userId)
      .order('last_active_at', { ascending: false });

    if (error) throw error;

    return data || [];
  } catch (error) {
    console.error('Error fetching user devices:', error);
    return [];
  }
}

/**
 * Remove a device
 */
export async function removeDevice(deviceId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('devices')
      .delete()
      .eq('id', deviceId);

    if (error) throw error;

    console.log('Device removed successfully');
  } catch (error) {
    console.error('Error removing device:', error);
    throw error;
  }
}

/**
 * Get the current device token
 */
export async function getCurrentDeviceToken(): Promise<string> {
  return await getOrCreateDeviceToken();
}

/**
 * Format last active time for display
 */
export function formatLastActive(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Active now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 4) return `${diffWeeks} week${diffWeeks > 1 ? 's' : ''} ago`;

  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`;
}
