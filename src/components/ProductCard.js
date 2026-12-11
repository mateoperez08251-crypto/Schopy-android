import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { radius, spacing } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from './Toast';
import QuickViewModal from './QuickViewModal';
import VariantModal from './VariantModal';
import OptimizedImage from './OptimizedImage';
import { resolveQuickAdd } from '../domain/productVariants';

const ProductCard = React.memo(({ product, onPress, onSelect, onQuickAdd, edgeToEdge = true, isRightColumn = false }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = useMemo(
    () => getStyles(colors, edgeToEdge, isRightColumn),
    [colors, edgeToEdge, isRightColumn]
  );

  const imgUri =
    product.imageUrl ||
    product.image ||
    (Array.isArray(product.images) ? product.images[0] : '') ||
    '';
  const isInWishlist = useStore((s) => (s.wishlistIds || []).includes(product.id));
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const addToCart = useStore((s) => s.addToCart);
  const showToast = useToast();
  const [quickOpen, setQuickOpen] = useState(false);
  const [variantOpen, setVariantOpen] = useState(false);
  const [variantInitial, setVariantInitial] = useState({ color: null, dimensions: {} });

  const priceNum = Number(product.price || 0);
  const origNum = Number(product.originalPrice || 0);
  const hasValidOriginal = origNum > priceNum && origNum > 0;
  const discount = hasValidOriginal
    ? Math.round(100 - (priceNum * 100) / origNum)
    : 0;
  const lowStock = product.stock != null && product.stock <= 5;
  const isFeatured = !!product.isTopStore;
  const isBestSeller = (product.sold || 0) >= 20;

  const handleCardPress = useCallback(() => {
    if (onSelect) {
      onSelect(product);
    } else {
      onPress?.();
    }
  }, [onSelect, onPress, product]);

  const handleAdd = useCallback(() => {
    const quick = resolveQuickAdd(product);
    if (quick.status === 'out_of_stock') {
      showToast('Este artículo está agotado', 'info');
      setQuickOpen(false);
      return;
    }
    if (quick.status === 'needs_selection') {
      setQuickOpen(false);
      setVariantInitial(quick.autoSelection || { color: null, dimensions: {} });
      setVariantOpen(true);
      return;
    }
    const res = addToCart(quick.payload);
    setQuickOpen(false);
    if (!res?.ok) {
      showToast(`Ya tienes el máximo disponible (${res?.maxAllowed ?? 0}) en tu carrito`, 'info');
      return;
    }
    showToast(
      res.capped ? `Añadimos ${res.addedQty} (máximo disponible)` : 'Añadido al carrito (x1)',
      'cart'
    );
    onQuickAdd?.(product);
  }, [addToCart, product, showToast, onQuickAdd]);

  return (
    <>
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.92}
        delayPressIn={0}
        onPress={handleCardPress}
        onLongPress={() => setQuickOpen(true)}
        delayLongPress={350}
      >
        <View style={styles.imageWrap}>
          {imgUri ? (
            <OptimizedImage
              uri={imgUri}
              alt={product.name || 'Producto en catálogo'}
              width={400}
              style={styles.image}
            />
          ) : (
            <View style={styles.imgFallback}>
              <Ionicons name="image-outline" size={24} color={colors.textMuted} />
            </View>
          )}
          {discount > 0 && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>-{discount}%</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.heart}
            delayPressIn={0}
            onPress={() => {
              const added = !isInWishlist;
              toggleWishlist(product.id);
              showToast(added ? 'Añadido a tus favoritos' : 'Eliminado de favoritos', added ? 'heart' : 'info');
            }}
          >
            <Ionicons
              name={isInWishlist ? 'heart' : 'heart-outline'}
              size={15}
              color={isInWishlist ? colors.dangerStrong : colors.textSecondary}
            />
          </TouchableOpacity>
          {lowStock && (
            <View style={styles.stockBadge}>
              <Text style={styles.stockText}>Quedan {product.stock}</Text>
            </View>
          )}
          {isFeatured && !lowStock && (
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredText}>¡TIENDA DURA!</Text>
            </View>
          )}
        </View>

        <View style={styles.contentBox}>
          <Text style={styles.name} numberOfLines={1}>{product.name}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>
              {`RD$ ${priceNum.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
            </Text>
            {hasValidOriginal ? (
              <Text style={styles.original}>
                {`RD$ ${origNum.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
              </Text>
            ) : null}
          </View>
          <View style={styles.statsRow}>
            <Text style={styles.statsText} numberOfLines={1}>
              {`${product.vendorName || 'Tienda verificada'} · Envío 24h`}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      {quickOpen ? (
        <QuickViewModal
          product={product}
          visible={quickOpen}
          onClose={() => setQuickOpen(false)}
          onView={handleCardPress}
          onAdd={handleAdd}
        />
      ) : null}

      {variantOpen ? (
        <VariantModal
          visible={variantOpen}
          onClose={() => setVariantOpen(false)}
          product={product}
          actionType="cart"
          initialColor={variantInitial.color}
          initialDimensions={variantInitial.dimensions}
          onConfirm={({ color, dimensions, size, qty }) => {
            const res = addToCart({
              productId: product.id,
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
              res.capped
                ? `Añadimos ${res.addedQty} (máximo disponible)`
                : `Añadido al carrito (x${res.addedQty})`,
              'cart'
            );
            onQuickAdd?.(product);
          }}
        />
      ) : null}
    </>
  );
});

const getStyles = (colors, edgeToEdge, isRightColumn) => StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: edgeToEdge ? 0 : 24,
    overflow: 'hidden',
    borderRightWidth: edgeToEdge ? (isRightColumn ? 0 : 1) : 1,
    borderBottomWidth: 1,
    borderTopWidth: edgeToEdge ? 0 : 1,
    borderLeftWidth: edgeToEdge ? 0 : 1,
    borderColor: colors.borderLight,
    ...(edgeToEdge ? {} : {
      shadowColor: colors.shadow,
      shadowOpacity: 0.05,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    }),
  },
  contentBox: {
    padding: 8,
    paddingTop: 8,
  },
  imageWrap: {
    backgroundColor: colors.surfaceDim,
    borderRadius: 0,
    overflow: 'hidden',
    aspectRatio: 17 / 20,
    position: 'relative',
  },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  imgFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 50,
  },
  discountText: { color: '#fff', fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceGlass,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  stockBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(38,38,41,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    alignItems: 'center',
  },
  stockText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  featuredBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7B5CFA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 3,
  },
  featuredText: {
    color: '#090909',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  name: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
    lineHeight: 20,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
  price: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 15,
    lineHeight: 20,
  },
  original: {
    color: colors.textStrike,
    fontSize: 12,
    textDecorationLine: 'line-through',
    fontWeight: '400',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  statsText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '400',
  },
  statsDot: {
    color: colors.textMuted,
    fontSize: 12,
  },
  bestSellerBadgeWrap: {
    flexDirection: 'row',
    marginTop: 5,
    marginBottom: 1,
  },
  bestSellerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  bestSellerText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
});

export default ProductCard;
