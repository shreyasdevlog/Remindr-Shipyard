import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, View } from 'react-native';

const SEEN_WELCOME_KEY = '@remindr_seen_welcome';

export default function Index() {
  const [hasSeenWelcome, setHasSeenWelcome] = useState<boolean | null>(null);

  useEffect(() => {
    checkWelcomeStatus();
  }, []);

  const checkWelcomeStatus = async () => {
    try {
      const seen = await AsyncStorage.getItem(SEEN_WELCOME_KEY);
      setHasSeenWelcome(seen === 'true');

      // Mark as seen for future launches
      if (!seen) {
        await AsyncStorage.setItem(SEEN_WELCOME_KEY, 'true');
      }
    } catch (error) {
      console.error('Error checking welcome status:', error);
      setHasSeenWelcome(true); // Default to showing login if error
    }
  };

  if (hasSeenWelcome === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <Redirect href={hasSeenWelcome ? "/(auth)/login" : "/welcome"} />;
}
