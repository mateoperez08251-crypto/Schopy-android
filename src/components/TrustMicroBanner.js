import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Animated,
  TouchableWithoutFeedback,
  StyleSheet,
  LayoutAnimation,
  Easing,
} from 'react-native';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';


const MESSAGES = [
  '🛡️  Protección 100% Asegurada',
  '🚀  Entrega Rápida en La Vega',
];

const POLICY_TEXT =
  'Reembolso total si tu pedido llega dañado o no coincide con la descripción. Cobertura legal en RD.';

const CYCLE = 3000;
const FADE = 280;

const TrustMicroBanner = () => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const opacity = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const [idx, setIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const runCycle = () => {
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: CYCLE,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (!finished || cancelled) return;
        Animated.timing(opacity, {
          toValue: 0,
          duration: FADE,
          useNativeDriver: true,
        }).start(() => {
          if (cancelled) return;
          setIdx((i) => (i + 1) % MESSAGES.length);
          Animated.timing(opacity, {
            toValue: 1,
            duration: FADE,
            useNativeDriver: true,
          }).start(() => {
            if (!cancelled) runCycle();
          });
        });
      });
    };

    runCycle();
    return () => {
      cancelled = true;
      progress.stopAnimation();
      opacity.stopAnimation();
    };
  }, [opacity, progress]);

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 0.96,
        speed: 40,
        bounciness: 12,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        speed: 20,
        bounciness: 14,
        useNativeDriver: true,
      }),
    ]).start();

    LayoutAnimation.configureNext({
      duration: 280,
      create: { type: 'easeInEaseOut', property: 'opacity' },
      update: { type: 'spring', springDamping: 0.7 },
      delete: { type: 'easeInEaseOut', property: 'opacity' },
    });
    setExpanded((v) => !v);
  };

  const widthInterp = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <Animated.View style={[styles.wrap, { transform: [{ scale }] }]}>
        <Animated.Text style={[styles.text, { opacity }]} numberOfLines={1}>
          {MESSAGES[idx]}
        </Animated.Text>

        {expanded && (
          <View style={styles.policyRow}>
            <Text style={styles.policy}>{POLICY_TEXT}</Text>
          </View>
        )}

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: widthInterp }]} />
        </View>
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

const getStyles = colors => StyleSheet.create({
  wrap: {
    backgroundColor: colors.primary,
    borderRadius: radius.card,
    paddingTop: 10,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  text: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  policyRow: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.25)',
  },
  policy: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 11.5,
    lineHeight: 16,
    textAlign: 'center',
  },
  progressTrack: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: 10,
    marginHorizontal: -spacing.md,
  },
  progressFill: {
    height: 1,
    backgroundColor: '#fff',
  },
});

export default TrustMicroBanner;
