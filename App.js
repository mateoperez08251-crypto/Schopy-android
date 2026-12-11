import 'react-native-gesture-handler';
import React, { useEffect, useCallback } from 'react';
import { Platform, View, Text, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  DMSans_800ExtraBold,
} from '@expo-google-fonts/dm-sans';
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

function installGlobalFontPatch() {
  if (Platform.OS === 'web' || Text.__schopyFontPatched) return;
  Text.__schopyFontPatched = true;

  const weightToFont = (w) => {
    const key = String(w || '400');
    if (key === '800' || key === '900' || key === 'heavy' || key === 'black') return 'DMSans_800ExtraBold';
    if (key === '700' || key === 'bold') return 'DMSans_700Bold';
    if (key === '600' || key === 'semibold') return 'DMSans_600SemiBold';
    if (key === '500' || key === 'medium') return 'DMSans_500Medium';
    return 'DMSans_400Regular';
  };

  const objFontCache = new WeakMap();
  const primFontCache = new Map();

  const resolveFontForStyle = (rawStyle) => {
    const isCacheableObj =
      rawStyle != null && typeof rawStyle === 'object' && !Array.isArray(rawStyle);
    const isCacheablePrim = typeof rawStyle === 'number' || typeof rawStyle === 'string';
    if (isCacheableObj) {
      const cached = objFontCache.get(rawStyle);
      if (cached !== undefined) return cached;
    } else if (isCacheablePrim && primFontCache.has(rawStyle)) {
      return primFontCache.get(rawStyle);
    }

    const flat = StyleSheet.flatten(rawStyle) || {};
    let resolved;
    if (
      flat.fontFamily &&
      (flat.fontFamily.startsWith('DMSans') || !flat.fontFamily.startsWith('Inter'))
    ) {
      resolved = 'SKIP';
    } else {
      resolved = weightToFont(flat.fontWeight);
    }

    if (isCacheableObj) {
      objFontCache.set(rawStyle, resolved);
    } else if (isCacheablePrim && primFontCache.size < 256) {
      primFontCache.set(rawStyle, resolved);
    }
    return resolved;
  };

  const oldTextRender = Text.render;
  if (oldTextRender) {
    Text.render = function (...args) {
      const origin = oldTextRender.call(this, ...args);
      if (!origin) return origin;
      const rawStyle = origin.props?.style;
      const resolved = resolveFontForStyle(rawStyle);
      if (resolved === 'SKIP') {
        return origin;
      }
      return React.cloneElement(origin, {
        style: rawStyle ? [rawStyle, { fontFamily: resolved }] : { fontFamily: resolved },
      });
    };
  } else if (Text.defaultProps == null) {
    Text.defaultProps = {};
    Text.defaultProps.style = { fontFamily: 'DMSans_400Regular' };
  } else {
    Text.defaultProps.style = { fontFamily: 'DMSans_400Regular', ...Text.defaultProps.style };
  }
}

installGlobalFontPatch();

export default function App() {
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
  });

  const subscribeProducts = useStore((s) => s.subscribeProducts);
  const unsubscribeProducts = useStore((s) => s.unsubscribeProducts);
  const darkMode = useStore((s) => s.darkMode);

  useEffect(() => {
    subscribeProducts();

    // Diferir inicialización no crítica de push notifications para después del primer renderizado
    const pushTimer = setTimeout(() => {
      registerForPushNotificationsAsync().catch(() => {});
    }, Platform.OS === 'web' ? 1200 : 500);

    return () => {
      clearTimeout(pushTimer);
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
