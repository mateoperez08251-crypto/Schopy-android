import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Easing } from 'react-native';
import { useTheme } from "../theme/ThemeProvider";

const MESSAGES = [
  '🛡️ Garantía 100% Asegurada',
  '💳 Compras Seguras y Cifradas',
  '🚀 Entrega Rápida en La Vega',
];

const ROTATE_MS = 3500;
const FADE_MS = 320;

const MicroBanner = ({ messages = MESSAGES, intervalMs = ROTATE_MS }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const [idx, setIdx] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const id = setInterval(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: FADE_MS,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -6,
          duration: FADE_MS,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIdx((i) => (i + 1) % messages.length);
        translateY.setValue(6);
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: FADE_MS,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: FADE_MS,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [messages.length, intervalMs, opacity, translateY]);

  return (
    <Animated.View style={styles.wrap}>
      <Animated.Text
        style={[styles.text, { opacity, transform: [{ translateY }] }]}
        numberOfLines={1}
      >
        {messages[idx]}
      </Animated.Text>
    </Animated.View>
  );
};

const getStyles = colors => StyleSheet.create({
  wrap: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  text: {
    color: '#fff',
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

export default MicroBanner;
