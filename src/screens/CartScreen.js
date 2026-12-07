import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  LayoutAnimation,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import CartItem from '../components/CartItem';
import EmptyState from '../components/EmptyState';
import ServicesBanner from '../components/ServicesBanner';
import RecentlyViewedRow from '../components/RecentlyViewedRow';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius, layout } from '../theme/spacing';
import { useToast } from '../components/Toast';

const FREE_SHIPPING_THRESHOLD = 2500;

const PaymentMethods = () => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={styles.payments}>
      <Text style={styles.paymentsTitle}>Pagos 100% Seguros</Text>
      <View style={styles.paymentsRow}>
        <View style={styles.payLogo}><FontAwesome5 name="cc-visa" size={22} color="#1A1F71" /></View>
        <View style={styles.payLogo}><FontAwesome5 name="cc-mastercard" size={22} color="#EB001B" /></View>
        <View style={styles.payLogo}><FontAwesome5 name="cc-amex" size={22} color="#2E77BB" /></View>
        <View style={styles.payLogo}><FontAwesome5 name="cc-paypal" size={22} color="#003087" /></View>
        <View style={styles.payLogo}><FontAwesome5 name="apple-pay" size={22} color={colors.text} /></View>
      </View>
    </View>
  );
};

const CartScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const discountAmount = useStore((s) => s.discountAmount);
  const applyDiscount = useStore((s) => s.applyDiscount);
  const removeFromCart = useStore((s) => s.removeFromCart);

  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState(null);
  const [selectedIds, setSelectedIds] = useState(
    () => new Set(cart.map((c) => `${c.productId}-${c.size}`))
  );

  // Sync newly added cart keys into selection automatically
  useEffect(() => {
    setSelectedIds((prev) => {
      const validKeys = new Set(cart.map((c) => `${c.productId}-${c.size}`));
      const next = new Set();
      prev.forEach((k) => {
        if (validKeys.has(k)) next.add(k);
      });
      validKeys.forEach((k) => {
        if (!prev.has(k) && prev.size === 0) next.add(k);
      });
      return next.size === 0 && cart.length > 0 && prev.size === 0 ? validKeys : next;
    });
  }, [cart]);

  const bottomNavHeight = 76;
  const bottomNavMargin = Math.max(insets.bottom, 14) + 8;
  const footerOffset = bottomNavHeight + bottomNavMargin + 10;

  const items = useMemo(
    () =>
      cart
        .map((c) => {
          const p = products.find((pr) => pr.id === c.productId);
          const key = `${c.productId}-${c.size}`;
          return p
            ? {
                ...p,
                size: c.size,
                quantity: c.quantity,
                color: c.color,
                isSelected: selectedIds.has(key),
                cartKey: key,
              }
            : null;
        })
        .filter(Boolean),
    [cart, products, selectedIds]
  );

  const storeGroups = useMemo(() => {
    const map = new Map();
    items.forEach((it) => {
      const storeId = it.vendorId || 'schopy-default';
      const storeName = it.vendorName || 'Tienda verificada Schopy';
      if (!map.has(storeId)) {
        map.set(storeId, { storeId, storeName, items: [], subtotal: 0 });
      }
      const g = map.get(storeId);
      g.items.push(it);
      if (it.isSelected) {
        g.subtotal += Number(it.price || 0) * it.quantity;
      }
    });
    return Array.from(map.values());
  }, [items]);

  const selectedItems = useMemo(() => items.filter((it) => it.isSelected), [items]);

  const subtotal = useMemo(
    () => selectedItems.reduce((sum, it) => sum + Number(it.price || 0) * it.quantity, 0),
    [selectedItems]
  );

  const offerSavings = useMemo(
    () =>
      selectedItems.reduce((sum, it) => {
        const orig = Number(it.originalPrice || 0);
        const price = Number(it.price || 0);
        return orig > price ? sum + (orig - price) * it.quantity : sum;
      }, 0),
    [selectedItems]
  );

  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : 250;
  const total = Math.max(0, subtotal + shipping - discountAmount);
  const totalSavings = offerSavings + Number(discountAmount || 0);
  const progress = Math.min(subtotal / FREE_SHIPPING_THRESHOLD, 1);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const toggleSelectAll = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (selectedIds.size === items.length && items.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((it) => it.cartKey)));
    }
  };

  const toggleStoreGroup = (group) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const allChecked = group.items.every((it) => selectedIds.has(it.cartKey));
    const next = new Set(selectedIds);
    group.items.forEach((it) => {
      if (allChecked) next.delete(it.cartKey);
      else next.add(it.cartKey);
    });
    setSelectedIds(next);
  };

  const toggleItem = (key) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const next = new Set(selectedIds);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelectedIds(next);
  };

  const handleClearSelected = () => {
    if (selectedItems.length === 0) return;
    selectedItems.forEach((it) => removeFromCart(it.id, it.size));
    setSelectedIds(new Set());
    showToast('Artículos eliminados del carrito', 'info');
  };

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) return;
    const res = applyDiscount?.(couponCode.trim());
    if (res?.ok) {
      setCouponFeedback({ ok: true, text: 'Cupón aplicado al resumen.' });
    } else {
      setCouponFeedback({ ok: false, text: res?.error || 'Cupón no válido.' });
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Contextual Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {navigation.canGoBack() ? (
            <TouchableOpacity
              style={styles.headerRoundBtn}
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Volver"
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>
          ) : null}
          <Text style={styles.title} numberOfLines={1}>
            {`Mi carrito (${items.length})`}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerSmallBtn}
            onPress={() => navigation.navigate('Search')}
            accessibilityRole="button"
            accessibilityLabel="Buscar producto"
          >
            <Ionicons name="search-outline" size={18} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerSmallBtn}
            onPress={() => navigation.navigate('Wishlist')}
            accessibilityRole="button"
            accessibilityLabel="Favoritos"
          >
            <Ionicons name="heart" size={17} color={colors.dangerStrong} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerSmallBtn}
            onPress={handleClearSelected}
            accessibilityRole="button"
            accessibilityLabel="Borrar artículos seleccionados"
          >
            <Ionicons name="trash-outline" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: footerOffset + 150 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Free Shipping Bar */}
        {subtotal > 0 && (
          <View style={styles.shippingBar}>
            <View style={styles.shippingBarTop}>
              <Ionicons name="gift-outline" size={16} color={colors.primary} />
              <Text style={styles.shippingBarText}>
                {progress >= 1
                  ? '¡Tienes ENVÍO GRATIS en este pedido!'
                  : `Añade RD$ ${remaining.toLocaleString('en-US')} para envío GRATIS`}
              </Text>
            </View>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${progress * 100}%` }]} />
            </View>
          </View>
        )}

        {items.length === 0 ? (
          <>
            <EmptyState
              icon="bag-handle-outline"
              title="Tu carrito está vacío"
              subtitle={`Aún no has añadido ningún producto.\n¡Explora y encuentra algo que te encante!`}
              ctaLabel="Explorar productos"
              onCta={() => navigation.navigate('Home')}
            />
            <View style={{ width: '100%', marginTop: 16 }}>
              <Text style={[styles.sectionTitle, { marginLeft: 4 }]}>Visto recientemente</Text>
              <RecentlyViewedRow onSelect={(p) => navigation.navigate('Detail', { id: p.id })} />
            </View>
          </>
        ) : (
          <>
            {/* Select All Bar */}
            <View style={styles.selectAllCard}>
              <TouchableOpacity
                style={styles.selectAllLeft}
                onPress={toggleSelectAll}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={selectedIds.size === items.length && items.length > 0 ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={selectedIds.size === items.length && items.length > 0 ? colors.primary : colors.borderStrong}
                />
                <Text style={styles.selectAllText}>Seleccionar todo</Text>
              </TouchableOpacity>
              <Text style={styles.selectedCount}>{`${selectedItems.length} seleccionados`}</Text>
            </View>

            {/* Grouped Store Sub-Folders */}
            <View style={styles.groupsList}>
              {storeGroups.map((group) => {
                const allChecked = group.items.every((it) => selectedIds.has(it.cartKey));
                const freeShipStore = group.subtotal >= 1500;
                return (
                  <View key={group.storeId} style={styles.storeCard}>
                    <View style={styles.storeHeader}>
                      <TouchableOpacity
                        style={styles.storeHeaderLeft}
                        onPress={() => toggleStoreGroup(group)}
                        activeOpacity={0.75}
                      >
                        <Ionicons
                          name={allChecked ? 'checkbox' : 'square-outline'}
                          size={19}
                          color={allChecked ? colors.primary : colors.borderStrong}
                        />
                        <Ionicons name="storefront-outline" size={17} color={colors.primary} />
                        <Text style={styles.storeName} numberOfLines={1}>{group.storeName}</Text>
                        <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                      </TouchableOpacity>

                      <View style={[styles.storeShipBadge, !freeShipStore && styles.storeCourierBadge]}>
                        <Text style={[styles.storeShipText, !freeShipStore && styles.storeCourierText]}>
                          {freeShipStore ? 'Envío gratis' : 'Caribe Express'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.storeItemsWrap}>
                      {group.items.map((item) => (
                        <CartItem
                          key={item.cartKey}
                          item={item}
                          onToggle={() => toggleItem(item.cartKey)}
                        />
                      ))}
                    </View>

                    <View style={styles.storeFooter}>
                      <TouchableOpacity
                        onPress={() => {
                          if (group.storeId !== 'schopy-default') {
                            navigation.navigate('StoreProfile', {
                              sellerId: group.storeId,
                              sellerName: group.storeName,
                            });
                          } else {
                            navigation.navigate('Shopping');
                          }
                        }}
                      >
                        <Text style={styles.storeMoreLink} numberOfLines={1}>
                          {`Ver más de ${group.storeName}`}
                        </Text>
                      </TouchableOpacity>
                      <Text style={styles.storeSubtotal}>
                        {`Subtotal: RD$ ${group.subtotal.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Order Summary Card */}
            <View style={styles.summaryCard}>
              <Text style={styles.cardHeading}>Resumen del pedido</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{`Subtotal (${selectedItems.length} artículos)`}</Text>
                <Text style={styles.summaryValue}>{`RD$ ${subtotal.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}</Text>
              </View>
              {offerSavings > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Ahorro en ofertas</Text>
                  <Text style={[styles.summaryValue, { color: colors.success }]}>
                    {`-RD$ ${offerSavings.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                  </Text>
                </View>
              )}
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Envío</Text>
                <Text style={[styles.summaryValue, shipping === 0 && { color: colors.success }]}>
                  {shipping === 0 ? 'Gratis' : `RD$ ${shipping.toLocaleString('en-US')}`}
                </Text>
              </View>
              {discountAmount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Cupón aplicado</Text>
                  <Text style={[styles.summaryValue, { color: colors.success }]}>
                    {`-RD$ ${Number(discountAmount).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                  </Text>
                </View>
              )}
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total (ITBIS incluido)</Text>
                <Text style={styles.totalValue}>{`RD$ ${total.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}</Text>
              </View>

              <View style={styles.shieldNote}>
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.success} />
                <Text style={styles.shieldNoteText}>Pago protegido y devolución gratis en 30 días.</Text>
              </View>
            </View>

            {/* Inline Coupon Card */}
            <View style={styles.couponCard}>
              <View style={styles.couponInputRow}>
                <Ionicons name="pricetag-outline" size={17} color={colors.primary} />
                <TextInput
                  value={couponCode}
                  onChangeText={(t) => {
                    setCouponCode(t);
                    if (couponFeedback) setCouponFeedback(null);
                  }}
                  placeholder="Código de cupón (ej: SAVE10)"
                  style={styles.couponInput}
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
                <TouchableOpacity style={styles.couponApply} onPress={handleApplyCoupon} activeOpacity={0.85}>
                  <Text style={styles.couponApplyText}>Aplicar</Text>
                </TouchableOpacity>
              </View>
              {couponFeedback && (
                <Text style={[styles.couponMsg, { color: couponFeedback.ok ? colors.success : colors.danger }]}>
                  {couponFeedback.text}
                </Text>
              )}
            </View>

            {/* Buyer Guarantee & Data Protection Card */}
            <View style={styles.protectionCard}>
              <View style={styles.protectionHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="lock-closed" size={18} color={colors.success} />
                  <Text style={styles.cardHeading}>Protección de datos</Text>
                </View>
                <TouchableOpacity onPress={() => navigation.navigate('PrivacyPolicy')}>
                  <Text style={styles.privacyLink}>Ver privacidad</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.protectionRow}>
                <Ionicons name="shield-outline" size={18} color={colors.success} style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.protectionTitle}>Datos cifrados de extremo a extremo</Text>
                  <Text style={styles.protectionSub}>
                    Tu información personal y métodos de pago están protegidos y nunca se comparten con terceros.
                  </Text>
                </View>
              </View>

              <View style={styles.protectionRow}>
                <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.protectionTitle}>Pago retenido hasta recibir</Text>
                  <Text style={styles.protectionSub}>
                    Schopy resguarda tu dinero y solo lo libera al vendedor cuando recibes tu paquete en RD.
                  </Text>
                </View>
              </View>

              <View style={[styles.protectionRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
                <Ionicons name="return-down-back-outline" size={18} color={colors.text} style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.protectionTitle}>Garantía y devolución de 30 días</Text>
                  <Text style={styles.protectionSub}>
                    Si no te queda o no es lo que esperabas, lo cambias o devuelves gratis con Caribe Express o Vimenpaq.
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}

        <ServicesBanner />
        <PaymentMethods />
      </ScrollView>

      {/* Sticky Bottom Checkout Bar above BottomNav */}
      <View style={[styles.footer, { bottom: footerOffset }]}>
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.footerTotalLabel}>Total a pagar</Text>
          <Text style={styles.footerTotalValue}>{`RD$ ${total.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}</Text>
          {totalSavings > 0 ? (
            <Text style={styles.footerSavings}>{`Ahorras RD$ ${totalSavings.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}</Text>
          ) : (
            <Text style={styles.footerTaxInfo}>ITBIS incluido</Text>
          )}
        </View>

        <TouchableOpacity
          style={[styles.checkout, (items.length === 0 || selectedItems.length === 0) && styles.checkoutDisabled]}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Checkout')}
          disabled={items.length === 0 || selectedItems.length === 0}
        >
          <Text style={styles.checkoutLabel}>{`Continuar al pago (${selectedItems.length})`}</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </TouchableOpacity>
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
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  headerRoundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerSmallBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 17 },
  content: { padding: layout.screenPadding, gap: spacing.md },

  shippingBar: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  shippingBarTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  shippingBarText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, flex: 1 },
  barBg: { height: 6, backgroundColor: colors.surfaceDim, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },

  selectAllCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectAllLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  selectAllText: { color: colors.text, fontSize: 13.5, fontWeight: '600' },
  selectedCount: { color: colors.textMuted, fontSize: 12 },

  groupsList: { gap: spacing.md },
  storeCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  storeHeader: {
    backgroundColor: colors.surfaceDim,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  storeHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  storeName: {
    color: colors.text,
    fontSize: 13.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  storeShipBadge: {
    backgroundColor: colors.successSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  storeCourierBadge: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  storeShipText: { color: colors.success, fontSize: 11, fontWeight: '700' },
  storeCourierText: { color: colors.textSecondary },
  storeItemsWrap: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  storeFooter: {
    backgroundColor: colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  storeMoreLink: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  storeSubtotal: {
    color: colors.text,
    fontSize: 12.5,
    fontWeight: '700',
  },

  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 8 },
  cardHeading: { fontSize: 15.5, fontWeight: '700', color: colors.text },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: 10,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 13.5, color: colors.textSecondary },
  summaryValue: { fontSize: 13.5, fontWeight: '700', color: colors.text },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 10,
    marginTop: 2,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  totalValue: { fontSize: 18, fontWeight: '800', color: colors.primary },
  shieldNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  shieldNoteText: { color: colors.textMuted, fontSize: 12 },

  couponCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 12,
    gap: 6,
  },
  couponInputRow: {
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
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
  },
  couponApply: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryEdge,
    paddingHorizontal: 16,
    minHeight: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponApplyText: { color: colors.primary, fontSize: 12.5, fontWeight: '700' },
  couponMsg: { fontSize: 12, fontWeight: '600', paddingHorizontal: 4 },

  protectionCard: {
    backgroundColor: colors.surfaceDim,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 16,
    gap: 12,
  },
  protectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  privacyLink: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  protectionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingBottom: 10,
  },
  protectionTitle: { fontSize: 12.5, fontWeight: '700', color: colors.text },
  protectionSub: { fontSize: 11.5, color: colors.textSecondary, lineHeight: 16.5, marginTop: 2 },

  payments: { marginTop: spacing.sm, alignItems: 'center', gap: 10, paddingBottom: 10 },
  paymentsTitle: { color: colors.textMuted, fontWeight: '700', fontSize: 11, letterSpacing: 0.4 },
  paymentsRow: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  payLogo: {
    width: 50,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  footer: {
    position: 'absolute',
    left: 16,
    right: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: colors.shadow,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerTotalLabel: { fontSize: 11.5, color: colors.textMuted, fontWeight: '500' },
  footerTotalValue: { fontSize: 18, fontWeight: '800', color: colors.primary },
  footerSavings: { fontSize: 11, color: colors.success, fontWeight: '700' },
  footerTaxInfo: { fontSize: 11, color: colors.textMuted },
  checkout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    minHeight: 48,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  checkoutDisabled: { backgroundColor: colors.borderStrong, shadowOpacity: 0 },
  checkoutLabel: { color: '#FFFFFF', fontWeight: '700', fontSize: 13.5 },
});

export default CartScreen;
