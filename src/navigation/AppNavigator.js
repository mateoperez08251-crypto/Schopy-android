import React, { useCallback } from 'react';
import { View, ActivityIndicator, Linking } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSessionManager } from '../middleware/sessionManager';
import BottomNav from '../components/BottomNav';
import { useStore } from '../store/useStore';
import { isSafeIncomingDeepLink, sanitizeRouteId } from '../utils/safeLinking';

// Pantallas críticas y secundarias importadas directamente para navegación instantánea
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import ShoppingScreen from '../screens/ShoppingScreen';
import WishlistScreen from '../screens/WishlistScreen';
import AccountScreen from '../screens/AccountScreen';
import DetailScreen from '../screens/DetailScreen';
import CartScreen from '../screens/CartScreen';
import OrdersScreen from '../screens/OrdersScreen';
import ConfigScreen from '../screens/ConfigScreen';
import SupportScreen from '../screens/SupportScreen';
import SupportChatScreen from '../screens/SupportChatScreen';
import TicketsScreen from '../screens/TicketsScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ProfileSettingsScreen from '../screens/ProfileSettingsScreen';
import AddressesScreen from '../screens/AddressesScreen';
import NotificationsSettingsScreen from '../screens/NotificationsSettingsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SearchScreen from '../screens/SearchScreen';
import SecuritySettingsScreen from '../screens/SecuritySettingsScreen';
import LanguageCurrencyScreen from '../screens/LanguageCurrencyScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import TermsScreen from '../screens/TermsScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import CouponsScreen from '../screens/CouponsScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import OrderConfirmationScreen from '../screens/OrderConfirmationScreen';
import OrderDetailScreen from '../screens/OrderDetailScreen';
import GuaranteePolicyScreen from '../screens/GuaranteePolicyScreen';
import PoliciesScreen from '../screens/PoliciesScreen';
import StoreProfileScreen from '../screens/StoreProfileScreen';
import VendorChatScreen from '../screens/VendorChatScreen';
import MySizesScreen from '../screens/MySizesScreen';
import SearchResultsScreen from '../screens/SearchResultsScreen';
import FollowedStoresScreen from '../screens/FollowedStoresScreen';
import MyReviewsScreen from '../screens/MyReviewsScreen';
import ReturnRequestScreen from '../screens/ReturnRequestScreen';
import CancelRequestScreen from '../screens/CancelRequestScreen';
import FlashSalesScreen from '../screens/FlashSalesScreen';
import PaymentMethodsScreen from '../screens/PaymentMethodsScreen';
import PointsRedeemScreen from '../screens/PointsRedeemScreen';
import RecentlyViewedScreen from '../screens/RecentlyViewedScreen';
import CameraSearchScreen from '../screens/CameraSearchScreen';
import AdminAIChatScreen from '../screens/AdminAIChatScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const LINKING_CONFIG = {
  prefixes: ['schopy://', 'https://schopy.app', 'https://www.schopy.app'],
  async getInitialURL() {
    const url = await Linking.getInitialURL();
    return url && isSafeIncomingDeepLink(url) ? url : null;
  },
  subscribe(listener) {
    const sub = Linking.addEventListener('url', ({ url }) => {
      if (isSafeIncomingDeepLink(url)) listener(url);
    });
    return () => sub.remove();
  },
  config: {
    screens: {
      Terms: 'terminos',
      PrivacyPolicy: 'privacidad',
      GuaranteePolicy: 'reembolsos',
      Detail: {
        path: 'producto/:id',
        parse: { id: (id) => sanitizeRouteId(id) },
      },
      StoreProfile: {
        path: 'tienda/:sellerId',
        parse: { sellerId: (id) => sanitizeRouteId(id) },
      },
      // AdminAIChat intencionalmente excluida de rutas deep-link externas
    },
  },
};

const Tabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      lazy: true,
      tabBarStyle: {
        position: 'absolute',
        backgroundColor: 'transparent',
        borderTopWidth: 0,
        elevation: 0,
        height: 0,
      },
    }}
    tabBar={(props) => <BottomNav {...props} />}
  >
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="Shopping" component={ShoppingScreen} />
    <Tab.Screen name="Cart" component={CartScreen} />
    <Tab.Screen name="Orders" component={OrdersScreen} />
    <Tab.Screen name="Account" component={AccountScreen} />
  </Tab.Navigator>
);

const AppNavigator = () => {
  const authInitialized = useStore((s) => s.authInitialized);
  const isLoggedIn = useStore((s) => s.isLoggedIn);
  const loginTimestamp = useStore((s) => s.loginTimestamp ?? null);
  const logout = useStore((s) => s.logout);

  const handleSessionExpired = useCallback(async () => {
    await logout();
  }, [logout]);

  useSessionManager(handleSessionExpired, loginTimestamp);

  if (!authInitialized) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#FFFFFF',
        }}
      >
        <ActivityIndicator size="large" color="#BF4300" />
      </View>
    );
  }

  return (
    <NavigationContainer linking={LINKING_CONFIG}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isLoggedIn ? (
          <>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="Detail" component={DetailScreen} />
            <Stack.Screen name="Cart" component={CartScreen} />
            <Stack.Screen name="Checkout" component={CheckoutScreen} />
            <Stack.Screen
              name="OrderConfirmation"
              component={OrderConfirmationScreen}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen name="Terms" component={TermsScreen} />
            <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
            <Stack.Screen name="Coupons" component={CouponsScreen} />
            <Stack.Screen name="Wishlist" component={WishlistScreen} />
            <Stack.Screen name="Config" component={ConfigScreen} />
            <Stack.Screen name="ReturnRequestScreen" component={ReturnRequestScreen} />
            <Stack.Screen name="CancelRequestScreen" component={CancelRequestScreen} />
            <Stack.Screen name="FlashSalesScreen" component={FlashSalesScreen} />
            <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="PointsRedeem" component={PointsRedeemScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="RecentlyViewed" component={RecentlyViewedScreen} options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="CameraSearch" component={CameraSearchScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen
              name="ProfileSettings"
              component={ProfileSettingsScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Addresses"
              component={AddressesScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Search"
              component={SearchScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen
              name="SupportChat"
              component={SupportChatScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Tickets"
              component={TicketsScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="NotificationsSettings"
              component={NotificationsSettingsScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="SecuritySettings"
              component={SecuritySettingsScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="LanguageCurrency"
              component={LanguageCurrencyScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen name="Support" component={SupportScreen} />
            <Stack.Screen
              name="OrderDetail"
              component={OrderDetailScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="GuaranteePolicy"
              component={GuaranteePolicyScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="Policies"
              component={PoliciesScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="StoreProfile"
              component={StoreProfileScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="VendorChat"
              component={VendorChatScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="MySizes"
              component={MySizesScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="FollowedStores"
              component={FollowedStoresScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="MyReviews"
              component={MyReviewsScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="SearchResults"
              component={SearchResultsScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="AdminAIChat" component={AdminAIChatScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen name="Terms" component={TermsScreen} />
            <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
            <Stack.Screen name="GuaranteePolicy" component={GuaranteePolicyScreen} />
            <Stack.Screen name="Policies" component={PoliciesScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
