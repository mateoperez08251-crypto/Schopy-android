import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';

const POLICIES = [
  {
    icon: 'shield-checkmark',
    title: 'Garantía Ley 358-05',
    desc: 'Protección ProConsumidor · Devolución de 7 a 30 días',
    route: 'GuaranteePolicy',
  },
  {
    icon: 'rocket-outline',
    title: 'Envío gratis',
    desc: 'En pedidos de RD$1,500 o más en cobertura disponible',
    route: 'GuaranteePolicy',
  },
  {
    icon: 'card-outline',
    title: 'Pago verificado',
    desc: 'Cifrado HTTPS · Sin almacenar tarjetas completas',
    route: 'GuaranteePolicy',
  },
  {
    icon: 'return-up-back-outline',
    title: 'Devolución justa',
    desc: 'Retorno sin costo por defecto o discrepancia',
    route: 'GuaranteePolicy',
  },
  {
    icon: 'headset-outline',
    title: 'Soporte con escalamiento humano',
    desc: 'Asistente IA etiquetado y derivación a agentes reales',
    route: 'Support',
  },
];

const INTERVAL_MS = 5000;
const ITEM_HEIGHT = 60;

const PolicyItem = ({ policy, styles, colors, onPress }) => (
  <TouchableOpacity
    style={styles.inner}
    activeOpacity={0.8}
    onPress={onPress}
  >
    <View style={styles.iconWrap}>
      <Ionicons name={policy.icon} size={17} color="#fff" />
    </View>
    <View style={styles.textWrap}>
      <Text style={styles.title} numberOfLines={1}>{policy.title}</Text>
      <Text style={styles.desc} numberOfLines={1}>{policy.desc}</Text>
    </View>
    <Ionicons name="chevron-forward" size={15} color={colors.textMuted} style={styles.arrow} />
  </TouchableOpacity>
);

const GuaranteeBanner = React.memo(({ style }) => {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const styles = getStyles(colors);

  const [indices, setIndices] = useState({ current: 0, next: 1 });
  const slideAnim = useRef(new Animated.Value(0)).current;
  const isAnimating = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (isAnimating.current) return;
      isAnimating.current = true;

      Animated.timing(slideAnim, {
        toValue: -ITEM_HEIGHT,
        duration: 320,
        useNativeDriver: true,
      }).start(() => {
        isAnimating.current = false;
        setIndices((prev) => ({
          current: prev.next,
          next: (prev.next + 1) % POLICIES.length,
        }));
      });
    }, INTERVAL_MS);

    return () => clearInterval(timer);
  }, []);

  // Reset antes del paint — evita flash del frame intermedio
  useLayoutEffect(() => {
    slideAnim.setValue(0);
  }, [indices]);

  const currentPolicy = POLICIES[indices.current];
  const nextPolicy = POLICIES[indices.next];

  const handlePress = useCallback((route) => {
    navigation.navigate(route);
  }, [navigation]);

  // current slides up, next enters from below — both driven by same Animated.Value
  const nextTranslateY = slideAnim.interpolate({
    inputRange: [-ITEM_HEIGHT, 0],
    outputRange: [0, ITEM_HEIGHT],
  });

  return (
    <View style={[styles.container, style]}>
      <Animated.View
        style={[styles.slot, { transform: [{ translateY: slideAnim }] }]}
      >
        <PolicyItem
          policy={currentPolicy}
          styles={styles}
          colors={colors}
          onPress={() => handlePress(currentPolicy.route)}
        />
      </Animated.View>
      <Animated.View
        style={[styles.slot, { transform: [{ translateY: nextTranslateY }] }]}
      >
        <PolicyItem
          policy={nextPolicy}
          styles={styles}
          colors={colors}
          onPress={() => handlePress(nextPolicy.route)}
        />
      </Animated.View>
    </View>
  );
});

const getStyles = (colors) => StyleSheet.create({
  container: {
    marginVertical: 4,
    height: ITEM_HEIGHT,
    overflow: 'hidden',
  },
  slot: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: ITEM_HEIGHT,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#1A1008',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    gap: 12,
    height: ITEM_HEIGHT,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: -0.1,
  },
  desc: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  arrow: {
    flexShrink: 0,
  },
});

export default GuaranteeBanner;
