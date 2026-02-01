import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { supabase, User } from '@/lib/supabase';
import { getColors, spacing, borderRadius, fontSize, fontWeight, shadows } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { isGuestMode, disableGuestMode } from '@/lib/guestMode';
import { useSubscription } from '@/lib/subscription';
import { ProPaywall } from '@/components/ProPaywall';
import { getUserDevices, removeDevice, getCurrentDeviceToken, formatLastActive } from '@/lib/deviceManagement';
import type { Device } from '@/lib/supabase';
import { useTheme } from '@/lib/themeContext';

export default function SettingsScreen() {
  const { user: authUser, isGuest: authIsGuest, signOut } = useAuth();
  const { isPro, proExpiryDate, manageSubscription } = useSubscription();
  const { isDark, themeMode, setThemeMode } = useTheme();
  const colors = getColors(isDark);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [currentDeviceToken, setCurrentDeviceToken] = useState<string>('');
  const router = useRouter();

  const loadUserProfile = useCallback(async () => {
    const guestMode = await isGuestMode();
    setIsGuest(guestMode || authIsGuest);

    if (guestMode || authIsGuest) {
      setLoading(false);
      return;
    }

    if (!authUser) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (error) throw error;

      setUserProfile(data);

      // Load devices for authenticated users
      const userDevices = await getUserDevices(authUser.id);
      setDevices(userDevices);

      const token = await getCurrentDeviceToken();
      setCurrentDeviceToken(token);
    } catch (error) {
      console.error('Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  }, [authUser, authIsGuest]);

  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.replace('/(auth)/login');
            } catch (error) {
              console.error('Error signing out:', error);
              Alert.alert('Error', 'Failed to sign out');
            }
          },
        },
      ]
    );
  };

  const handleExitGuestMode = async () => {
    Alert.alert(
      'Exit Guest Mode',
      'Exit guest mode and go to sign in? Your local data will be preserved.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Go to Sign In',
          onPress: async () => {
            try {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await disableGuestMode();
              router.replace('/(auth)/login');
            } catch (error) {
              console.error('Error exiting guest mode:', error);
              Alert.alert('Error', 'Failed to exit guest mode');
            }
          },
        },
      ]
    );
  };

  const formatLastSync = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const handleRemoveDevice = async (device: Device) => {
    if (device.device_token === currentDeviceToken) {
      Alert.alert('Error', 'You cannot remove the current device.');
      return;
    }

    Alert.alert(
      'Remove Device',
      `Are you sure you want to remove "${device.device_name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeDevice(device.id);
              setDevices((prev) => prev.filter((d) => d.id !== device.id));
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              console.error('Error removing device:', error);
              Alert.alert('Error', 'Failed to remove device');
            }
          },
        },
      ]
    );
  };

  const handleThemeToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const modes: ('light' | 'dark' | 'system')[] = ['light', 'dark', 'system'];
    const currentIndex = modes.indexOf(themeMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    setThemeMode(nextMode);
  };

  const getThemeLabel = () => {
    switch (themeMode) {
      case 'light':
        return 'Light';
      case 'dark':
        return 'Dark';
      case 'system':
        return 'System';
      default:
        return 'Light';
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Premium Apple-Style Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Settings</Text>
        {!isGuest && isPro && (
          <View style={[styles.proBadge, { backgroundColor: colors.accent }]}>
            <Ionicons name="star" size={14} color="#FFFFFF" />
            <Text style={styles.proBadgeText}>Pro</Text>
          </View>
        )}
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Subscription Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Subscription</Text>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            {isPro ? (
              /* Pro User Card */
              <>
                <View style={styles.proCard}>
                  <View style={styles.proHeader}>
                    <View style={[styles.proIconContainer, { backgroundColor: colors.background }]}>
                      <Ionicons name="star" size={32} color={colors.proGold} />
                    </View>
                    <View style={styles.proInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                        <Text style={[styles.proTitle, { color: colors.textPrimary }]}>Pro Active</Text>
                        <Ionicons name="star" size={16} color={colors.proGold} />
                      </View>
                      <Text style={styles.proSubtitle}>
                        {proExpiryDate
                          ? `Active until ${new Date(proExpiryDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}`
                          : 'Lifetime access'}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.divider, { marginVertical: spacing.md, marginLeft: 0 }]} />

                  <View style={styles.proFeaturesList}>
                    <View style={styles.proFeature}>
                      <Ionicons name="checkmark-circle" size={20} color={colors.completed} />
                      <Text style={styles.proFeatureText}>Custom snooze presets</Text>
                    </View>
                    <View style={styles.proFeature}>
                      <Ionicons name="checkmark-circle" size={20} color={colors.completed} />
                      <Text style={styles.proFeatureText}>Advanced recurrence rules</Text>
                    </View>
                    <View style={styles.proFeature}>
                      <Ionicons name="checkmark-circle" size={20} color={colors.completed} />
                      <Text style={styles.proFeatureText}>Unlimited devices</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.manageButton}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      manageSubscription();
                    }}
                  >
                    <Ionicons name="settings-outline" size={20} color={colors.accent} />
                    <Text style={styles.manageButtonText}>Manage Subscription</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              /* Free User Upgrade Card */
              <View style={styles.upgradeCard}>
                <View style={styles.upgradeHeader}>
                  <View style={[styles.upgradeIconContainer, { backgroundColor: colors.background }]}>
                    <Ionicons name="star" size={32} color={colors.proGold} />
                  </View>
                  <View style={styles.upgradeInfo}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                      <Text style={[styles.upgradeTitle, { color: colors.textPrimary }]}>Upgrade to Pro</Text>
                      <Ionicons name="star" size={16} color={colors.proGold} />
                    </View>
                    <Text style={[styles.upgradeSubtitle, { color: colors.textSecondary }]}>
                      Unlock all features
                    </Text>
                  </View>
                </View>

                <View style={[styles.divider, { marginVertical: spacing.md, marginLeft: 0 }]} />

                <View style={styles.upgradeFeaturesList}>
                  <View style={styles.upgradeFeature}>
                    <Ionicons name="time" size={18} color={colors.accent} />
                    <Text style={styles.upgradeFeatureText}>Custom snooze presets</Text>
                  </View>
                  <View style={styles.upgradeFeature}>
                    <Ionicons name="repeat" size={18} color={colors.accent} />
                    <Text style={styles.upgradeFeatureText}>Advanced recurrence rules</Text>
                  </View>
                  <View style={styles.upgradeFeature}>
                    <Ionicons name="phone-portrait" size={18} color={colors.accent} />
                    <Text style={styles.upgradeFeatureText}>Unlimited devices</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.upgradeButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setPaywallVisible(true);
                  }}
                >
                  <Ionicons name="star" size={20} color="#FFFFFF" />
                  <Text style={styles.upgradeButtonText}>Upgrade to Pro $4.99/mo</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Account</Text>

          {isGuest ? (
            /* Guest Mode Card */
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <View style={styles.guestModeCard}>
                <View style={styles.guestHeader}>
                  <View style={styles.guestIconContainer}>
                    <Ionicons name="person-outline" size={32} color={colors.accent} />
                  </View>
                  <View style={styles.guestInfo}>
                    <Text style={styles.guestModeTitle}>Guest Mode</Text>
                    <Text style={styles.guestModeSubtitle}>Your data is stored locally</Text>
                  </View>
                </View>

                <View style={[styles.divider, { marginVertical: spacing.md, marginLeft: 0 }]} />

                <View style={styles.guestFeaturesList}>
                  <View style={styles.guestFeature}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.completed} />
                    <Text style={styles.guestFeatureText}>Full app functionality</Text>
                  </View>
                  <View style={styles.guestFeature}>
                    <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
                    <Text style={styles.guestFeatureText}>No cloud sync</Text>
                  </View>
                  <View style={styles.guestFeature}>
                    <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
                    <Text style={styles.guestFeatureText}>No cross-device access</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.upgradeButton}
                  onPress={handleExitGuestMode}
                >
                  <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.upgradeButtonText}>Create Account to Sync</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* Authenticated User Card */
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <View style={styles.settingRow}>
                <View style={styles.iconContainer}>
                  <Ionicons name="person" size={20} color={colors.accent} />
                </View>
                <View style={styles.settingContent}>
                  <Text style={styles.settingLabel}>Email</Text>
                  <Text style={styles.settingValue}>{authUser?.email}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.settingRow}>
                <View style={styles.iconContainer}>
                  <Ionicons name="sync" size={20} color={colors.accent} />
                </View>
                <View style={styles.settingContent}>
                  <Text style={styles.settingLabel}>Last Sync</Text>
                  <Text style={styles.settingValue}>
                    {userProfile?.last_sync_at
                      ? formatLastSync(userProfile.last_sync_at)
                      : 'Never'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Devices Section - Only for authenticated users */}
        {!isGuest && devices.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Devices</Text>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              {devices.map((device, index) => {
                const isCurrentDevice = device.device_token === currentDeviceToken;

                return (
                  <View key={device.id}>
                    <View style={styles.deviceRow}>
                      <View style={styles.iconContainer}>
                        <Ionicons
                          name={
                            device.device_type === 'ios'
                              ? 'phone-portrait'
                              : device.device_type === 'android'
                              ? 'phone-portrait'
                              : 'desktop'
                          }
                          size={20}
                          color={isCurrentDevice ? colors.accent : colors.textSecondary}
                        />
                      </View>
                      <View style={styles.deviceContent}>
                        <View style={styles.deviceHeaderRow}>
                          <Text style={styles.deviceName}>
                            {device.device_name}
                            {isCurrentDevice && (
                              <Text style={styles.currentDeviceBadge}> (This device)</Text>
                            )}
                          </Text>
                        </View>
                        <Text style={styles.deviceTime}>
                          {formatLastActive(device.last_active_at)}
                        </Text>
                      </View>
                      {!isCurrentDevice && (
                        <TouchableOpacity
                          style={styles.removeDeviceButton}
                          onPress={() => handleRemoveDevice(device)}
                        >
                          <Ionicons name="trash-outline" size={18} color={colors.overdue} />
                        </TouchableOpacity>
                      )}
                    </View>
                    {index < devices.length - 1 && <View style={styles.divider} />}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* General Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>General</Text>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <TouchableOpacity style={styles.settingRow}>
              <View style={styles.iconContainer}>
                <Ionicons name="notifications" size={20} color={colors.accent} />
              </View>
              <View style={styles.settingContent}>
                <Text style={styles.settingLabel}>Notifications</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity style={styles.settingRow} onPress={handleThemeToggle}>
              <View style={[styles.iconContainer, { backgroundColor: colors.background }]}>
                <Ionicons
                  name={isDark ? 'moon' : 'sunny'}
                  size={20}
                  color={colors.accent}
                />
              </View>
              <View style={styles.settingContent}>
                <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Theme</Text>
                <Text style={[styles.settingValue, { color: colors.textSecondary }]}>
                  {getThemeLabel()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>About</Text>

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.aboutContent}>
              <Text style={styles.aboutLogo}>REMINDR</Text>
              <Text style={styles.aboutTagline}>Your life, synced.</Text>
              <View style={[styles.divider, { marginVertical: spacing.md, marginLeft: 0 }]} />
              <Text style={styles.aboutText}>
                Built for Shipyard: Creator Contest with Sam Beckman.{'\n'}
                Your life, synced.
              </Text>
              <Text style={styles.aboutVersion}>Version 1.0.0</Text>
            </View>
          </View>
        </View>

        {/* Sign Out / Exit Guest Button */}
        {!isGuest && (
          <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <ProPaywall
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    height: 80,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: fontWeight.bold,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
  },
  proBadgeText: {
    color: '#FFFFFF',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  card: {
    
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.sm,
    
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  settingContent: {
    flex: 1,
  },
  settingLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    
    marginBottom: 2,
  },
  settingValue: {
    fontSize: fontSize.sm,
    
  },
  divider: {
    height: 1,
    
    marginLeft: spacing.md + 32 + spacing.md,
  },
  aboutContent: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  aboutLogo: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    
    letterSpacing: -0.5,
  },
  aboutTagline: {
    fontSize: fontSize.md,
    
    marginTop: spacing.xs,
  },
  aboutText: {
    fontSize: fontSize.sm,
    
    textAlign: 'center',
    lineHeight: 20,
  },
  aboutVersion: {
    fontSize: fontSize.xs,
    
    marginTop: spacing.xs,
  },
  signOutButton: {
    
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.card,
  },
  signOutText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    
  },
  guestModeCard: {
    padding: spacing.md,
  },
  guestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  guestIconContainer: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  guestInfo: {
    flex: 1,
  },
  guestModeTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    
    marginBottom: 2,
  },
  guestModeSubtitle: {
    fontSize: fontSize.sm,
    
  },
  guestFeaturesList: {
    marginBottom: spacing.md,
  },
  guestFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  guestFeatureText: {
    fontSize: fontSize.sm,
    
    marginLeft: spacing.sm,
  },
  upgradeButton: {
    
    borderRadius: borderRadius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    ...shadows.card,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  proCard: {
    padding: spacing.md,
  },
  proHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  proIconContainer: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  proInfo: {
    flex: 1,
  },
  proTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    
    marginBottom: 2,
  },
  proSubtitle: {
    fontSize: fontSize.sm,
    
  },
  proFeaturesList: {
    marginBottom: spacing.md,
  },
  proFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  proFeatureText: {
    fontSize: fontSize.sm,
    
    marginLeft: spacing.sm,
  },
  manageButton: {
    
    borderRadius: borderRadius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  manageButtonText: {
    
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  upgradeCard: {
    padding: spacing.md,
  },
  upgradeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  upgradeIconContainer: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  upgradeInfo: {
    flex: 1,
  },
  upgradeTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    
    marginBottom: 2,
  },
  upgradeSubtitle: {
    fontSize: fontSize.sm,
    
  },
  upgradeFeaturesList: {
    marginBottom: spacing.md,
  },
  upgradeFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  upgradeFeatureText: {
    fontSize: fontSize.sm,
    
    marginLeft: spacing.sm,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  deviceContent: {
    flex: 1,
  },
  deviceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  deviceName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    
  },
  currentDeviceBadge: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    
  },
  deviceTime: {
    fontSize: fontSize.sm,
    
  },
  removeDeviceButton: {
    padding: spacing.sm,
  },
});
