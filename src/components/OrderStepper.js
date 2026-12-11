import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing } from '../theme/spacing';
import { projectOrderLifecycle } from '../domain/orderLifecycle';

const STEPS = [
  { id: 'received', label: 'Recibido' },
  { id: 'processing', label: 'Procesando' },
  { id: 'shipping', label: 'En Camino' },
  { id: 'delivered', label: 'Entregado' },
];

const Pulse = () => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(ring, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [ring]);

  const scale = ring.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] });
  const opacity = ring.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.pulse, { transform: [{ scale }], opacity }]}
    />
  );
};

const OrderStepper = ({ status }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const currentIdx = projectOrderLifecycle({ status }).stepIndex;
  if (currentIdx == null) return null;

  return (
    <View style={styles.container}>
      <View style={styles.line}>
        <View
          style={[
            styles.lineFill,
            { width: `${(currentIdx / (STEPS.length - 1)) * 100}%` },
          ]}
        />
      </View>
      <View style={styles.stepsRow}>
        {STEPS.map((s, i) => {
          const completed = i < currentIdx;
          const current = i === currentIdx;
          return (
            <View key={s.id} style={styles.step}>
              <View style={styles.dotWrap}>
                {current && <Pulse />}
                <View
                  style={[
                    styles.dot,
                    (completed || current) && styles.dotActive,
                  ]}
                >
                  {completed && (
                    <Ionicons name="checkmark" size={10} color="#fff" />
                  )}
                </View>
              </View>
              <Text
                style={[
                  styles.label,
                  current && styles.labelCurrent,
                  completed && styles.labelDone,
                ]}
                numberOfLines={1}
              >
                {s.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const DOT_SIZE = 14;

const getStyles = colors => StyleSheet.create({
  container: { marginTop: spacing.sm, marginBottom: 4 },
  line: {
    position: 'absolute',
    top: 6,
    left: 8,
    right: 8,
    height: 2,
    backgroundColor: '#EEE',
    borderRadius: 1,
  },
  lineFill: {
    height: 2,
    backgroundColor: colors.primary,
    borderRadius: 1,
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  step: { alignItems: 'center', flex: 1 },
  dotWrap: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: colors.primary,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: '#E5E5E5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  dotActive: {
    backgroundColor: colors.primary,
  },
  label: {
    fontSize: 9.5,
    color: colors.textMuted,
    marginTop: 6,
    fontWeight: '600',
  },
  labelCurrent: { color: colors.primary, fontWeight: '800' },
  labelDone: { color: colors.text, fontWeight: '700' },
});

export default OrderStepper;
