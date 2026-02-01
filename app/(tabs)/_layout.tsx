import { Tabs, useRouter, usePathname } from 'expo-router';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, shadows } from '@/lib/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

function FloatingDock() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const handlePress = (route: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(route as any);
  };

  const isActive = (route: string) => pathname === route;

  return (
    <View style={[styles.dockContainer, { bottom: insets.bottom + spacing.md }]}>
      <BlurView intensity={80} tint="light" style={styles.dock}>
        <View style={styles.dockContent}>
          {/* Home */}
          <TouchableOpacity
            style={styles.dockButton}
            onPress={() => handlePress('/(tabs)')}
          >
            <Ionicons
              name={isActive('/(tabs)') ? 'home' : 'home-outline'}
              size={24}
              color={isActive('/(tabs)') ? colors.accent : colors.textSecondary}
            />
          </TouchableOpacity>

          {/* Add (Create Reminder) */}
          <TouchableOpacity
            style={[styles.dockButton, styles.addButton]}
            onPress={() => handlePress('/(tabs)/create')}
          >
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </TouchableOpacity>

          {/* History */}
          <TouchableOpacity
            style={styles.dockButton}
            onPress={() => handlePress('/(tabs)/history')}
          >
            <Ionicons
              name={isActive('/(tabs)/history') ? 'time' : 'time-outline'}
              size={24}
              color={isActive('/(tabs)/history') ? colors.accent : colors.textSecondary}
            />
          </TouchableOpacity>

          {/* Settings */}
          <TouchableOpacity
            style={styles.dockButton}
            onPress={() => handlePress('/(tabs)/settings')}
          >
            <Ionicons
              name={isActive('/(tabs)/settings') ? 'settings' : 'settings-outline'}
              size={24}
              color={isActive('/(tabs)/settings') ? colors.accent : colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </BlurView>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' }, // Hide default tab bar
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="create" />
        <Tabs.Screen name="history" />
        <Tabs.Screen name="settings" />
      </Tabs>
      <FloatingDock />
    </>
  );
}

const styles = StyleSheet.create({
  dockContainer: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
  },
  dock: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    ...shadows.dock,
  },
  dockContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  dockButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
  },
  addButton: {
    backgroundColor: colors.accent,
    width: 56,
    height: 56,
    ...shadows.card,
  },
});
