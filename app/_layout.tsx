import { Stack, useRouter, useSegments } from 'expo-router';
import { SimpleAuthProvider, useAuth } from '@/lib/auth';
import { useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { setupNotificationCategories, handleNotificationAction } from '@/lib/notifications';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SubscriptionProvider } from '@/lib/subscription';
import { ThemeProvider, useTheme } from '@/lib/themeContext';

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
  const { user, isLoading, isGuest } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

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
  }, [user, isGuest, isLoading, segments, router]);

  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function ThemedApp() {
  const { isDark } = useTheme();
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
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <SimpleAuthProvider>
        <SubscriptionProvider>
          <NavigationHandler />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="welcome" options={{ headerShown: false, presentation: 'card' }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
          </Stack>
        </SubscriptionProvider>
      </SimpleAuthProvider>
    </>
  );
}
