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
  const scale = useSharedValue(isActive ? 1.15 : 1);
  const opacity = useSharedValue(isActive ? 1 : 0.6);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: isActive ? 0.5 : 0,
    transform: [{ scale: scale.value * 1.1 }],
  }));

  const handlePress = () => {
    scale.value = withSpring(1.2, {
      damping: 15,
      stiffness: 400,
    });

    setTimeout(() => {
      scale.value = withSpring(isActive ? 1.15 : 1, {
        damping: 15,
        stiffness: 400,
      });
    }, 100);

    onPress();
  };

  // Update scale when active state changes
  React.useEffect(() => {
    scale.value = withSpring(isActive ? 1.15 : 1, {
      damping: 20,
      stiffness: 400,
    });
    opacity.value = withTiming(isActive ? 1 : 0.6, { duration: 200 });
  }, [isActive, scale, opacity]);

  if (isAddButton) {
    return (
      <TouchableOpacity onPress={handlePress} activeOpacity={0.7}>
        <Animated.View style={[styles.addButton, { backgroundColor: colors.accent }, animatedStyle]}>
          <Ionicons name="add" size={36} color="#FFFFFF" />
        </Animated.View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.7} style={styles.dockButtonContainer}>
      {/* Liquid glass glow effect for active button */}
      {isActive && (
        <Animated.View
          style={[
            styles.glowEffect,
            {
              backgroundColor: colors.accentGlow,
              shadowColor: colors.accent,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.6,
              shadowRadius: 12,
            },
            glowStyle,
          ]}
        />
      )}

      <Animated.View
        style={[
          styles.dockButton,
          {
            backgroundColor: isActive ? colors.glass : 'transparent',
          },
          animatedStyle
        ]}
      >
        <Ionicons
          name={icon}
          size={28}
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

  // Calculate dock height with safe area (100px tall premium dock)
  const dockHeight = 100;
  const totalBottomPadding = Math.max(insets.bottom, 0);

  return (
    <View
      style={[
        styles.dockContainer,
        {
          bottom: 0,
          paddingBottom: totalBottomPadding,
        }
      ]}
    >
      <BlurView
        intensity={Platform.OS === 'ios' ? 100 : 100}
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
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    overflow: 'hidden',
    borderTopWidth: 0.5,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    ...shadows.dock,
  },
  dockContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },
  dockButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dockButton: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  glowEffect: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 12,
    ...(Platform.OS === 'ios' ? {
      shadowColor: '#5856D6',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.6,
      shadowRadius: 16,
    } : { elevation: 10 }),
  },
  addButton: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
    ...(Platform.OS === 'ios' ? shadows.overlay : { elevation: 12 }),
  },
});
