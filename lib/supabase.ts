import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Database types
export interface User {
  id: string;
  email: string;
  display_name: string | null;
  last_sync_at: string;
  created_at: string;
  updated_at: string;
}

export interface Reminder {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  scheduled_at: string;
  recurrence: 'none' | 'daily' | 'weekdays' | 'weekly';
  status: 'pending' | 'completed' | 'snoozed';
  completed_at: string | null;
  notification_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SnoozeEvent {
  id: string;
  reminder_id: string;
  user_id: string;
  snoozed_from: string;
  snoozed_until: string;
  created_at: string;
}

export interface Device {
  id: string;
  user_id: string;
  device_token: string;
  device_name: string;
  device_type: 'ios' | 'android' | 'web';
  last_active_at: string;
  created_at: string;
}
