/**
 * EmptyState.js
 * Componente reutilizable de estado vacío con animaciones premium.
 * Usa Animated nativo de react-native (sin Reanimated).
 */
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";

const EmptyState = ({
  icon = 'cube-outline',
  title = 'Nada por aquí',
  subtitle = '',
  ctaLabel,
  onCta,
  iconColor,
  iconBg,
}) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const containerOpacity = useRef(new Animated.Value(0)).current;
  const containerY = useRef(new Animated.Value(28)).current;
  const iconScale = useRef(new Animated.Value(1)).current;
  const haloScale = useRef(new Animated.Value(1)).current;
  const haloOpacity = useRef(new Animated.Value(0.4)).current;
  const btnScale = useRef(new Animated.Value(0.8)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(containerY, {
        toValue: 0,
        duration: 450,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();

    const iconLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(iconScale, {
          toValue: 1.1,
          duration: 1600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
          delay: 400,
        }),
        Animated.timing(iconScale, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    iconLoop.start();

    const haloScaleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(haloScale, {
          toValue: 1.22,
          duration: 1600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
          delay: 400,
        }),
        Animated.timing(haloScale, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    haloScaleLoop.start();

    const haloOpacityLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(haloOpacity, {
          toValue: 0.7,
          duration: 1600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
          delay: 400,
        }),
        Animated.timing(haloOpacity, {
          toValue: 0.3,
          duration: 1600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    haloOpacityLoop.start();

    Animated.sequence([
      Animated.delay(380),
      Animated.parallel([
        Animated.timing(btnOpacity, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(btnScale, {
            toValue: 1.08,
            duration: 240,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(btnScale, {
            toValue: 1,
            duration: 160,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    return () => {
      iconLoop.stop();
      haloScaleLoop.stop();
      haloOpacityLoop.stop();
    };
  }, []);

  const resolvedIconColor = iconColor || colors.primary;
  const resolvedIconBg = iconBg || `${colors.primary}20`;

  return (
    <Animated.View style={[styles.wrapper, { opacity: containerOpacity, transform: [{ translateY: containerY }] }]}>
      <View style={styles.iconArea}>
        <Animated.View
          style={[
            styles.halo,
            { backgroundColor: resolvedIconBg, opacity: haloOpacity, transform: [{ scale: haloScale }] },
          ]}
        />
        <Animated.View
          style={[
            styles.iconCircle,
            { backgroundColor: resolvedIconBg, transform: [{ scale: iconScale }] },
          ]}
        >
          <Ionicons name={icon} size={42} color={resolvedIconColor} />
        </Animated.View>
      </View>

      <Text style={styles.title}>{title}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}

      {!!ctaLabel && !!onCta && (
        <Animated.View style={{ opacity: btnOpacity, transform: [{ scale: btnScale }] }}>
          <TouchableOpacity
            style={[styles.cta, { backgroundColor: resolvedIconColor }]}
            onPress={onCta}
            activeOpacity={0.82}
          >
            <Text style={styles.ctaText}>{ctaLabel}</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </Animated.View>
  );
};

const getStyles = colors => StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  iconArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
    width: 120,
    height: 120,
  },
  halo: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  cta: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 100,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  ctaText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 0.2,
  },
});

export default EmptyState;
