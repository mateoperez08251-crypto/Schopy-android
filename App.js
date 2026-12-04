import 'react-native-gesture-handler';
import React, { useEffect, useCallback } from 'react';
import { Platform, View, Text, InteractionManager } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';

import AppNavigator from './src/navigation/AppNavigator';
import { ToastProvider } from './src/components/Toast';
import ErrorBoundary from './src/components/ErrorBoundary';
import CookieConsentBanner from './src/components/CookieConsentBanner';
import { useStore } from './src/store/useStore';
import { ThemeProvider } from './src/theme/ThemeProvider';
import { registerForPushNotificationsAsync } from './src/utils/notifications';
import NoInternetScreen from './src/components/NoInternetScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const subscribeProducts = useStore((s) => s.subscribeProducts);
  const unsubscribeProducts = useStore((s) => s.unsubscribeProducts);
  const darkMode = useStore((s) => s.darkMode);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      const oldTextRender = Text.render;
      if (oldTextRender) {
        Text.render = function (...args) {
          const origin = oldTextRender.call(this, ...args);
          return React.cloneElement(origin, {
            style: [{ fontFamily: 'Inter_400Regular' }, origin.props.style],
          });
        };
      } else if (Text.defaultProps == null) {
        Text.defaultProps = {};
        Text.defaultProps.style = { fontFamily: 'Inter_400Regular' };
      } else {
        Text.defaultProps.style = { fontFamily: 'Inter_400Regular', ...Text.defaultProps.style };
      }
    }

    subscribeProducts();

    // Diferir inicialización no crítica de push notifications para después del primer renderizado
    let pushTimer = null;
    const interactionTask = InteractionManager.runAfterInteractions(() => {
      pushTimer = setTimeout(() => {
        registerForPushNotificationsAsync().catch(() => {});
      }, Platform.OS === 'web' ? 1200 : 300);
    });

    return () => {
      interactionTask?.cancel?.();
      if (pushTimer) clearTimeout(pushTimer);
      unsubscribeProducts();
    };
  }, [subscribeProducts, unsubscribeProducts]);

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ErrorBoundary>
            <ToastProvider>
              <StatusBar style={darkMode ? 'light' : 'dark'} />
              <AppNavigator />
              <CookieConsentBanner />
              <NoInternetScreen />
            </ToastProvider>
          </ErrorBoundary>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
