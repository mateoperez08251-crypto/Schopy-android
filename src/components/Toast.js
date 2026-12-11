import React, { useState, useCallback, useRef, useEffect, createContext, useContext, useMemo } from 'react';
import { View, Text, Animated, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from "../theme/ThemeProvider";
import { radius, spacing } from '../theme/spacing';

const ToastContext = createContext(null);

const ICONS = {
  success: 'checkmark-circle',
  error: 'alert-circle',
  info: 'information-circle',
  cart: 'bag-handle',
  heart: 'heart',
};

export const ToastProvider = ({ children }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = useMemo(() => getStyles(colors), [colors]);

  const paletteMap = useMemo(
    () => ({
      success: { bg: colors.successSoft, text: colors.success, icon: colors.success },
      error: { bg: colors.dangerSoft, text: colors.dangerStrong, icon: colors.dangerStrong },
      info: { bg: colors.primarySoft, text: colors.primary, icon: colors.primary },
      cart: { bg: colors.primarySoft, text: colors.primary, icon: colors.primary },
      heart: { bg: colors.dangerSoft, text: colors.dangerStrong, icon: colors.dangerStrong },
    }),
    [colors]
  );

  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState(null);
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  const show = useCallback((message, type = 'info', duration = 2500) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, type });
    translateY.setValue(-80);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, friction: 8, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
    timerRef.current = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, { toValue: -80, duration: 250, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => setToast(null));
    }, duration);
  }, [translateY, opacity]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const theme = toast ? (paletteMap[toast.type] || paletteMap.info) : paletteMap.info;
  const icon = toast ? (ICONS[toast.type] || ICONS.info) : ICONS.info;

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.container,
            { top: insets.top + 10, backgroundColor: theme.bg },
            { transform: [{ translateY }], opacity },
          ]}
        >
          <Ionicons name={icon} size={20} color={theme.icon} />
          <Text style={[styles.message, { color: theme.text }]}>{toast.message}</Text>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const show = useContext(ToastContext);
  if (!show) {
    // Fallback noop for components rendered outside provider.
    return () => {};
  }
  return show;
};

const getStyles = colors => StyleSheet.create({
  container: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderRadius: radius.card,
    gap: spacing.sm,
    shadowColor: colors.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    zIndex: 9999,
  },
  message: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
