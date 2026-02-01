import React from 'react';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { getColors, spacing, borderRadius, shadows } from '@/lib/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/lib/themeContext';

interface DockButtonProps {
  route: string;
  icon: keyof typeof Ionicons.glyphMap;
  isActive: boolean;
  onPress: () => void;
  isAddButton?: boolean;
  colors: ReturnType<typeof getColors>;
}

function DockButton({ route, icon, isActive, onPress, isAddButton, colors }: DockButtonProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(isActive ? 1 : 0.6);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: isActive ? 0.4 : 0,
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(1.1, {
      damping: 15,
      stiffness: 300,
    });

    setTimeout(() => {
      scale.value = withSpring(isActive ? 1.1 : 1, {
        damping: 15,
        stiffness: 300,
      });
    }, 100);

    onPress();
  };

  // Update scale when active state changes
  React.useEffect(() => {
    scale.value = withSpring(isActive ? 1.1 : 1, {
      damping: 15,
      stiffness: 300,
    });
    opacity.value = withTiming(isActive ? 1 : 0.6, { duration: 200 });
  }, [isActive, scale, opacity]);

  if (isAddButton) {
    return (
      <TouchableOpacity onPress={handlePress} activeOpacity={0.7}>
        <Animated.View style={[styles.addButton, { backgroundColor: colors.accent }, animatedStyle]}>
          <Ionicons name="add" size={32} color="#FFFFFF" />
        </Animated.View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.7} style={styles.dockButtonContainer}>
      {/* Glow effect for active button */}
      {isActive && (
        <Animated.View
          style={[
            styles.glowEffect,
            {
              backgroundColor: colors.accentGlow,
            },
            glowStyle,
          ]}
        />
      )}

      <Animated.View style={[styles.dockButton, animatedStyle]}>
        <Ionicons
          name={icon}
          size={26}
          color={isActive ? colors.accent : colors.textSecondary}
        />
      </Animated.View>
    </TouchableOpacity>
  );
}

function FloatingDock() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  const handlePress = (route: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(route as any);
  };

  const isActive = (route: string) => pathname === route;

  // Calculate dock height with safe area
  const dockHeight = 80;
  const totalBottomPadding = Math.max(insets.bottom, 16);

  return (
    <View
      style={[
        styles.dockContainer,
        {
          bottom: totalBottomPadding,
          paddingBottom: Platform.OS === 'android' ? 0 : 0,
        }
      ]}
    >
      <BlurView
        intensity={Platform.OS === 'ios' ? 80 : 100}
        tint={isDark ? 'dark' : 'light'}
        style={[
          styles.dock,
          {
            backgroundColor: isDark
              ? colors.dockGlass
              : colors.dockGlass,
            borderColor: colors.glassBorder,
            height: dockHeight,
          }
        ]}
      >
        <View style={styles.dockContent}>
          <DockButton
            route="/(tabs)"
            icon={isActive('/(tabs)') ? 'home' : 'home-outline'}
            isActive={isActive('/(tabs)')}
            onPress={() => handlePress('/(tabs)')}
            colors={colors}
          />

          <DockButton
            route="/(tabs)/create"
            icon="add"
            isActive={isActive('/(tabs)/create')}
            onPress={() => handlePress('/(tabs)/create')}
            isAddButton
            colors={colors}
          />

          <DockButton
            route="/(tabs)/history"
            icon={isActive('/(tabs)/history') ? 'time' : 'time-outline'}
            isActive={isActive('/(tabs)/history')}
            onPress={() => handlePress('/(tabs)/history')}
            colors={colors}
          />

          <DockButton
            route="/(tabs)/settings"
            icon={isActive('/(tabs)/settings') ? 'settings' : 'settings-outline'}
            isActive={isActive('/(tabs)/settings')}
            onPress={() => handlePress('/(tabs)/settings')}
            colors={colors}
          />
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
          tabBarStyle: { display: 'none' },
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
    width: '100%',
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    ...shadows.dock,
  },
  dockContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.lg,
  },
  dockButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dockButton: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
  },
  glowEffect: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    ...(Platform.OS === 'ios' ? shadows.card : { elevation: 8 }),
  },
  addButton: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
    ...(Platform.OS === 'ios' ? shadows.overlay : { elevation: 10 }),
  },
});
