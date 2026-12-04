import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ImageBackground,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';

// Defined before component — avoids Hermes const TDZ on some builds
const getStyles = (colors) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  banner: {
    flex: 1,
    height: 172,
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  bannerEmpty: {
    backgroundColor: colors.primarySoft,
  },
  fill: {
    flex: 1,
  },
  img: {
    borderRadius: radius.card,
    resizeMode: 'cover',
  },
  gradTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 90,
  },
  gradBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
  },
  priceRow: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  price: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  priceOld: {
    color: 'rgba(255,255,255,0.60)',
    fontSize: 11,
    fontWeight: '400',
    textDecorationLine: 'line-through',
  },
  pill: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    shadowColor: 'rgba(0,0,0,0.35)',
    shadowOpacity: 1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  pillText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  skeleton: {
    backgroundColor: colors.primarySoft,
  },
});

const PromoBannerPair = ({ products, onBestSellers, onFlashSales }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const bestProduct = useMemo(() => {
    if (!products || products.length === 0) return null;
    return products[Math.floor(Math.random() * Math.min(products.length, 10))];
  }, [products.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const flashProduct = useMemo(() => {
    if (!products || products.length === 0) return null;
    const discounted = products.filter(p => p.originalPrice > p.price);
    const pool = discounted.length > 0 ? discounted : products;
    return pool[Math.floor(Math.random() * Math.min(pool.length, 10))];
  }, [products.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderBanner = (product, label, icon, onPress) => (
    <TouchableOpacity
      style={[styles.banner, !product && styles.bannerEmpty]}
      onPress={onPress}
      activeOpacity={0.88}
    >
      {product ? (
        <ImageBackground
          source={{ uri: product.imageUrl || product.image }}
          style={styles.fill}
          imageStyle={styles.img}
        >
          <LinearGradient
            colors={['rgba(0,0,0,0.58)', 'rgba(0,0,0,0.00)']}
            style={styles.gradTop}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.00)', 'rgba(0,0,0,0.62)']}
            style={styles.gradBottom}
          />
          <View style={styles.pill}>
            <Ionicons name={icon} size={11} color="#fff" />
            <Text style={styles.pillText}>{label}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.price}>
              ${product.price?.toLocaleString('es-DO')}
            </Text>
            {product.originalPrice > product.price && (
              <Text style={styles.priceOld}>
                ${product.originalPrice?.toLocaleString('es-DO')}
              </Text>
            )}
          </View>
        </ImageBackground>
      ) : (
        <View style={[styles.fill, styles.skeleton]}>
          <View style={styles.pill}>
            <Ionicons name={icon} size={11} color="#fff" />
            <Text style={styles.pillText}>{label}</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.row}>
      {renderBanner(bestProduct,  'MÁS VENDIDO',       'trending-up-outline', onBestSellers)}
      {renderBanner(flashProduct, 'OFERTAS RELÁMPAGO', 'flash',               onFlashSales)}
    </View>
  );
};

export default PromoBannerPair;
