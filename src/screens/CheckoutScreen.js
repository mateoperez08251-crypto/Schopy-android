import React, { useMemo, useState, useRef } from 'react';
import {
  View,
  Text,
  Image,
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
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius, layout } from '../theme/spacing';
import PaymentMethodSelector from '../components/checkout/PaymentMethodSelector';
import PriceSummary from '../components/checkout/PriceSummary';
import DeliveryGuarantee from '../components/checkout/DeliveryGuarantee';
import AddressHeader from '../components/checkout/AddressHeader';
import { detectarProvincia, provinciaNombre } from '../constants/provincias';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_COST, TAX_RATE } from '../config/constants';

const COURIERS = [
  { id: 'caribe_express', name: 'Caribe Express', eta: '24-48h', extraCost: 0 },
  { id: 'vimenpaq_hoy', name: 'Vimenpaq Hoy', eta: 'Mismo día', extraCost: 150 },
];

const CheckoutScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const insets = useSafeAreaInsets();
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const discount = useStore((s) => s.discountAmount);
  const applyDiscount = useStore((s) => s.applyDiscount);
  const address = useStore((s) => s.address);
  const user = useStore((s) => s.user);
  const clearCart = useStore((s) => s.clearCart);
  const placeOrder = useStore((s) => s.placeOrder);

  const items = useMemo(
    () =>
      cart
        .map((c) => {
          const p = products.find((pr) => pr.id === c.productId);
          if (!p) return null;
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
    [cart, products]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, it) => sum + Number(it.price || 0) * it.quantity, 0),
    [items]
  );

  const offerSavings = useMemo(
    () =>
      items.reduce((sum, it) => {
        const orig = Number(it.originalPrice || 0);
        const price = Number(it.price || 0);
        return orig > price ? sum + (orig - price) * it.quantity : sum;
      }, 0),
    [items]
  );

  const [code, setCode] = useState('');
  const [couponMessage, setCouponMessage] = useState(null);
  const [payMethod, setPayMethod] = useState('card');
  const [courierId, setCourierId] = useState('caribe_express');
  const [submitting, setSubmitting] = useState(false);

  const btnScale = useRef(new Animated.Value(1)).current;

  const selectedCourier = COURIERS.find((c) => c.id === courierId) || COURIERS[0];
  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const baseShipping = items.length > 0 ? (isFreeShipping ? 0 : SHIPPING_COST) : 0;
  const shipping = items.length > 0 ? baseShipping + selectedCourier.extraCost : 0;
  const taxes = +(subtotal * TAX_RATE).toFixed(2);
  const total = Math.max(0, subtotal - discount + shipping + taxes);
  const totalSavings = offerSavings + Number(discount || 0);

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
        courier: selectedCourier.name,
        country: 'DO',
      },
    };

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

  const userName = user?.name || 'Cliente';
  const uniqueStores = new Set(items.map((it) => it.vendorName || it.vendorId || 'Schopy'));

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Modal Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Volver al carrito"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>Completar orden</Text>
        </View>

        <View style={styles.securePill}>
          <Ionicons name="lock-closed" size={13} color={colors.success} />
          <Text style={styles.securePillText}>Pago seguro</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 112 + Math.max(insets.bottom, 12) + spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Dirección de entrega */}
        {address ? (
          <AddressHeader
            address={address}
            userName={userName}
            onPress={() => navigation.navigate('Addresses')}
          />
        ) : (
          <TouchableOpacity
            style={styles.sectionCard}
            onPress={() => navigation.navigate('Addresses')}
            activeOpacity={0.85}
          >
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <Ionicons name="location-outline" size={18} color={colors.primary} />
                <Text style={styles.cardTitle}>Dirección de entrega</Text>
              </View>
              <Text style={styles.actionLink}>Configurar</Text>
            </View>
            <Text style={styles.emptyAddressHint}>
              Agrega tu dirección de entrega en República Dominicana antes de confirmar.
            </Text>
          </TouchableOpacity>
        )}

        {/* 2. Envío y paquetes */}
        <View style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <Ionicons name="car-outline" size={18} color={colors.primary} />
              <Text style={styles.cardTitle}>{`Envío y paquetes (${items.length})`}</Text>
            </View>
            <Text style={styles.mutedMeta}>{`${uniqueStores.size} ${uniqueStores.size === 1 ? 'tienda' : 'tiendas'}`}</Text>
          </View>

          {items.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="bag-outline" size={40} color={colors.textMuted} />
              <Text style={styles.emptyLabel}>Tu carrito está vacío.</Text>
            </View>
          ) : (
            <>
              <View style={styles.thumbsRow}>
                <View style={styles.thumbsStrip}>
                  {items.slice(0, 3).map((it) => (
                    <Image
                      key={`${it.id}-${it.size}`}
                      source={{ uri: it.imageUrl || it.image }}
                      style={styles.miniThumb}
                      accessible={true}
                      accessibilityRole="image"
                      accessibilityLabel={it.name || 'Producto en paquete'}
                      alt={it.name || 'Producto en paquete'}
                    />
                  ))}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.thumbsStoreText} numberOfLines={1}>
                    {Array.from(uniqueStores).join(' + ')}
                  </Text>
                  <Text style={styles.thumbsItemsText} numberOfLines={1}>
                    {items.map((it) => `${it.name} (${it.size})`).join(' · ')}
                  </Text>
                </View>
              </View>

              {/* 2-Column Courier Selector */}
              <View style={styles.courierGrid}>
                {COURIERS.map((c) => {
                  const active = courierId === c.id;
                  const costText = c.extraCost === 0
                    ? `${baseShipping === 0 ? 'Gratis' : `RD$ ${baseShipping}`} · ${c.eta}`
                    : `+RD$ ${c.extraCost} · ${c.eta}`;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[styles.courierCard, active && styles.courierCardActive]}
                      onPress={() => setCourierId(c.id)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.courierTop}>
                        <Text style={styles.courierName} numberOfLines={1}>{c.name}</Text>
                        <Ionicons
                          name={active ? 'radio-button-on' : 'radio-button-off'}
                          size={18}
                          color={active ? colors.primary : colors.borderStrong}
                        />
                      </View>
                      <Text style={[styles.courierMeta, c.extraCost === 0 && baseShipping === 0 && { color: colors.success }]}>
                        {costText}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}
        </View>

        {/* 3. Método de pago */}
        <View style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <Ionicons name="card-outline" size={18} color={colors.primary} />
              <Text style={styles.cardTitle}>Método de pago</Text>
            </View>
            <Text style={styles.mutedMeta}>Cifrado SSL</Text>
          </View>
          <PaymentMethodSelector selected={payMethod} onSelect={setPayMethod} />
        </View>

        {/* 4. Cupón compacto */}
        <View style={styles.sectionCard}>
          <View style={styles.couponRow}>
            <Ionicons name="pricetag-outline" size={17} color={colors.primary} />
            <TextInput
              value={code}
              onChangeText={(v) => {
                setCode(v);
                if (couponMessage) setCouponMessage(null);
              }}
              placeholder="Cupón (ej: SAVE10)"
              placeholderTextColor={colors.textMuted}
              style={styles.couponInput}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={32}
            />
            <TouchableOpacity style={styles.couponBtn} onPress={handleApplyCoupon} activeOpacity={0.85}>
              <Text style={styles.couponBtnLabel}>Aplicar</Text>
            </TouchableOpacity>
          </View>
          {couponMessage ? (
            <View
              style={[
                styles.couponMsgBox,
                couponMessage.type === 'ok' ? styles.couponMsgOk : styles.couponMsgError,
              ]}
            >
              <Ionicons
                name={couponMessage.type === 'ok' ? 'checkmark-circle' : 'alert-circle'}
                size={14}
                color={couponMessage.type === 'ok' ? colors.success : colors.danger}
              />
              <Text
                style={[
                  styles.couponMsgText,
                  { color: couponMessage.type === 'ok' ? colors.success : colors.danger },
                ]}
              >
                {couponMessage.text}
              </Text>
            </View>
          ) : null}
        </View>

        {/* 5. Desglose final */}
        <PriceSummary
          subtotal={subtotal}
          discount={discount}
          shipping={shipping}
          taxes={taxes}
          total={total}
        />

        {/* Legal & Garantías */}
        <Text style={styles.legal}>
          Al enviar tu pedido, aceptas nuestros{' '}
          <Text style={styles.legalLink} onPress={() => navigation.navigate('Terms')}>
            Términos y Condiciones
          </Text>{' '}
          y la{' '}
          <Text style={styles.legalLink} onPress={() => navigation.navigate('PrivacyPolicy')}>
            Política de Privacidad
          </Text>
          .
        </Text>
        <DeliveryGuarantee />
      </ScrollView>

      {/* Sticky Bottom Confirm Bar */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <View style={styles.footerLeft}>
          <Text style={styles.footerLabel}>Total a pagar</Text>
          <Text style={styles.footerTotal}>{`RD$ ${total.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}</Text>
          {totalSavings > 0 ? (
            <Text style={styles.footerSavings}>{`Ahorras RD$ ${totalSavings.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}</Text>
          ) : null}
        </View>

        <Animated.View style={[styles.confirmWrap, { transform: [{ scale: btnScale }] }]}>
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
                <Ionicons name="lock-closed" size={16} color="#fff" />
                <Text style={styles.confirmLabel}>Confirmar orden</Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 17 },
  securePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  securePillText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '700',
  },
  content: { padding: layout.screenPadding, gap: spacing.md },

  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 16,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  actionLink: { color: colors.primary, fontSize: 12.5, fontWeight: '700' },
  mutedMeta: { color: colors.textMuted, fontSize: 12 },
  emptyAddressHint: { color: colors.textSecondary, fontSize: 12.5 },

  thumbsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumbsStrip: {
    flexDirection: 'row',
    gap: 6,
  },
  miniThumb: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceDim,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  thumbsStoreText: { color: colors.text, fontSize: 12.5, fontWeight: '700' },
  thumbsItemsText: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },

  courierGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  courierCard: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
    gap: 4,
  },
  courierCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  courierTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  courierName: { color: colors.text, fontSize: 12.5, fontWeight: '700', flex: 1 },
  courierMeta: { color: colors.textSecondary, fontSize: 11.5, fontWeight: '600' },

  empty: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  emptyLabel: { color: colors.textMuted, fontSize: 14 },

  couponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  couponInput: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceDim,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 13,
  },
  couponBtn: {
    paddingHorizontal: 16,
    minHeight: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryEdge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponBtnLabel: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12.5,
  },
  couponMsgBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  couponMsgOk: { backgroundColor: colors.successSoft },
  couponMsgError: { backgroundColor: colors.dangerSoft },
  couponMsgText: { fontSize: 12, fontWeight: '600' },

  legal: {
    color: colors.textMuted,
    fontSize: 11.5,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
    lineHeight: 17,
  },
  legalLink: {
    color: colors.primary,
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
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: 12,
  },
  footerLeft: {
    alignItems: 'flex-start',
    flexShrink: 1,
  },
  footerLabel: { color: colors.textMuted, fontSize: 11.5 },
  footerTotal: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  footerSavings: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '700',
  },
  confirmWrap: { flex: 1 },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    minHeight: 48,
    paddingHorizontal: 18,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmLabel: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14.5,
  },
});

export default CheckoutScreen;
