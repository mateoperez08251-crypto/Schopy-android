import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import OptimizedImage from '../components/OptimizedImage';
import VariantModal from '../components/VariantModal';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useToast } from '../components/Toast';
import { resolveQuickAdd } from '../domain/productVariants';

const fmtRD = (value) =>
  `RD$ ${Number(value || 0).toLocaleString('en-US', {
    maximumFractionDigits: 0,
  })}`;

const WishlistScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const products = useStore((s) => s.products || []);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const addToCart = useStore((s) => s.addToCart);

  const [activeCat, setActiveCat] = useState('Todos');
  const [variantTarget, setVariantTarget] = useState(null);

  const wishlistProducts = useMemo(
    () => products.filter((p) => Boolean(p.inWishlist)),
    [products]
  );

  const categories = useMemo(() => {
    const set = new Set();
    wishlistProducts.forEach((p) => {
      if (p.category) set.add(String(p.category));
    });
    const list = Array.from(set);
    if (list.length === 0) {
      return ['Todos', 'Moda', 'Belleza', 'Hogar'];
    }
    return ['Todos', ...list];
  }, [wishlistProducts]);

  const filtered = useMemo(() => {
    if (activeCat === 'Todos') return wishlistProducts;
    return wishlistProducts.filter(
      (p) => String(p.category || '').toLowerCase() === activeCat.toLowerCase()
    );
  }, [wishlistProducts, activeCat]);

  const handleAddAllToCart = useCallback(() => {
    if (filtered.length === 0) return;
    let added = 0;
    let needsSelection = 0;
    let outOfStock = 0;
    let cappedCount = 0;

    filtered.forEach((item) => {
      const quick = resolveQuickAdd(item);
      if (quick.status === 'out_of_stock') {
        outOfStock += 1;
        return;
      }
      if (quick.status === 'needs_selection') {
        needsSelection += 1;
        return;
      }
      const res = addToCart(quick.payload);
      if (res?.ok) {
        added += 1;
      } else {
        cappedCount += 1;
      }
    });

    const parts = [];
    if (added > 0) parts.push(`${added} ${added === 1 ? 'añadido' : 'añadidos'}`);
    if (needsSelection > 0) {
      parts.push(
        `${needsSelection} ${needsSelection === 1 ? 'requiere elegir opciones' : 'requieren elegir opciones'}`
      );
    }
    if (outOfStock > 0) parts.push(`${outOfStock} agotados`);
    if (cappedCount > 0) parts.push(`${cappedCount} en límite de stock`);
    showToast(
      parts.length > 0 ? parts.join(' · ') : 'Ningún producto pudo añadirse directamente',
      added > 0 ? 'cart' : 'info'
    );
  }, [filtered, addToCart, showToast]);

  const handleAddSingle = useCallback(
    (item) => {
      const quick = resolveQuickAdd(item);
      if (quick.status === 'out_of_stock') {
        showToast('Este artículo está agotado', 'info');
        return;
      }
      if (quick.status === 'needs_selection') {
        setVariantTarget({
          product: item,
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
    },
    [addToCart, showToast]
  );

  const handleRemoveFavorite = useCallback(
    (item) => {
      toggleWishlist(item.id);
      showToast('Quitado de favoritos', 'info');
    },
    [toggleWishlist, showToast]
  );

  const renderCard = useCallback(
    ({ item }) => {
      const price = Number(item.price || 0);
      const original = Number(item.originalPrice || 0);
      const discount =
        original > price ? Math.round(100 - (price * 100) / original) : 0;
      const imgUri = item.imageUrl || item.image;
      const hasLowStock = item.stock != null && item.stock > 0 && item.stock <= 5;
      const ratingNum = Number(item.rating || 0);
      const soldNum = Number(item.sold || 0);
      const quickState = resolveQuickAdd(item);
      const isOut = quickState.status === 'out_of_stock';
      const needsChoice = quickState.status === 'needs_selection';

      return (
        <View style={styles.cell}>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.imageWrap}
              activeOpacity={0.9}
              onPress={() => navigation.navigate('Detail', { id: item.id })}
            >
              {imgUri ? (
                <OptimizedImage
                  uri={imgUri}
                  alt={item.name || 'Producto favorito'}
                  width={400}
                  style={styles.cardImg}
                />
              ) : (
                <View style={styles.imgFallback}>
                  <Ionicons name="image-outline" size={28} color={colors.textMuted} />
                </View>
              )}

              {discount > 0 && (
                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>{`-${discount}%`}</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.heartBtn}
                onPress={() => handleRemoveFavorite(item)}
                accessibilityLabel={`Quitar ${item.name || 'producto'} de favoritos`}
                activeOpacity={0.8}
              >
                <Ionicons name="heart" size={18} color={colors.danger} />
              </TouchableOpacity>

              {item.isTopStore ? (
                <View style={styles.topStoreBadge}>
                  <Text style={styles.topStoreText}>¡TIENDA DURA!</Text>
                </View>
              ) : hasLowStock ? (
                <View style={styles.stockBadge}>
                  <Text style={styles.stockText}>{`Quedan ${item.stock}`}</Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <View style={styles.cardBody}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => navigation.navigate('Detail', { id: item.id })}
              >
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {item.name}
                </Text>
              </TouchableOpacity>

              <View style={styles.priceRow}>
                <Text style={styles.priceText}>{fmtRD(price)}</Text>
                {original > price && (
                  <Text style={styles.strikeText}>{fmtRD(original)}</Text>
                )}
              </View>

              {(ratingNum > 0 || soldNum > 0) && (
                <View style={styles.ratingRow}>
                  {ratingNum > 0 && (
                    <>
                      <Ionicons name="star" size={12} color={colors.warning} />
                      <Text style={styles.ratingText}>{ratingNum.toFixed(1)}</Text>
                    </>
                  )}
                  {soldNum > 0 && (
                    <Text style={styles.ratingText}>
                      {ratingNum > 0 ? `· ${soldNum} vendidos` : `${soldNum} vendidos`}
                    </Text>
                  )}
                </View>
              )}

              <TouchableOpacity
                style={[styles.addCartBtn, isOut && styles.addCartBtnDisabled]}
                onPress={() => handleAddSingle(item)}
                disabled={isOut}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={
                  isOut
                    ? `${item.name}, agotado`
                    : needsChoice
                    ? `Elegir opciones de ${item.name}`
                    : `Añadir ${item.name} al carrito`
                }
                accessibilityState={{ disabled: isOut }}
              >
                <Ionicons
                  name={isOut ? 'ban-outline' : needsChoice ? 'options-outline' : 'cart-outline'}
                  size={15}
                  color="#FFFFFF"
                />
                <Text style={styles.addCartText}>
                  {isOut ? 'Agotado' : needsChoice ? 'Elegir opciones' : 'Al carrito'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    },
    [colors, navigation, styles, handleAddSingle, handleRemoveFavorite]
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Contextual Header sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Volver atrás"
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Favoritos
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {`${filtered.length} ${filtered.length === 1 ? 'producto guardado' : 'productos guardados'}`}
            </Text>
          </View>
        </View>

        {filtered.length > 0 && (
          <TouchableOpacity
            style={styles.addAllBtn}
            onPress={handleAddAllToCart}
            activeOpacity={0.85}
          >
            <Ionicons name="cart-outline" size={16} color={colors.primaryDark} />
            <Text style={styles.addAllText}>Pasar todo</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
        ListHeaderComponent={
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {categories.map((cat) => {
              const active = activeCat === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setActiveCat(cat)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        }
        renderItem={renderCard}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="heart-outline" size={24} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Sin favoritos en esta lista</Text>
            <Text style={styles.emptySub}>
              Guarda productos mientras exploras para verlos aquí.
            </Text>
            <TouchableOpacity
              style={styles.emptyCta}
              onPress={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
              activeOpacity={0.85}
            >
              <Text style={styles.emptyCtaText}>Explorar catálogo</Text>
            </TouchableOpacity>
          </View>
        }
      />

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
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 10,
      gap: 10,
    },
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: {
      flex: 1,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    addAllBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      minHeight: 38,
    },
    addAllText: {
      color: colors.primaryDark,
      fontSize: 12.5,
      fontWeight: '700',
    },
    chipsRow: {
      paddingHorizontal: 20,
      paddingTop: 4,
      paddingBottom: 12,
      gap: 8,
    },
    chip: {
      paddingHorizontal: 14,
      minHeight: 34,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    chipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    columnWrapper: {
      gap: 0,
      marginBottom: 0,
    },
    cell: {
      width: '50%',
    },
    card: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 0,
      borderTopWidth: 1,
      borderRightWidth: 1,
      borderColor: colors.borderLight,
      overflow: 'hidden',
    },
    imageWrap: {
      aspectRatio: 4 / 5,
      backgroundColor: colors.surfaceDim,
      position: 'relative',
      overflow: 'hidden',
    },
    cardImg: {
      width: '100%',
      height: '100%',
    },
    imgFallback: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    discountBadge: {
      position: 'absolute',
      top: 8,
      left: 8,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    discountText: {
      color: '#FFFFFF',
      fontSize: 10.5,
      fontWeight: '700',
    },
    heartBtn: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surfaceGlass,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    topStoreBadge: {
      position: 'absolute',
      bottom: 8,
      left: 8,
      backgroundColor: colors.purple,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    topStoreText: {
      color: '#FFFFFF',
      fontSize: 9.5,
      fontWeight: '700',
    },
    stockBadge: {
      position: 'absolute',
      bottom: 8,
      left: 8,
      backgroundColor: colors.text,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    stockText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    cardBody: {
      padding: 10,
      gap: 6,
      flex: 1,
      justifyContent: 'space-between',
    },
    cardTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
      minHeight: 34,
    },
    priceRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 6,
      flexWrap: 'wrap',
    },
    priceText: {
      color: colors.primary,
      fontSize: 14.5,
      fontWeight: '800',
    },
    strikeText: {
      color: colors.textStrike,
      fontSize: 11.5,
      textDecorationLine: 'line-through',
    },
    ratingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    ratingText: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
    addCartBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 34,
      marginTop: 2,
    },
    addCartBtnDisabled: {
      backgroundColor: colors.borderStrong,
      opacity: 0.75,
    },
    addCartText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },

    emptyCard: {
      marginHorizontal: 20,
      marginTop: 16,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 24,
      alignItems: 'center',
      gap: 10,
    },
    emptyIconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    emptySub: {
      color: colors.textMuted,
      fontSize: 13,
      textAlign: 'center',
    },
    emptyCta: {
      marginTop: 4,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 20,
      minHeight: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyCtaText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },
  });

export default WishlistScreen;
