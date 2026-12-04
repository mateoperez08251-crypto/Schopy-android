import React, { Suspense, lazy, useCallback } from 'react';
import { View, ActivityIndicator, Linking } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSessionManager } from '../middleware/sessionManager';
import BottomNav from '../components/BottomNav';
import { SkeletonScreenFallback } from '../components/Skeleton';
import { useStore } from '../store/useStore';
import { isSafeIncomingDeepLink, sanitizeRouteId } from '../utils/safeLinking';

// Pantallas críticas de arranque cargadas al instante
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';

// Code-splitting por página / ruta para reducir bundle inicial de JavaScript
const ShoppingScreen = lazy(() => import('../screens/ShoppingScreen'));
const WishlistScreen = lazy(() => import('../screens/WishlistScreen'));
const AccountScreen = lazy(() => import('../screens/AccountScreen'));
const DetailScreen = lazy(() => import('../screens/DetailScreen'));
const CartScreen = lazy(() => import('../screens/CartScreen'));
const OrdersScreen = lazy(() => import('../screens/OrdersScreen'));
const ConfigScreen = lazy(() => import('../screens/ConfigScreen'));
const SupportScreen = lazy(() => import('../screens/SupportScreen'));
const SupportChatScreen = lazy(() => import('../screens/SupportChatScreen'));
const TicketsScreen = lazy(() => import('../screens/TicketsScreen'));
const RegisterScreen = lazy(() => import('../screens/RegisterScreen'));
const ProfileSettingsScreen = lazy(() => import('../screens/ProfileSettingsScreen'));
const AddressesScreen = lazy(() => import('../screens/AddressesScreen'));
const NotificationsSettingsScreen = lazy(() => import('../screens/NotificationsSettingsScreen'));
const NotificationsScreen = lazy(() => import('../screens/NotificationsScreen'));
const SearchScreen = lazy(() => import('../screens/SearchScreen'));
const SecuritySettingsScreen = lazy(() => import('../screens/SecuritySettingsScreen'));
const LanguageCurrencyScreen = lazy(() => import('../screens/LanguageCurrencyScreen'));
const CheckoutScreen = lazy(() => import('../screens/CheckoutScreen'));
const TermsScreen = lazy(() => import('../screens/TermsScreen'));
const PrivacyPolicyScreen = lazy(() => import('../screens/PrivacyPolicyScreen'));
const CouponsScreen = lazy(() => import('../screens/CouponsScreen'));
const ForgotPasswordScreen = lazy(() => import('../screens/ForgotPasswordScreen'));
const OrderConfirmationScreen = lazy(() => import('../screens/OrderConfirmationScreen'));
const OrderDetailScreen = lazy(() => import('../screens/OrderDetailScreen'));
const GuaranteePolicyScreen = lazy(() => import('../screens/GuaranteePolicyScreen'));
const PoliciesScreen = lazy(() => import('../screens/PoliciesScreen'));
const StoreProfileScreen = lazy(() => import('../screens/StoreProfileScreen'));
const VendorChatScreen = lazy(() => import('../screens/VendorChatScreen'));
const MySizesScreen = lazy(() => import('../screens/MySizesScreen'));
const SearchResultsScreen = lazy(() => import('../screens/SearchResultsScreen'));
const FollowedStoresScreen = lazy(() => import('../screens/FollowedStoresScreen'));
const MyReviewsScreen = lazy(() => import('../screens/MyReviewsScreen'));
const ReturnRequestScreen = lazy(() => import('../screens/ReturnRequestScreen'));
const CancelRequestScreen = lazy(() => import('../screens/CancelRequestScreen'));
const FlashSalesScreen = lazy(() => import('../screens/FlashSalesScreen'));
const AdminAIChatScreen = lazy(() => import('../screens/AdminAIChatScreen'));

const withSuspense = (LazyComp) => (props) => (
  <Suspense fallback={<SkeletonScreenFallback />}>
    <LazyComp {...props} />
  </Suspense>
);

const LazyShopping = withSuspense(ShoppingScreen);
const LazyCart = withSuspense(CartScreen);
const LazyOrders = withSuspense(OrdersScreen);
const LazyAccount = withSuspense(AccountScreen);
const LazyDetail = withSuspense(DetailScreen);
const LazyCheckout = withSuspense(CheckoutScreen);
const LazyOrderConfirmation = withSuspense(OrderConfirmationScreen);
const LazyTerms = withSuspense(TermsScreen);
const LazyPrivacyPolicy = withSuspense(PrivacyPolicyScreen);
const LazyCoupons = withSuspense(CouponsScreen);
const LazyWishlist = withSuspense(WishlistScreen);
const LazyConfig = withSuspense(ConfigScreen);
const LazyReturnRequest = withSuspense(ReturnRequestScreen);
const LazyCancelRequest = withSuspense(CancelRequestScreen);
const LazyFlashSales = withSuspense(FlashSalesScreen);
const LazyProfileSettings = withSuspense(ProfileSettingsScreen);
const LazyAddresses = withSuspense(AddressesScreen);
const LazySearch = withSuspense(SearchScreen);
const LazySupportChat = withSuspense(SupportChatScreen);
const LazyTickets = withSuspense(TicketsScreen);
const LazyNotifications = withSuspense(NotificationsScreen);
const LazyNotificationsSettings = withSuspense(NotificationsSettingsScreen);
const LazySecuritySettings = withSuspense(SecuritySettingsScreen);
const LazyLanguageCurrency = withSuspense(LanguageCurrencyScreen);
const LazySupport = withSuspense(SupportScreen);
const LazyOrderDetail = withSuspense(OrderDetailScreen);
const LazyGuaranteePolicy = withSuspense(GuaranteePolicyScreen);
const LazyPolicies = withSuspense(PoliciesScreen);
const LazyStoreProfile = withSuspense(StoreProfileScreen);
const LazyVendorChat = withSuspense(VendorChatScreen);
const LazyMySizes = withSuspense(MySizesScreen);
const LazyFollowedStores = withSuspense(FollowedStoresScreen);
const LazyMyReviews = withSuspense(MyReviewsScreen);
const LazySearchResults = withSuspense(SearchResultsScreen);
const LazyRegister = withSuspense(RegisterScreen);
const LazyForgotPassword = withSuspense(ForgotPasswordScreen);
const LazyAdminAIChat = withSuspense(AdminAIChatScreen);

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
    <Tab.Screen name="Shopping" component={LazyShopping} />
    <Tab.Screen name="Cart" component={LazyCart} />
    <Tab.Screen name="Orders" component={LazyOrders} />
    <Tab.Screen name="Account" component={LazyAccount} />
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
            <Stack.Screen name="Detail" component={LazyDetail} />
            <Stack.Screen name="Cart" component={LazyCart} />
            <Stack.Screen name="Checkout" component={LazyCheckout} />
            <Stack.Screen
              name="OrderConfirmation"
              component={LazyOrderConfirmation}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen name="Terms" component={LazyTerms} />
            <Stack.Screen name="PrivacyPolicy" component={LazyPrivacyPolicy} />
            <Stack.Screen name="Coupons" component={LazyCoupons} />
            <Stack.Screen name="Wishlist" component={LazyWishlist} />
            <Stack.Screen name="Config" component={LazyConfig} />
            <Stack.Screen name="ReturnRequestScreen" component={LazyReturnRequest} />
            <Stack.Screen name="CancelRequestScreen" component={LazyCancelRequest} />
            <Stack.Screen name="FlashSalesScreen" component={LazyFlashSales} />
            <Stack.Screen
              name="ProfileSettings"
              component={LazyProfileSettings}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Addresses"
              component={LazyAddresses}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Search"
              component={LazySearch}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen
              name="SupportChat"
              component={LazySupportChat}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Tickets"
              component={LazyTickets}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Notifications"
              component={LazyNotifications}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="NotificationsSettings"
              component={LazyNotificationsSettings}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="SecuritySettings"
              component={LazySecuritySettings}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="LanguageCurrency"
              component={LazyLanguageCurrency}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen name="Support" component={LazySupport} />
            <Stack.Screen
              name="OrderDetail"
              component={LazyOrderDetail}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="GuaranteePolicy"
              component={LazyGuaranteePolicy}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="Policies"
              component={LazyPolicies}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="StoreProfile"
              component={LazyStoreProfile}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="VendorChat"
              component={LazyVendorChat}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="MySizes"
              component={LazyMySizes}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="FollowedStores"
              component={LazyFollowedStores}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="MyReviews"
              component={LazyMyReviews}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="SearchResults"
              component={LazySearchResults}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="AdminAIChat" component={LazyAdminAIChat} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={LazyRegister} />
            <Stack.Screen
              name="ForgotPassword"
              component={LazyForgotPassword}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen name="Terms" component={LazyTerms} />
            <Stack.Screen name="PrivacyPolicy" component={LazyPrivacyPolicy} />
            <Stack.Screen name="GuaranteePolicy" component={LazyGuaranteePolicy} />
            <Stack.Screen name="Policies" component={LazyPolicies} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
