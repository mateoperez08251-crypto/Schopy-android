import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  LayoutAnimation,
  Easing,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import FreeShippingCoupon from '../components/FreeShippingCoupon';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';


const COUPONS = [
  {
    id: 'c1',
    code: 'HOLA_VEGA',
    value: 'ENVÍO GRATIS',
    desc: 'Válido para tu primera compra en La Vega',
    icon: 'car-outline',
    expires: '30 May 2026',
    rules: 'Aplica este código en el carrito. No acumulable con otras ofertas. Monto mínimo: $500 RD.',
    state: 'active',
    tag: 'new',
  },
  {
    id: 'c2',
    code: 'RAYO20',
    value: '20% DESCUENTO',
    desc: 'Descuento rápido en accesorios',
    icon: 'flash-outline',
    expires: '02 May 2026',
    rules: 'Válido en categoría accesorios. No acumulable. Monto mínimo: $300 RD.',
    state: 'active',
    tag: 'urgent',
  },
  {
    id: 'c3',
    code: 'TECH50',
    value: 'RD$ 500 OFF',
    desc: 'En componentes y piezas técnicas',
    icon: 'hardware-chip-outline',
    expires: '15 Junio 2026',
    rules: 'Aplica en componentes seleccionados. Compra mínima $1,500 RD.',
    state: 'active',
    tag: null,
  },
  {
    id: 'c4',
    code: 'BIENVENIDA',
    value: '10% DESCUENTO',
    desc: 'Bono nuevos usuarios',
    icon: 'sparkles-outline',
    expires: 'Canjeado: 12 Mar 2026',
    rules: 'Aplicado en compra anterior.',
    state: 'used',
    tag: null,
  },
  {
    id: 'c5',
    code: 'BLACK25',
    value: '25% BLACK FRIDAY',
    desc: 'Temporada navideña',
    icon: 'flame-outline',
    expires: 'Venció: 30 Nov 2025',
    rules: 'Cupón vencido.',
    state: 'expired',
    tag: null,
  },
];

const Toast = ({ message, visible }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const translateY = useRef(new Animated.Value(80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 80,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, translateY, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.toast, { transform: [{ translateY }], opacity }]}
    >
      <Ionicons name="checkmark-circle" size={18} color="#fff" style={{ marginRight: 8 }} />
      <Text style={styles.toastLabel}>{message}</Text>
    </Animated.View>
  );
};

const UrgencyTag = ({ tag }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  if (tag === 'new') {
    return (
      <View style={[styles.tag, styles.tagNew]}>
        <Text style={styles.tagLabel}>¡NUEVO!</Text>
      </View>
    );
  }
  if (tag === 'urgent') {
    return (
      <View style={[styles.tag, styles.tagUrgent]}>
        <Text style={[styles.tagLabel, { color: colors.dangerStrong }]}>EXPIRA PRONTO</Text>
      </View>
    );
  }
  return null;
};

const CouponCard = ({ coupon, onCopy, onShop }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const [showInfo, setShowInfo] = useState(false);
  const expired = coupon.state === 'expired';
  const used = coupon.state === 'used';
  const dim = expired || used;

  const toggleInfo = () => {
    LayoutAnimation.configureNext({
      duration: 220,
      create: { type: 'easeInEaseOut', property: 'opacity' },
      update: { type: 'spring', springDamping: 0.75 },
    });
    setShowInfo((v) => !v);
  };

  return (
    <View style={[styles.ticket, expired && styles.ticketExpired]}>
      <View style={styles.notchLeft} />
      <View style={styles.notchRight} />
      <UrgencyTag tag={coupon.tag} />
      <View style={styles.body}>
        <View style={[styles.iconBig, dim && styles.iconDim]}>
          <Ionicons
            name={coupon.icon}
            size={32}
            color={dim ? '#999' : colors.primary}
          />
        </View>

        <View style={styles.divider}>
          {Array.from({ length: 12 }).map((_, i) => {
            return (
              <View
                key={i}
                style={[styles.dot, dim && { backgroundColor: '#CCC' }]}
              />
            );
          })}
        </View>

        <View style={styles.info}>
          <View style={styles.infoTop}>
            <TouchableOpacity
              onPress={() => !dim && onCopy(coupon.code)}
              activeOpacity={0.7}
              style={{ flex: 1 }}
            >
              <Text
                style={[styles.code, dim && styles.textDim]}
                numberOfLines={1}
              >
                {coupon.code}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={toggleInfo} hitSlop={8} style={styles.infoBtn}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={dim ? '#999' : colors.primary}
              />
            </TouchableOpacity>
          </View>
          <Text style={[styles.value, dim && styles.textDim]}>{coupon.value}</Text>
          <Text style={styles.desc}>{coupon.desc}</Text>
          <Text style={styles.expires}>{coupon.expires}</Text>
        </View>
      </View>
      {showInfo && (
        <View style={styles.rulesBox}>
          <Text style={styles.rulesTitle}>¿Cómo funciona?</Text>
          <Text style={styles.rulesText}>{coupon.rules}</Text>
        </View>
      )}
      {!dim && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.copyBtn}
            onPress={() => onCopy(coupon.code)}
            activeOpacity={0.85}
          >
            <Ionicons name="copy-outline" size={14} color={colors.primary} />
            <Text style={styles.copyLabel}>Copiar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.shopBtn}
            onPress={onShop}
            activeOpacity={0.85}
          >
            <Text style={styles.shopLabel}>IR A LA TIENDA</Text>
            <Ionicons name="arrow-forward" size={14} color="#fff" style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>
      )}
      {used && (
        <View style={styles.stamp}>
          <Text style={styles.stampLabel}>CANJEADO</Text>
        </View>
      )}
    </View>
  );
};

const CouponsScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState('all');
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const filtered =
    filter === 'all' ? COUPONS : COUPONS.filter((c) => c.state === filter);

  const FILTERS = [
    { id: 'all', label: 'Todos' },
    { id: 'active', label: 'Activos' },
    { id: 'used', label: 'Usados' },
    { id: 'expired', label: 'Vencidos' },
  ];

  const handleCopy = (code) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(`¡Código copiado: ${code}!`);
    toastTimer.current = setTimeout(() => setToast(null), 1800);
  };

  const goToShop = () => {
    navigation.navigate('Tabs', { screen: 'Home' });
  };

  useEffect(() => () => toastTimer.current && clearTimeout(toastTimer.current), []);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mis Cupones</Text>
        <View style={{ width: 40, height: 40 }} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map(f => {
          return (
            <TouchableOpacity
              key={f.id}
              style={[styles.filter, filter === f.id && styles.filterActive]}
              onPress={() => setFilter(f.id)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.filterLabel,
                  filter === f.id && styles.filterLabelActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 62 + Math.max(insets.bottom, 12) + spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {filter === 'all' || filter === 'active' ? (
          <FreeShippingCoupon
            onCopy={handleCopy}
            onComplete={() => navigation.getParent()?.navigate('Cart')}
          />
        ) : null}

        {filtered.map(c => {
          return (
            <CouponCard
              key={c.id}
              coupon={c}
              onCopy={handleCopy}
              onShop={goToShop}
            />
          );
        })}
      </ScrollView>
      <Toast message={toast} visible={!!toast} />
    </SafeAreaView>
  );
};

const NOTCH = 22;

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: { color: colors.text, fontWeight: '700', fontSize: 18 },
  filterRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  filter: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  filterActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterLabel: { color: colors.text, fontWeight: '600', fontSize: 12.5 },
  filterLabelActive: { color: '#fff', fontWeight: '700' },
  content: { padding: spacing.md, gap: spacing.md },
  ticket: {
    backgroundColor: '#fff',
    borderRadius: radius.card,
    padding: spacing.md,
    paddingTop: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  ticketExpired: { backgroundColor: '#F2F2F2' },
  notchLeft: {
    position: 'absolute',
    left: -NOTCH / 2,
    top: '50%',
    marginTop: -NOTCH / 2,
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
    backgroundColor: colors.background,
  },
  notchRight: {
    position: 'absolute',
    right: -NOTCH / 2,
    top: '50%',
    marginTop: -NOTCH / 2,
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
    backgroundColor: colors.background,
  },
  tag: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  tagNew: { backgroundColor: colors.primary },
  tagUrgent: {
    backgroundColor: '#FFE9E9',
    borderWidth: 1,
    borderColor: '#FFD9D9',
  },
  tagLabel: { color: '#fff', fontWeight: '900', fontSize: 9.5, letterSpacing: 0.5 },
  body: { flexDirection: 'row' },
  iconBig: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  iconDim: { backgroundColor: '#E5E5E5' },
  divider: {
    width: 1,
    marginHorizontal: spacing.sm,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dot: { width: 2, height: 4, borderRadius: 1, backgroundColor: '#D8D8D8' },
  info: { flex: 1, justifyContent: 'center' },
  infoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  code: {
    color: colors.text,
    fontWeight: '900',
    fontSize: 17,
    letterSpacing: 0.5,
  },
  infoBtn: { padding: 2 },
  value: { color: colors.primary, fontWeight: '800', fontSize: 14, marginTop: 2 },
  desc: { color: colors.textMuted, fontSize: 11.5, marginTop: 4, lineHeight: 15 },
  expires: { color: colors.textMuted, fontSize: 10.5, marginTop: 4, fontWeight: '600' },
  textDim: { color: '#888' },
  rulesBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primaryEdge,
  },
  rulesTitle: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 12,
    marginBottom: 4,
  },
  rulesText: { color: colors.text, fontSize: 11.5, lineHeight: 16 },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: '#fff',
  },
  copyLabel: { color: colors.primary, fontWeight: '800', fontSize: 12 },
  shopBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.pill,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  shopLabel: { color: '#fff', fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },
  stamp: {
    position: 'absolute',
    top: '50%',
    right: 24,
    marginTop: -16,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 2,
    borderColor: colors.dangerStrong,
    borderRadius: 4,
    transform: [{ rotate: '-15deg' }],
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  stampLabel: {
    color: colors.dangerStrong,
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  toast: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.pill,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  toastLabel: { color: '#fff', fontWeight: '700', fontSize: 13 },
});

export default CouponsScreen;
