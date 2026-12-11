import React, { useMemo, useState, useEffect, useRef } from 'react';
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
import VariantModal from '../components/VariantModal';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius, layout } from '../theme/spacing';
import { useToast } from '../components/Toast';
import { db } from '../config/firebaseConfig';
import {
  computeOrderQuote,
  loadClientShippingConfig,
  resolveShippingQuote,
} from '../domain/orderPricing';
import { enrichCartLines, resolveQuickAdd } from '../domain/productVariants';

const CartScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const address = useStore((s) => s.address);
  const discountCode = useStore((s) => s.discountCode);
  const discountAmount = useStore((s) => s.discountAmount);
  const couponRule = useStore((s) => s.couponRule);
  const removeCartLines = useStore((s) => s.removeCartLines);
  const addToCart = useStore((s) => s.addToCart);
  const getRecommendations = useStore((s) => s.getRecommendations);
  const [variantTarget, setVariantTarget] = useState(null);
  const [shippingCfg, setShippingCfg] = useState({
    shippingZones: [],
    shippingCompanies: [],
    globalSettings: null,
  });

  useEffect(() => {
    let cancelled = false;
    loadClientShippingConfig(db).then((cfg) => {
      if (!cancelled && cfg) setShippingCfg(cfg);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const baseItems = useMemo(() => enrichCartLines(cart, products), [cart, products]);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const knownKeysRef = useRef(new Set());

  useEffect(() => {
    const validKeys = new Set(baseItems.map((it) => it.lineKey));
    const newlyAddedKeys = baseItems
      .filter((it) => !knownKeysRef.current.has(it.lineKey) && !it.isOutOfStock)
      .map((it) => it.lineKey);

    setSelectedIds((prev) => {
      const next = new Set();
      prev.forEach((k) => {
        if (validKeys.has(k)) next.add(k);
      });
      newlyAddedKeys.forEach((k) => next.add(k));
      return next;
    });

    knownKeysRef.current = validKeys;
  }, [baseItems]);

  const bottomNavHeight = 76;
  const bottomNavMargin = Math.max(insets.bottom, 14) + 8;
  const footerOffset = bottomNavHeight + bottomNavMargin + 10;

  const items = useMemo(
    () =>
      baseItems.map((it) => ({
        ...it,
        isSelected: selectedIds.has(it.lineKey),
      })),
    [baseItems, selectedIds]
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

  const cartQuote = useMemo(
    () =>
      computeOrderQuote({
        items: selectedItems,
        couponCode: discountCode,
        couponDoc: couponRule,
        shippingZones: shippingCfg.shippingZones,
        shippingCompanies: shippingCfg.shippingCompanies,
        globalSettings: shippingCfg.globalSettings,
        destinationProvincia: address?.provincia || '',
        destinationCity: address?.city || '',
        destinationProvinciaId: address?.provinciaId || null,
      }),
    [selectedItems, discountCode, couponRule, shippingCfg, address]
  );

  const subtotal = cartQuote.subtotal;
  const offerSavings = cartQuote.offerSavings;
  const activeDiscount = couponRule ? cartQuote.discount : Number(discountAmount || 0);
  const shippingQuote = cartQuote.shippingQuote;
  const shipping = shippingQuote.cost;
  const total = Math.max(0, subtotal - activeDiscount + shipping);
  const totalSavings = offerSavings + activeDiscount;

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
    removeCartLines(selectedItems.map((it) => it.lineKey));
    setSelectedIds(new Set());
    showToast('Artículos eliminados del carrito', 'info');
  };

  const handleQuickAddRec = (rec) => {
    const quick = resolveQuickAdd(rec);
    if (quick.status === 'out_of_stock') {
      showToast('Este artículo está agotado', 'info');
      return;
    }
    if (quick.status === 'needs_selection') {
      setVariantTarget({
        product: rec,
        initialColor: quick.autoSelection?.color || null,
        initialDimensions: quick.autoSelection?.dimensions || {},
      });
      return;
    }
    const res = addToCart(quick.payload);
    if (!res?.ok) {
      showToast(`Ya tienes el máximo disponible (${res?.maxAllowed ?? 0}) en tu carrito`, 'info');
      return;
    }
    showToast(
      res.capped ? `Añadimos ${res.addedQty} (máximo disponible)` : 'Añadido al carrito',
      'cart'
    );
  };

  const handleCheckout = () => {
    if (items.length === 0 || selectedItems.length === 0) return;
    const stockIssue = selectedItems.find((it) => it.isOutOfStock || it.exceedsStock);
    if (stockIssue) {
      showToast(
        'Ajusta o desmarca los artículos sin stock suficiente antes de pagar.',
        'info'
      );
      return;
    }
    navigation.navigate('Checkout', {
      selectedLineKeys: selectedItems.map((it) => it.lineKey),
    });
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
                const groupShip = resolveShippingQuote({
                  subtotal: group.subtotal,
                  destinationProvincia: address?.provincia || '',
                  destinationCity: address?.city || '',
                  destinationProvinciaId: address?.provinciaId || null,
                  shippingZones: shippingCfg.shippingZones,
                  shippingCompanies: shippingCfg.shippingCompanies,
                  globalSettings: shippingCfg.globalSettings,
                });
                const freeShipStore = !groupShip.pendingAddress && groupShip.isFree;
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
                          {freeShipStore ? 'Envío gratis' : 'Envío automático'}
                        </Text>
                      </View>
                    </View>

                    <View>
                      {group.items.map((item, idx) => (
                        <CartItem
                          key={item.lineKey}
                          item={item}
                          showDivider={idx < group.items.length - 1}
                          onToggle={() => toggleItem(item.lineKey)}
                          onOpenDetail={() => navigation.navigate('Detail', { id: item.id })}
                          onLimitReached={(it) =>
                            showToast(
                              it.effectiveStock != null
                                ? `Máximo ${it.effectiveStock} disponibles en stock`
                                : 'Cantidad máxima alcanzada',
                              'info'
                            )
                          }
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
                <Text style={[styles.summaryValue, !shippingQuote.pendingAddress && shipping === 0 && { color: colors.success }]}>
                  {shippingQuote.pendingAddress
                    ? 'Según dirección'
                    : shipping === 0
                      ? 'Gratis'
                      : `RD$ ${shipping.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                </Text>
              </View>
              {activeDiscount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Cupón aplicado</Text>
                  <Text style={[styles.summaryValue, { color: colors.success }]}>
                    {`-RD$ ${Number(activeDiscount).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                  </Text>
                </View>
              )}
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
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
                    Si no te queda o no es lo que esperabas, lo cambias o devuelves gratis con recolección asignada automáticamente.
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
                const recQuick = resolveQuickAdd(rec);
                const recOut = recQuick.status === 'out_of_stock';
                const recNeedsChoice = recQuick.status === 'needs_selection';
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
                        style={[styles.recAddBtn, recOut && styles.recAddBtnDisabled]}
                        activeOpacity={0.85}
                        disabled={recOut}
                        onPress={() => handleQuickAddRec(rec)}
                      >
                        <Text style={[styles.recAddText, recOut && { color: colors.textMuted }]}>
                          {recOut ? 'Agotado' : recNeedsChoice ? 'Elegir opciones' : '+ Agregar'}
                        </Text>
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
          ) : shippingQuote.pendingAddress ? (
            <Text style={styles.footerTaxInfo}>Envío según tu dirección</Text>
          ) : null}
        </View>

        <TouchableOpacity
          style={[
            styles.checkout,
            (items.length === 0 || selectedItems.length === 0) && styles.checkoutDisabled,
          ]}
          activeOpacity={0.85}
          onPress={handleCheckout}
          disabled={items.length === 0 || selectedItems.length === 0}
        >
          <Text style={styles.checkoutLabel}>{`Continuar al pago (${selectedItems.length})`}</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {variantTarget ? (
        <VariantModal
          visible={!!variantTarget}
          onClose={() => setVariantTarget(null)}
          product={variantTarget.product}
          actionType="cart"
          initialColor={variantTarget.initialColor}
          initialDimensions={variantTarget.initialDimensions}
          onConfirm={({ color, dimensions, size, qty }) => {
            const res = addToCart({
              productId: variantTarget.product.id,
              color,
              dimensions,
              size,
              quantity: qty,
            });
            if (!res?.ok) {
              showToast(
                `Ya tienes el máximo disponible (${res?.maxAllowed ?? 0}) en tu carrito`,
                'info'
              );
              return;
            }
            showToast(
              res.capped ? `Añadimos ${res.addedQty} (máximo disponible)` : 'Añadido al carrito',
              'cart'
            );
          }}
        />
      ) : null}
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
    recAddBtnDisabled: {
      backgroundColor: colors.surfaceDim,
      borderColor: colors.border,
      opacity: 0.7,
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
