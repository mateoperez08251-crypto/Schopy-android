import React, { useMemo, useState, useRef, useEffect } from 'react';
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
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius, layout } from '../theme/spacing';
import PaymentMethodSelector from '../components/checkout/PaymentMethodSelector';
import PriceSummary from '../components/checkout/PriceSummary';
import AddressHeader from '../components/checkout/AddressHeader';
import { detectarProvincia, provinciaNombre } from '../constants/provincias';
import { db, auth } from '../config/firebaseConfig';
import { quoteOrderApi } from '../middleware/apiMiddleware';
import { computeOrderQuote, loadClientShippingConfig } from '../domain/orderPricing';
import { enrichCartLines } from '../domain/productVariants';

const CheckoutScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const insets = useSafeAreaInsets();
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const discount = useStore((s) => s.discountAmount);
  const discountCode = useStore((s) => s.discountCode);
  const couponRule = useStore((s) => s.couponRule);
  const setCouponQuote = useStore((s) => s.setCouponQuote);
  const clearCoupon = useStore((s) => s.clearCoupon);
  const address = useStore((s) => s.address);
  const user = useStore((s) => s.user);
  const removeCartLines = useStore((s) => s.removeCartLines);
  const placeOrder = useStore((s) => s.placeOrder);

  const directCheckoutItem = route?.params?.directCheckoutItem || null;
  const selectedLineKeys = Array.isArray(route?.params?.selectedLineKeys)
    ? route.params.selectedLineKeys
    : null;

  const items = useMemo(() => {
    if (directCheckoutItem) {
      return enrichCartLines([directCheckoutItem], products);
    }
    const all = enrichCartLines(cart, products);
    if (selectedLineKeys && selectedLineKeys.length > 0) {
      const keySet = new Set(selectedLineKeys);
      return all.filter((it) => keySet.has(it.lineKey));
    }
    return all;
  }, [directCheckoutItem, cart, products, selectedLineKeys]);

  const [code, setCode] = useState(discountCode || '');
  const [couponMessage, setCouponMessage] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [payMethod, setPayMethod] = useState('card');
  const [submitting, setSubmitting] = useState(false);
  const [shippingCfg, setShippingCfg] = useState({
    shippingZones: [],
    shippingCompanies: [],
    globalSettings: null,
  });

  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let cancelled = false;
    loadClientShippingConfig(db).then((cfg) => {
      if (!cancelled && cfg) setShippingCfg(cfg);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const quote = useMemo(
    () =>
      computeOrderQuote({
        items,
        couponCode: discountCode,
        couponDoc: couponRule,
        shippingZones: shippingCfg.shippingZones,
        shippingCompanies: shippingCfg.shippingCompanies,
        globalSettings: shippingCfg.globalSettings,
        destinationProvincia: address?.provincia || '',
        destinationCity: address?.city || '',
        destinationProvinciaId: address?.provinciaId || detectarProvincia(address?.city),
      }),
    [items, discountCode, couponRule, shippingCfg, address]
  );

  const subtotal = quote.subtotal;
  const offerSavings = quote.offerSavings;
  const activeDiscount = couponRule ? quote.discount : Number(discount || 0);
  const shippingQuote = quote.shippingQuote;
  const shipping = items.length > 0 ? shippingQuote.cost : 0;
  const taxes = quote.taxes;
  const total = Math.max(0, subtotal - activeDiscount + shipping + taxes);
  const totalSavings = offerSavings + activeDiscount;

  const handleApplyCoupon = async () => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      clearCoupon?.();
      setCouponMessage({ type: 'error', text: 'Escribe un código de cupón.' });
      return;
    }
    setApplyingCoupon(true);
    try {
      const token = auth?.currentUser ? await auth.currentUser.getIdToken().catch(() => null) : null;
      const resp = await quoteOrderApi(
        {
          items: items.map((it) => ({
            id: it.id,
            price: it.price,
            quantity: it.quantity,
            color: it.color,
            vendorId: it.vendorId || null,
            category: it.category || '',
          })),
          couponCode: clean,
          shipping: address
            ? {
                provincia: address.provincia || '',
                city: address.city || '',
                provinciaId: address.provinciaId || detectarProvincia(address.city),
              }
            : {},
        },
        token
      );
      if (resp?.couponValid === false) {
        clearCoupon?.();
        setCouponMessage({
          type: 'error',
          text: resp.couponError || 'El cupón no es válido para este pedido.',
        });
      } else if (resp?.ok) {
        setCouponQuote?.(resp.couponCode || clean, resp.couponRule || null, resp.discount || 0);
        setCouponMessage({
          type: 'ok',
          text: resp.freeShippingFromCoupon
            ? '¡Cupón aplicado: envío gratis!'
            : '¡Cupón aplicado exitosamente!',
        });
      } else {
        setCouponMessage({
          type: 'error',
          text: resp?.error || 'No se pudo validar el cupón en el servidor.',
        });
      }
    } catch {
      setCouponMessage({
        type: 'error',
        text: 'Error de conexión al validar el cupón.',
      });
    } finally {
      setApplyingCoupon(false);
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
    const stockIssue = items.find((it) => it.isOutOfStock || it.exceedsStock);
    if (stockIssue) {
      alert(`Stock insuficiente para "${stockIssue.name}". Ajusta la cantidad antes de confirmar.`);
      return;
    }
    setSubmitting(true);

    const appliedCouponCode = useStore.getState().discountCode || code.trim();
    const orderData = {
      couponCode: appliedCouponCode,
      items: items.map((it) => ({
        id: it.id,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        image: it.thumbUri || it.imageUrl || it.image,
        size: it.size,
        color: it.color,
        dimensions: it.dimensions,
        vendorId: it.vendorId || null,
      })),
      subtotal,
      discount: activeDiscount,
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
        provincia: provinciaNombre(address?.provinciaId) || address?.provincia || address?.city || '',
        lat: address?.lat || null,
        lng: address?.lng || null,
        label: address?.label || '',
        courier: shippingQuote?.companyName || 'Asignación automática',
        country: 'DO',
      },
    };

    const result = await placeOrder(orderData);

    if (result.ok) {
      if (!directCheckoutItem) {
        removeCartLines(items.map((it) => it.lineKey));
      }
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
    <View style={[styles.safe, { paddingTop: Math.max(insets.top, StatusBar.currentHeight || 28) }]}>
      {/* Modal Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.goBack()}
            delayPressIn={0}
            hitSlop={8}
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
                      key={it.lineKey}
                      source={{ uri: it.thumbUri || it.imageUrl || it.image }}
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
                    {items
                      .map((it) => (it.variantSummary ? `${it.name} (${it.variantSummary})` : it.name))
                      .join(' · ')}
                  </Text>
                </View>
              </View>

              <View style={styles.autoShipNotice}>
                <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
                <Text style={styles.autoShipText}>
                  {shippingQuote.pendingAddress
                    ? 'Tarifa calculada según tu provincia y empresa registrada asignada automáticamente.'
                    : `${shipping === 0 ? 'Envío gratis' : `Envío RD$ ${shipping.toLocaleString('en-US', { maximumFractionDigits: 2 })}`} · ${shippingQuote.companyName}${shippingQuote.zoneName ? ` (${shippingQuote.zoneName})` : ''}${shippingQuote.estimatedDays ? ` · ${shippingQuote.estimatedDays}d` : ''}`}
                </Text>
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
              placeholder="Cupón (ej: SCHOPY10)"
              placeholderTextColor={colors.textMuted}
              style={styles.couponInput}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={32}
            />
            <TouchableOpacity style={styles.couponBtn} onPress={handleApplyCoupon} activeOpacity={0.85} disabled={applyingCoupon}>
              {applyingCoupon ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={styles.couponBtnLabel}>Aplicar</Text>
              )}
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
          offerSavings={offerSavings}
          discount={activeDiscount}
          shipping={shipping}
          shippingPending={shippingQuote.pendingAddress}
          taxes={taxes}
          total={total}
          itemCount={items.length}
        />

        {/* Legal */}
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
    </View>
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
    width: 44,
    height: 44,
    borderRadius: 22,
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

  autoShipNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceDim,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  autoShipText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },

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
