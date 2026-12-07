import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from "../theme/ThemeProvider";
import { radius, spacing } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from './Toast';
import QuickViewModal from './QuickViewModal';
import { Shimmer } from './Skeleton';
import OptimizedImage from './OptimizedImage';

const ProductCard = React.memo(({ product, onPress, onQuickAdd }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = useMemo(() => getStyles(colors), [colors]);

  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const addToCart = useStore((s) => s.addToCart);
  const showToast = useToast();
  const [quickOpen, setQuickOpen] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const discount = product.originalPrice
    ? Math.round(100 - (product.price * 100) / product.originalPrice)
    : 0;
  const lowStock = product.stock != null && product.stock <= 5;
  const isFeatured = !!product.isTopStore;
  const isBestSeller = (product.sold || 0) >= 20;

  const handleAdd = useCallback(() => {
    addToCart(product.id, 'L', 1);
    showToast(`Añadido al carrito (x1)`, 'cart');
    setQuickOpen(false);
    onQuickAdd?.(product);
  }, [addToCart, product, showToast, onQuickAdd]);

  return (
    <>
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.92}
        onPress={onPress}
        onLongPress={() => setQuickOpen(true)}
        delayLongPress={350}
      >
        <View style={styles.imageWrap}>
          {imageLoading && (
            <View style={StyleSheet.absoluteFill}>
              <Shimmer style={{ flex: 1 }} tone="silver" />
            </View>
          )}
          {(product.imageUrl || product.image) ? (
            <OptimizedImage
              uri={product.imageUrl || product.image}
              alt={product.name || 'Producto en catálogo'}
              width={400}
              style={[styles.image, imageLoading && { opacity: 0 }]}
              onLoad={() => setImageLoading(false)}
            />
          ) : null}
          {discount > 0 && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>-{discount}%</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.heart}
            onPress={() => {
              toggleWishlist(product.id);
              const added = !product.inWishlist;
              showToast(added ? 'Añadido a tus favoritos' : 'Eliminado de favoritos', added ? 'heart' : 'info');
            }}
          >
            <Ionicons
              name={product.inWishlist ? 'heart' : 'heart-outline'}
              size={15}
              color={product.inWishlist ? colors.dangerStrong : colors.textSecondary}
            />
          </TouchableOpacity>
          {lowStock && (
            <View style={styles.stockBadge}>
              <Text style={styles.stockText}>Quedan {product.stock}</Text>
            </View>
          )}
          {isFeatured && !lowStock && (
            <View style={styles.featuredBadge}>
              <Ionicons name="flame" size={11} color="#fff" />
              <Text style={styles.featuredText}>¡TIENDA DURA!</Text>
            </View>
          )}
        </View>

        <View style={styles.contentBox}>
          <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
          
          {isBestSeller && (
            <View style={styles.bestSellerBadgeWrap}>
              <LinearGradient
                colors={['#FF6B6B', '#FF8E53']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.bestSellerBadge}
              >
                <Ionicons name="flame" size={9} color="#fff" style={{ marginRight: 2 }} />
                <Text style={styles.bestSellerText}>MÁS VENDIDO</Text>
              </LinearGradient>
            </View>
          )}

          <View style={styles.priceRow}>
            <Text style={styles.price}>
              {`RD$ ${Number(product.price || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
            </Text>
            {product.originalPrice && (
              <Text style={styles.original}>
                {`RD$ ${Number(product.originalPrice).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
              </Text>
            )}
          </View>
          <View style={styles.statsRow}>
            <Ionicons name="star" size={11} color={colors.warning} />
            <Text style={styles.statsText}>
              {product.rating != null && !isNaN(product.rating) ? Number(product.rating).toFixed(1) : '0.0'}
            </Text>
            <Text style={styles.statsDot}>•</Text>
            <Text style={styles.statsText} numberOfLines={1}>
              {product.vendorName ? `${product.vendorName} · ${product.sold || 0} vend.` : `${product.sold || 0} vend.`}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <QuickViewModal
        product={product}
        visible={quickOpen}
        onClose={() => setQuickOpen(false)}
        onView={onPress}
        onAdd={handleAdd}
      />
    </>
  );
});

const getStyles = colors => StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  contentBox: {
    padding: 12,
    paddingTop: 10,
  },
  imageWrap: {
    backgroundColor: colors.surfaceDim,
    borderRadius: 0,
    overflow: 'hidden',
    aspectRatio: 0.85, // Taller images
    position: 'relative',
  },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  discountBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  discountText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  heart: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceGlass,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  stockBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(44,44,44,0.82)',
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
    backgroundColor: '#7B5CFA', // Purple to make it stand out from the red/orange
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 3,
    shadowColor: '#7B5CFA',
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  featuredText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  name: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 13,
    letterSpacing: -0.1,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
  price: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: -0.3,
  },
  original: {
    color: colors.textStrike,
    fontSize: 11,
    textDecorationLine: 'line-through',
    fontWeight: '400',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  statsText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  statsDot: {
    color: colors.borderStrong,
    fontSize: 10,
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
