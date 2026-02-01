import React, { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { isGuestMode, getGuestReminders, clearGuestData } from './guestMode';
import { Session } from '@supabase/supabase-js';
import { registerDevice } from './deviceManagement';

interface User {
  id: string;
  email?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isGuest: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  isGuest: false,
  signIn: async () => {},
  signUp: async () => {},
  signOut: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

interface AuthProviderProps {
  children: ReactNode;
}

export function SimpleAuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  // Migrate guest reminders to cloud database
  const migrateGuestData = async (userId: string) => {
    try {
      const guestReminders = await getGuestReminders();

      if (guestReminders.length === 0) {
        return;
      }

      console.log(`Migrating ${guestReminders.length} guest reminders to cloud...`);

      // Insert all guest reminders into Supabase
      const remindersToInsert = guestReminders.map((reminder) => ({
        user_id: userId,
        title: reminder.title,
        notes: reminder.notes,
        scheduled_at: reminder.scheduled_at,
        recurrence: reminder.recurrence,
        status: reminder.status,
        completed_at: reminder.completed_at,
        notification_id: reminder.notification_id,
      }));

      const { error } = await supabase
        .from('reminders')
        .insert(remindersToInsert);

      if (error) {
        console.error('Error migrating guest reminders:', error);
        throw error;
      }

      // Clear guest data after successful migration
      await clearGuestData();
      console.log('Guest data migration completed successfully');
    } catch (error) {
      console.error('Failed to migrate guest data:', error);
      // Don't throw - allow login to continue even if migration fails
    }
  };

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        // Check for guest mode first
        const guestMode = await isGuestMode();

        if (guestMode) {
          if (mounted) {
            setIsGuest(true);
            setIsLoading(false);
          }
          return;
        }

        // Check for existing Supabase session
        const { data: { session: currentSession } } = await supabase.auth.getSession();

        if (mounted) {
          setSession(currentSession);
          if (currentSession?.user) {
            setUser({
              id: currentSession.user.id,
              email: currentSession.user.email,
            });
          }
          setIsLoading(false);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        if (mounted) {
          setIsLoading(false);
        }
      }
    })();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        if (mounted) {
          setSession(newSession);
          if (newSession?.user) {
            setUser({
              id: newSession.user.id,
              email: newSession.user.email,
            });
            setIsGuest(false);
          } else {
            setUser(null);
          }
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const wasGuest = await isGuestMode();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    if (data.user) {
      // Migrate guest data if coming from guest mode
      if (wasGuest) {
        await migrateGuestData(data.user.id);
      }

      // Ensure user profile exists
      const { error: profileError } = await supabase
        .from('users')
        .upsert({
          id: data.user.id,
          email: data.user.email,
          last_sync_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'id',
        });

      if (profileError) {
        console.error('Error creating user profile:', profileError);
      }

      // Register device
      await registerDevice(data.user.id);
    }
  };

  const signUp = async (email: string, password: string) => {
    const wasGuest = await isGuestMode();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;

    if (data.user) {
      // Create user profile
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: data.user.id,
          email: data.user.email,
          last_sync_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });

      if (profileError) {
        console.error('Error creating user profile:', profileError);
      }

      // Migrate guest data if coming from guest mode
      if (wasGuest) {
        await migrateGuestData(data.user.id);
      }

      // Register device
      await registerDevice(data.user.id);
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    setUser(null);
    setSession(null);
    setIsGuest(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isGuest,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
