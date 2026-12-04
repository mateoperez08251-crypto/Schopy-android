import React, { useMemo, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import CheckoutItemCard from '../components/checkout/CheckoutItemCard';
import PaymentMethodSelector from '../components/checkout/PaymentMethodSelector';
import PriceSummary from '../components/checkout/PriceSummary';
import DeliveryGuarantee from '../components/checkout/DeliveryGuarantee';
import AddressHeader from '../components/checkout/AddressHeader';
import { detectarProvincia, provinciaNombre } from '../constants/provincias';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_COST, TAX_RATE } from '../config/constants';

const RotatingBanner = () => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const messages = [
    { icon: 'shield-checkmark', text: 'Todos los datos están protegidos', color: colors.success },
    { icon: 'car', text: 'Sin cargos por importación', color: colors.primary },
    { icon: 'refresh-circle', text: 'Devoluciones gratis 30 días', color: colors.primary },
  ];
  const [idx, setIdx] = useState(0);
  const msg = messages[idx % messages.length];

  React.useEffect(() => {
    const t = setInterval(() => setIdx((i) => i + 1), 3500);
    return () => clearInterval(t);
  }, []);

  return (
    <View style={styles.banner}>
      <Ionicons name={msg.icon} size={14} color={msg.color} />
      <Text style={styles.bannerText}>{msg.text}</Text>
    </View>
  );
};

const CheckoutScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const discount = useStore((s) => s.discountAmount);
  const applyDiscount = useStore((s) => s.applyDiscount);
  const address = useStore((s) => s.address);
  const user = useStore((s) => s.user);

  const items = useMemo(
    () =>
      cart
        .map((c) => {
          const p = products.find((pr) => pr.id === c.productId);
          if (!p) return null;
          // Seleccionar el primer color disponible como default
          const defaultColor =
            p.availableColors && p.availableColors.length > 0
              ? p.availableColors[0].name
              : null;
          return {
            ...p,
            size: c.size,
            quantity: c.quantity,
            color: c.color || defaultColor,
          };
        })
        .filter(Boolean),
    [cart, products],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, it) => sum + it.price * it.quantity, 0),
    [items],
  );

  const [code, setCode] = useState('');
  const [couponMessage, setCouponMessage] = useState(null);
  const [payMethod, setPayMethod] = useState('card');
  const [submitting, setSubmitting] = useState(false);

  // Animated button
  const btnScale = useRef(new Animated.Value(1)).current;

  const handleApplyCoupon = () => {
    const result = applyDiscount(code);
    if (result?.ok) {
      setCouponMessage({ type: 'ok', text: '¡Cupón aplicado exitosamente!' });
    } else {
      setCouponMessage({
        type: 'error',
        text: result?.error || 'Cupón no válido.',
      });
    }
  };

  const handlePressIn = () => {
    Animated.spring(btnScale, {
      toValue: 0.96,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(btnScale, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  const clearCart = useStore((s) => s.clearCart);

  const placeOrder = useStore((s) => s.placeOrder);

  const handleConfirm = async () => {
    if (submitting || items.length === 0) return;
    setSubmitting(true);

    const appliedCouponCode = useStore.getState().discountCode || code.trim();
    const orderData = {
      couponCode: appliedCouponCode,
      items: items.map((it) => ({
        id: it.id,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        image: it.imageUrl || it.image,
        size: it.size,
        color: it.color,
        vendorId: it.vendorId || null,
      })),
      subtotal,
      discount,
      taxes,
      total,
      payMethod,
      shippingCost: shipping,
      shipping: {
        address: address?.line || '',
        sector: address?.sector || '',
        reference: address?.reference || '',
        city: address?.city || '',
        provinciaId: address?.provinciaId || detectarProvincia(address?.city),
        provincia: provinciaNombre(address?.provinciaId) || address?.city || '',
        lat: address?.lat || null,
        lng: address?.lng || null,
        label: address?.label || '',
        country: 'DO',
      },
    };

    // Verificar precios, cupones y crear pedido en el servidor
    const result = await placeOrder(orderData);

    if (result.ok) {
      clearCart();
      setSubmitting(false);
      const serverOrder = result.order || {};
      navigation.replace('OrderConfirmation', {
        order: {
          ...orderData,
          ...serverOrder,
          id: result.id,
          date: 'Hoy',
        },
      });
    } else {
      setSubmitting(false);
      alert(result.error || 'Ocurrió un error al procesar el pedido.');
    }
  };

  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shipping = items.length > 0 ? (isFreeShipping ? 0 : SHIPPING_COST) : 0;
  const taxes = +(subtotal * TAX_RATE).toFixed(2);
  const total = Math.max(0, subtotal - discount + shipping + taxes);

  const userName = user?.name || 'Cliente';

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="close" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Pagar ({items.length})</Text>
        <View style={{ width: 40, height: 40 }} />
      </View>
      {/* Rotating trust banner */}
      <RotatingBanner />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 100 + Math.max(insets.bottom, 12) + spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Dirección de entrega */}
        <AddressHeader
          address={address}
          userName={userName}
          onPress={() => navigation.navigate('Addresses')}
        />

        {/* Artículos */}
        <Text style={styles.sectionLabel}>
          Artículos del pedido ({items.length})
        </Text>
        {items.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="bag-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyLabel}>Tu carrito está vacío.</Text>
          </View>
        ) : (
          items.map(item => {
            return (
              <CheckoutItemCard
                key={`${item.id}-${item.size}`}
                item={item}
              />
            );
          })
        )}

        {/* Cupón */}
        <Text style={styles.sectionLabel}>Aplicar el código de cupón</Text>
        <View style={styles.couponRow}>
          <Ionicons
            name="pricetag-outline"
            size={18}
            color={colors.textMuted}
          />
          <TextInput
            value={code}
            onChangeText={(v) => {
              setCode(v);
              if (couponMessage) setCouponMessage(null);
            }}
            placeholder="¿Tienes un código de descuento?"
            placeholderTextColor={colors.textMuted}
            style={styles.couponInput}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={32}
          />
          <TouchableOpacity
            style={styles.couponBtn}
            onPress={handleApplyCoupon}
            activeOpacity={0.85}
          >
            <Text style={styles.couponBtnLabel}>Aplicar</Text>
          </TouchableOpacity>
        </View>
        {couponMessage ? (
          <View
            style={[
              styles.couponMsgBox,
              couponMessage.type === 'ok'
                ? styles.couponMsgOk
                : styles.couponMsgError,
            ]}
          >
            <Ionicons
              name={
                couponMessage.type === 'ok'
                  ? 'checkmark-circle'
                  : 'alert-circle'
              }
              size={14}
              color={
                couponMessage.type === 'ok' ? colors.success : colors.danger
              }
            />
            <Text
              style={[
                styles.couponMsgText,
                {
                  color:
                    couponMessage.type === 'ok'
                      ? colors.success
                      : colors.danger,
                },
              ]}
            >
              {couponMessage.text}
            </Text>
          </View>
        ) : null}

        {/* Métodos de pago */}
        <Text style={styles.sectionLabel}>Métodos de pago</Text>
        <Text style={styles.sectionHint}>
          <Ionicons name="information-circle-outline" size={13} color={colors.textMuted} />{' '}
          Selecciona un método de pago
        </Text>
        <PaymentMethodSelector
          selected={payMethod}
          onSelect={setPayMethod}
        />

        {/* Desglose de precios */}
        <Text style={styles.sectionLabel}>Desglose del Total</Text>
        <PriceSummary
          subtotal={subtotal}
          discount={discount}
          shipping={shipping}
          taxes={taxes}
          total={total}
        />

        {/* Legal */}
        <Text style={styles.legal}>
          Al enviar tu pedido, aceptas nuestros{' '}
          <Text
            style={styles.legalLink}
            onPress={() => navigation.navigate('Terms')}
          >
            Términos y Condiciones
          </Text>{' '}
          y la{' '}
          <Text style={styles.legalLink}>
            Política de Privacidad
          </Text>
          .
        </Text>

        {/* Garantías */}
        <Text style={styles.sectionLabel}>Garantías</Text>
        <DeliveryGuarantee />
      </ScrollView>
      {/* Footer fijo */}
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <View style={styles.footerLeft}>
          <Text style={styles.footerStrike}>
            {subtotal > total ? `$${subtotal.toFixed(2)}` : ''}
          </Text>
          <Text style={styles.footerTotal}>${total.toFixed(2)}</Text>
        </View>
        <Animated.View
          style={[
            styles.confirmWrap,
            { transform: [{ scale: btnScale }] },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.confirmBtn,
              (submitting || items.length === 0) && styles.confirmBtnDisabled,
            ]}
            activeOpacity={0.85}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={handleConfirm}
            disabled={submitting || items.length === 0}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons
                  name="lock-closed"
                  size={15}
                  color="#fff"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.confirmLabel}>
                  Tramitar pedido y pagar ({items.length})
                </Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontWeight: '800', fontSize: 17 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primaryTint,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.primaryEdge,
  },
  bannerText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  content: { padding: spacing.md },
  sectionLabel: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 14.5,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: spacing.sm,
    marginTop: -spacing.xs,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  emptyLabel: { color: colors.textMuted, fontSize: 14 },
  couponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingLeft: spacing.md,
    paddingRight: 4,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  couponInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 8,
  },
  couponBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  couponBtnLabel: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  couponMsgBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  couponMsgOk: { backgroundColor: '#E8F5E9' },
  couponMsgError: { backgroundColor: '#FFF1F1' },
  couponMsgText: {
    fontSize: 12,
    fontWeight: '600',
  },
  legal: {
    color: colors.textMuted,
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    lineHeight: 17,
  },
  legalLink: {
    color: colors.text,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  footerLeft: {
    alignItems: 'flex-start',
    minWidth: 70,
  },
  footerStrike: {
    color: colors.textStrike,
    fontSize: 12,
    fontWeight: '500',
    textDecorationLine: 'line-through',
  },
  footerTotal: {
    color: colors.text,
    fontWeight: '900',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  confirmWrap: { flex: 1 },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 16,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmLabel: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 0.2,
  },
});

export default CheckoutScreen;
