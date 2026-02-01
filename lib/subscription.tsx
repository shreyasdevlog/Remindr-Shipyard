import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import Purchases, { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';

interface SubscriptionContextType {
  isPro: boolean;
  proExpiryDate: Date | null;
  isLoading: boolean;
  offerings: PurchasesPackage[];
  purchasePackage: (pkg: PurchasesPackage) => Promise<boolean>;
  restorePurchases: () => Promise<boolean>;
  manageSubscription: () => void;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription must be used within SubscriptionProvider');
  }
  return context;
}

interface SubscriptionProviderProps {
  children: ReactNode;
}

export function SubscriptionProvider({ children }: SubscriptionProviderProps) {
  const [isPro, setIsPro] = useState(false);
  const [proExpiryDate, setProExpiryDate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [offerings, setOfferings] = useState<PurchasesPackage[]>([]);

  useEffect(() => {
    initializeRevenueCat();
  }, []);

  const initializeRevenueCat = async () => {
    try {
      const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY;

      if (!apiKey) {
        console.warn('RevenueCat API key not configured. Pro features will be disabled.');
        setIsLoading(false);
        return;
      }

      // Configure RevenueCat
      await Purchases.configure({ apiKey });

      // Check initial entitlement status
      await checkSubscriptionStatus();

      // Fetch available offerings
      await fetchOfferings();

      // Listen for customer info updates
      Purchases.addCustomerInfoUpdateListener(async (customerInfo: CustomerInfo) => {
        updateSubscriptionStatus(customerInfo);
      });
    } catch (error) {
      console.error('Error initializing RevenueCat:', error);
      setIsLoading(false);
    }
  };

  const checkSubscriptionStatus = async () => {
    try {
      const customerInfo = await Purchases.getCustomerInfo();
      updateSubscriptionStatus(customerInfo);
    } catch (error) {
      console.error('Error checking subscription status:', error);
      setIsPro(false);
      setProExpiryDate(null);
    } finally {
      setIsLoading(false);
    }
  };

  const updateSubscriptionStatus = (customerInfo: CustomerInfo) => {
    // Check for 'REMINDR-Shipyard Pro' entitlement
    const proEntitlement = customerInfo.entitlements.active['REMINDR-Shipyard Pro'];

    if (proEntitlement) {
      setIsPro(true);

      // Get expiry date if available
      const expiryDateStr = proEntitlement.expirationDate;
      if (expiryDateStr) {
        setProExpiryDate(new Date(expiryDateStr));
      } else {
        setProExpiryDate(null); // Lifetime or non-expiring
      }
    } else {
      setIsPro(false);
      setProExpiryDate(null);
    }
  };

  const fetchOfferings = async () => {
    try {
      const offerings = await Purchases.getOfferings();

      if (offerings.current?.availablePackages) {
        setOfferings(offerings.current.availablePackages);
      }
    } catch (error) {
      console.error('Error fetching offerings:', error);
    }
  };

  const purchasePackage = async (pkg: PurchasesPackage): Promise<boolean> => {
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);

      // Update subscription status
      updateSubscriptionStatus(customerInfo);

      // Success haptic
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      return customerInfo.entitlements.active['REMINDR-Shipyard Pro'] !== undefined;
    } catch (error: any) {
      if (!error.userCancelled) {
        console.error('Purchase error:', error);
        Alert.alert('Purchase Failed', 'Unable to complete purchase. Please try again.');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      return false;
    }
  };

  const restorePurchases = async (): Promise<boolean> => {
    try {
      const customerInfo = await Purchases.restorePurchases();

      // Update subscription status
      updateSubscriptionStatus(customerInfo);

      const hasActivePro = customerInfo.entitlements.active['REMINDR-Shipyard Pro'] !== undefined;

      if (hasActivePro) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Success', 'Your purchases have been restored!');
      } else {
        Alert.alert('No Purchases Found', 'We couldn\'t find any purchases to restore.');
      }

      return hasActivePro;
    } catch (error) {
      console.error('Restore purchases error:', error);
      Alert.alert('Restore Failed', 'Unable to restore purchases. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return false;
    }
  };

  const manageSubscription = async () => {
    try {
      await Purchases.showManageSubscriptions();
    } catch (error) {
      console.error('Error showing manage subscriptions:', error);
      Alert.alert('Error', 'Unable to open subscription management.');
    }
  };

  return (
    <SubscriptionContext.Provider
      value={{
        isPro,
        proExpiryDate,
        isLoading,
        offerings,
        purchasePackage,
        restorePurchases,
        manageSubscription,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}
