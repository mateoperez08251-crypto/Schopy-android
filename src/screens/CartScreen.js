import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import CartItem from '../components/CartItem';
import EmptyState from '../components/EmptyState';
import ServicesBanner from '../components/ServicesBanner';
import RecentlyViewedRow from '../components/RecentlyViewedRow';
import { useStore } from '../store/useStore';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';


const FREE_SHIPPING_THRESHOLD = 2500;

const PaymentMethods = () => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.payments}>
      <Text style={styles.paymentsTitle}>Pagos 100% Seguros</Text>
      <View style={styles.paymentsRow}>
        <View style={styles.payLogo}><FontAwesome5 name="cc-visa" size={24} color="#1A1F71" /></View>
        <View style={styles.payLogo}><FontAwesome5 name="cc-mastercard" size={24} color="#EB001B" /></View>
        <View style={styles.payLogo}><FontAwesome5 name="cc-amex" size={24} color="#2E77BB" /></View>
        <View style={styles.payLogo}><FontAwesome5 name="cc-paypal" size={24} color="#003087" /></View>
        <View style={styles.payLogo}><FontAwesome5 name="apple-pay" size={24} color="#000" /></View>
      </View>
    </View>
  );
};

const CartScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const discountAmount = useStore((s) => s.discountAmount);

  // Selection state
  const [selectedIds, setSelectedIds] = useState(new Set(cart.map(c => `${c.productId}-${c.size}`)));

  // Navigation tab offset (to avoid overlapping with floating BottomNav)
  const bottomNavHeight = 76;
  const bottomNavMargin = Math.max(insets.bottom, 14) + 8;
  const footerOffset = bottomNavHeight + bottomNavMargin + 10;

  const items = useMemo(() =>
    cart.map((c) => {
      const p = products.find((pr) => pr.id === c.productId);
      const key = `${c.productId}-${c.size}`;
      return p ? { ...p, size: c.size, quantity: c.quantity, isSelected: selectedIds.has(key), cartKey: key } : null;
    }).filter(Boolean),
    [cart, products, selectedIds]
  );

  const selectedItems = useMemo(() => items.filter(it => it.isSelected), [items]);

  const subtotal = useMemo(
    () => selectedItems.reduce((sum, it) => sum + it.price * it.quantity, 0),
    [selectedItems]
  );

  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : 250;
  const total = Math.max(0, subtotal + shipping - discountAmount);

  const progress = Math.min(subtotal / FREE_SHIPPING_THRESHOLD, 1);
  const remaining = FREE_SHIPPING_THRESHOLD - subtotal;

  const toggleSelectAll = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (selectedIds.size === cart.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(cart.map(c => `${c.productId}-${c.size}`)));
    }
  };

  const toggleItem = (key) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const next = new Set(selectedIds);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelectedIds(next);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <View style={{ width: 44 }} />{/* Placeholder for alignment */}
        <View style={styles.headerTitleCenter}>
          <Text style={styles.title}>Mi Carrito</Text>
          <Text style={styles.subtitle}>{items.length} artículos</Text>
        </View>
        <TouchableOpacity style={styles.iconBtn} onPress={toggleSelectAll}>
          <Ionicons 
            name={selectedIds.size === cart.length && cart.length > 0 ? "checkbox" : "square-outline"} 
            size={22} 
            color={selectedIds.size === cart.length && cart.length > 0 ? colors.primary : colors.textMuted} 
          />
        </TouchableOpacity>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: footerOffset + 180 },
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
                  ? "¡Tienes ENVÍO GRATIS en este pedido!" 
                  : `Añade RD$${remaining.toLocaleString()} para envío GRATIS`}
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
              <Text style={[styles.sectionTitle, { marginLeft: 16 }]}>Visto recientemente</Text>
              <RecentlyViewedRow onSelect={(p) => navigation.navigate('Detail', { product: p })} />
            </View>
          </>
        ) : (
          <View style={styles.itemsList}>
            {items.map(item => {
              return (
                <CartItem 
                  key={item.cartKey} 
                  item={item} 
                  onToggle={() => toggleItem(item.cartKey)} 
                />
              );
            })}
          </View>
        )}


        {items.length > 0 && (
          <View style={styles.summarySection}>
            <Text style={styles.sectionTitle}>Resumen del pedido</Text>
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal ({selectedItems.length} items)</Text>
                <Text style={styles.summaryValue}>{`RD$${subtotal.toLocaleString()}`}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Envío</Text>
                <Text style={[styles.summaryValue, shipping === 0 && { color: colors.success }]}>
                  {shipping === 0 ? 'GRATIS' : `RD$${shipping.toLocaleString()}`}
                </Text>
              </View>
              {discountAmount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Descuento</Text>
                  <Text style={[styles.summaryValue, { color: colors.dangerStrong }]}>{`-RD$${discountAmount.toLocaleString()}`}</Text>
                </View>
              )}
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total estimado</Text>
                <Text style={styles.totalValue}>{`RD$${total.toLocaleString()}`}</Text>
              </View>
            </View>

            <View style={styles.couponInputRow}>
              <Ionicons name="pricetag-outline" size={18} color={colors.textMuted} />
              <TextInput 
                placeholder="Código de cupón"
                style={styles.couponInput}
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity style={styles.couponApply}>
                <Text style={styles.couponApplyText}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <ServicesBanner />
        <PaymentMethods />
      </ScrollView>
      <View style={[styles.footer, { bottom: footerOffset, paddingBottom: spacing.md }]}>
        <View style={styles.footerTop}>
           <View>
              <Text style={styles.footerTotalLabel}>Total</Text>
              <Text style={styles.footerTotalValue}>{`RD$${total.toLocaleString()}`}</Text>
           </View>
           <Text style={styles.footerTaxInfo}>Impuestos incluidos</Text>
        </View>
        
        <TouchableOpacity
          style={[styles.checkout, (items.length === 0 || selectedItems.length === 0) && styles.checkoutDisabled]}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Checkout')}
          disabled={items.length === 0 || selectedItems.length === 0}
        >
          <Text style={styles.checkoutLabel}>Pagar ahora ({selectedItems.length})</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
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
  headerTitleCenter: { alignItems: 'center' },
  subtitle: { fontSize: 12, color: colors.textMuted, fontWeight: '500' },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontWeight: '800', fontSize: 18 },
  content: { padding: spacing.md },
  
  shippingBar: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shippingBarTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  shippingBarText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  barBg: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },

  itemsList: { marginBottom: spacing.lg },

  summarySection: { marginBottom: spacing.xl },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 12 },
  summaryCard: { backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  summaryLabel: { fontSize: 14, color: colors.textSecondary },
  summaryValue: { fontSize: 14, fontWeight: '700', color: colors.text },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 4 },
  totalLabel: { fontSize: 16, fontWeight: '800', color: colors.text },
  totalValue: { fontSize: 18, fontWeight: '900', color: colors.primary },

  couponInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 12, marginTop: 12, borderWidth: 1, borderColor: colors.border, height: 50 },
  couponInput: { flex: 1, height: '100%', marginLeft: 8, fontSize: 14, color: colors.text, fontWeight: '600' },
  couponApply: { backgroundColor: colors.text, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  couponApplyText: { color: '#fff', fontSize: 12, fontWeight: '800' },

  payments: { marginTop: spacing.lg, alignItems: 'center', gap: 12, paddingBottom: 20 },
  paymentsTitle: { color: colors.textMuted, fontWeight: '700', fontSize: 11, letterSpacing: 0.5 },
  paymentsRow: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
  payLogo: { width: 54, height: 36, borderRadius: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },

  footer: { 
    position: 'absolute', 
    left: 16, 
    right: 16, 
    paddingHorizontal: spacing.md, 
    paddingTop: spacing.md, 
    backgroundColor: colors.surface, 
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000', 
    shadowOpacity: 0.1, 
    shadowRadius: 15, 
    shadowOffset: { width: 0, height: 4 }, 
    elevation: 10 
  },
  footerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 },
  footerTotalLabel: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  footerTotalValue: { fontSize: 22, fontWeight: '900', color: colors.text },
  footerTaxInfo: { fontSize: 11, color: colors.textMuted },
  checkout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 18, shadowColor: colors.primary, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  checkoutDisabled: { backgroundColor: colors.border, shadowOpacity: 0 },
  checkoutLabel: { color: '#fff', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
});

export default CartScreen;
