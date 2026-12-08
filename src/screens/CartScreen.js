import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import CartItem from '../components/CartItem';
import EmptyState from '../components/EmptyState';
import RecentlyViewedRow from '../components/RecentlyViewedRow';
import OptimizedImage from '../components/OptimizedImage';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius, layout } from '../theme/spacing';
import { useToast } from '../components/Toast';

const FREE_SHIPPING_THRESHOLD = 1500;

const CartScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const discountAmount = useStore((s) => s.discountAmount);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const addToCart = useStore((s) => s.addToCart);
  const getRecommendations = useStore((s) => s.getRecommendations);

  const [selectedIds, setSelectedIds] = useState(
    () => new Set(cart.map((c) => `${c.productId}-${c.size}`))
  );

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

  const recommendedItems = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.productId));
    const recs = getRecommendations(8).filter((p) => !inCartIds.has(p.id));
    const pool = recs.length >= 2 ? recs : products.filter((p) => !inCartIds.has(p.id));
    return (pool.length > 0 ? pool : products).slice(0, 4);
  }, [cart, products, getRecommendations]);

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
          { paddingBottom: footerOffset + 136 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {items.length === 0 ? (
          <View style={styles.paddedStack}>
            <EmptyState
              icon="bag-handle-outline"
              title="Tu carrito está vacío"
              subtitle={`Aún no has añadido ningún producto.\n¡Explora y encuentra algo que te encante!`}
              ctaLabel="Explorar productos"
              onCta={() => navigation.navigate('Home')}
            />
            <View style={{ width: '100%', marginTop: 12 }}>
              <Text style={styles.sectionTitle}>Visto recientemente</Text>
              <RecentlyViewedRow onSelect={(p) => navigation.navigate('Detail', { id: p.id })} />
            </View>
          </View>
        ) : (
          <View style={styles.paddedStack}>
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
                const freeShipStore = group.subtotal >= FREE_SHIPPING_THRESHOLD;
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

                    <View>
                      {group.items.map((item, idx) => (
                        <CartItem
                          key={item.cartKey}
                          item={item}
                          showDivider={idx < group.items.length - 1}
                          onToggle={() => toggleItem(item.cartKey)}
                          onOpenDetail={() => navigation.navigate('Detail', { id: item.id })}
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
                            navigation.navigate('Tabs', { screen: 'Shopping' });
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
          </View>
        )}

        {/* Recommended Items Edge-to-Edge Section (Stitch) */}
        {recommendedItems.length > 0 ? (
          <View style={styles.recSection}>
            <View style={styles.recHeader}>
              <Text style={styles.cardHeading}>También te podría gustar</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
                hitSlop={8}
              >
                <Text style={styles.privacyLink}>Ver más</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.recGrid}>
              {recommendedItems.map((rec) => {
                const recOrig =
                  rec.originalPrice && Number(rec.originalPrice) > Number(rec.price || 0)
                    ? Number(rec.originalPrice)
                    : null;
                const recDisc = recOrig
                  ? Math.round(100 - (Number(rec.price || 0) * 100) / recOrig)
                  : 0;
                const defaultSize = rec.dimensiones?.tallas?.[0] || 'M';
                return (
                  <View key={rec.id} style={styles.recCard}>
                    <TouchableOpacity
                      style={styles.recImageWrap}
                      activeOpacity={0.9}
                      onPress={() => navigation.navigate('Detail', { id: rec.id })}
                    >
                      {rec.imageUrl || rec.image ? (
                        <OptimizedImage
                          uri={rec.imageUrl || rec.image}
                          alt={rec.name || 'Producto recomendado'}
                          width={360}
                          style={styles.recImage}
                        />
                      ) : null}
                      {recDisc > 0 ? (
                        <View style={styles.recBadge}>
                          <Text style={styles.recBadgeText}>{`-${recDisc}%`}</Text>
                        </View>
                      ) : null}
                    </TouchableOpacity>

                    <View style={styles.recBody}>
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => navigation.navigate('Detail', { id: rec.id })}
                      >
                        <Text style={styles.recTitle} numberOfLines={1}>
                          {rec.name}
                        </Text>
                      </TouchableOpacity>
                      <View style={styles.recPriceRow}>
                        <Text style={styles.recPrice}>
                          {`RD$ ${Number(rec.price || 0).toLocaleString('en-US', {
                            maximumFractionDigits: 2,
                          })}`}
                        </Text>
                        {recOrig ? (
                          <Text style={styles.recStrike}>
                            {`RD$ ${recOrig.toLocaleString('en-US', {
                              maximumFractionDigits: 2,
                            })}`}
                          </Text>
                        ) : null}
                      </View>
                      <TouchableOpacity
                        style={styles.recAddBtn}
                        activeOpacity={0.85}
                        onPress={() => {
                          addToCart(rec.id, defaultSize, 1);
                          showToast('Añadido al carrito', 'cart');
                        }}
                      >
                        <Text style={styles.recAddText}>+ Agregar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Sticky Bottom Checkout Bar above BottomNav */}
      <View style={[styles.footer, { bottom: footerOffset }]}>
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.footerTotalLabel}>Total a pagar</Text>
          <Text style={styles.footerTotalValue}>
            {`RD$ ${total.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
          </Text>
          {totalSavings > 0 ? (
            <Text style={styles.footerSavings}>
              {`Ahorras RD$ ${totalSavings.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
            </Text>
          ) : (
            <Text style={styles.footerTaxInfo}>ITBIS incluido</Text>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.checkout,
            (items.length === 0 || selectedItems.length === 0) && styles.checkoutDisabled,
          ]}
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

const getStyles = (colors) =>
  StyleSheet.create({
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
    title: { color: colors.text, fontWeight: '700', fontSize: 16 },
    content: { paddingHorizontal: 0, paddingTop: 16, gap: 16 },
    paddedStack: { paddingHorizontal: layout.screenPadding, gap: 16 },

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
    selectedCount: { color: colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] },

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
      paddingHorizontal: 16,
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
      fontSize: 14,
      fontWeight: '600',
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
    storeFooter: {
      backgroundColor: colors.surfaceDim,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingHorizontal: 16,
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
      fontVariant: ['tabular-nums'],
    },

    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 8 },
    cardHeading: { fontSize: 16, fontWeight: '700', color: colors.text },
    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.borderLight,
      gap: 10,
    },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    summaryLabel: { fontSize: 14, color: colors.textSecondary },
    summaryValue: { fontSize: 14, fontWeight: '600', color: colors.text, fontVariant: ['tabular-nums'] },
    totalRow: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 10,
      marginTop: 2,
    },
    totalLabel: { fontSize: 16, fontWeight: '700', color: colors.text },
    totalValue: { fontSize: 18, fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] },
    shieldNote: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingTop: 2,
    },
    shieldNoteText: { color: colors.textMuted, fontSize: 12 },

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
    privacyLink: { color: colors.primary, fontSize: 12, fontWeight: '600' },
    protectionRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      paddingBottom: 10,
    },
    protectionTitle: { fontSize: 12.5, fontWeight: '600', color: colors.text },
    protectionSub: { fontSize: 12, color: colors.textSecondary, lineHeight: 17, marginTop: 2 },

    recSection: { gap: 10 },
    recHeader: {
      paddingHorizontal: layout.screenPadding,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    recGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    recCard: {
      width: '50%',
      backgroundColor: colors.surface,
      borderRadius: 0,
      borderRightWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.borderLight,
      overflow: 'hidden',
    },
    recImageWrap: {
      aspectRatio: 17 / 20,
      backgroundColor: colors.surfaceDim,
      position: 'relative',
    },
    recImage: {
      width: '100%',
      height: '100%',
    },
    recBadge: {
      position: 'absolute',
      top: 8,
      left: 8,
      backgroundColor: colors.primary,
      borderRadius: 50,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    recBadgeText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },
    recBody: {
      padding: 10,
      gap: 6,
    },
    recTitle: {
      color: colors.text,
      fontSize: 12.5,
      fontWeight: '600',
    },
    recPriceRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 6,
      flexWrap: 'wrap',
    },
    recPrice: {
      color: colors.primary,
      fontSize: 15,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    recStrike: {
      color: colors.textStrike,
      fontSize: 12,
      textDecorationLine: 'line-through',
      fontVariant: ['tabular-nums'],
    },
    recAddBtn: {
      minHeight: 36,
      borderRadius: 50,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    recAddText: {
      color: colors.primaryDark,
      fontSize: 12,
      fontWeight: '600',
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
    footerTotalLabel: { fontSize: 12, color: colors.textMuted, fontWeight: '400' },
    footerTotalValue: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.primary,
      fontVariant: ['tabular-nums'],
    },
    footerSavings: {
      fontSize: 11,
      color: colors.success,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    footerTaxInfo: { fontSize: 11, color: colors.textMuted },
    checkout: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 18,
      minHeight: 48,
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 4,
    },
    checkoutDisabled: { backgroundColor: colors.borderStrong, shadowOpacity: 0 },
    checkoutLabel: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  });

export default CartScreen;
