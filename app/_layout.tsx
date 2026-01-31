import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '@fastshot/auth';
import { supabase } from '@/lib/supabase';
import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { setupNotificationCategories, handleNotificationAction } from '@/lib/notifications';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { isGuestMode } from '@/lib/guestMode';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function NavigationHandler() {
  const { user } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [isGuest, setIsGuest] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      const guestMode = await isGuestMode();
      setIsGuest(guestMode);
    })();
  }, []);

  useEffect(() => {
    if (isGuest === null) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inTabsGroup = segments[0] === '(tabs)';

    // If user is authenticated, redirect to tabs
    if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
    // If in guest mode, redirect to tabs
    else if (isGuest && inAuthGroup) {
      router.replace('/(tabs)');
    }
    // If not authenticated and not in guest mode, redirect to login
    else if (!user && !isGuest && inTabsGroup) {
      router.replace('/(auth)/login');
    }
  }, [user, isGuest, segments, router]);

  return null;
}

export default function RootLayout() {
  const notificationListener = useRef<Notifications.Subscription | undefined>(undefined);
  const responseListener = useRef<Notifications.Subscription | undefined>(undefined);

  useEffect(() => {
    // Request notification permissions and setup
    (async () => {
      try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        if (finalStatus !== 'granted') {
          console.warn('Notification permissions not granted');
        }

        await setupNotificationCategories();
      } catch (error) {
        console.error('Error setting up notifications:', error);
      }
    })();

    // Listen for notification responses (when user interacts with notification)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      async (response) => {
        const data = response.notification.request.content.data;
        const actionIdentifier = response.actionIdentifier;

        // Handle notification actions (Done, Snooze, etc.)
        if (data.reminderId && actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
          await handleNotificationAction(actionIdentifier, data.reminderId as string);
        }
      }
    );

    return () => {
      const notificationSub = notificationListener.current;
      const responseSub = responseListener.current;

      if (notificationSub) {
        notificationSub.remove();
      }
      if (responseSub) {
        responseSub.remove();
      }
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <AuthProvider
        supabaseClient={supabase}
        routes={{
          login: '/(auth)/login',
          afterLogin: '/(tabs)',
        }}
      >
        <NavigationHandler />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
        </Stack>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
