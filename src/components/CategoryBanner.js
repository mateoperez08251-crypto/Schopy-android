import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

import { useStore } from '../store/useStore';
import OptimizedImage from './OptimizedImage';

const LOCAL_CATEGORY_BANNERS = {
  'Electrónica': require('../../assets/brand/tile-ofertas.jpg'),
  'Moda': require('../../assets/brand/tile-moda.jpg'),
  'Hogar': require('../../assets/brand/tile-hogar.jpg'),
  'Belleza': require('../../assets/brand/tile-belleza.jpg'),
  'Juguetes': require('../../assets/brand/hero-confianza-rd.jpg'),
};

const CategoryBanner = ({ category }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);
  const rawCategories = useStore(s => s.rawCategories);

  const parentCat = rawCategories.find(c => c.name === category);
  
  // Fallbacks si la categoría aún no existe en Firestore
  const isFallbackCat = ['Electrónica', 'Hogar', 'Moda', 'Belleza', 'Juguetes'].includes(category);
  if (!parentCat && !isFallbackCat) return null;

  const subs = parentCat ? rawCategories.filter(c => c.parentId === parentCat.id).map(c => c.name) : [];
  const subText = subs.length > 0 ? subs.slice(0, 3).join(', ') + (subs.length > 3 ? ' y más' : '') : (parentCat?.description || 'Explora esta categoría');
  const remoteImageUrl = parentCat?.imageUrl || null;
  const localBanner = LOCAL_CATEGORY_BANNERS[category] || LOCAL_CATEGORY_BANNERS['Moda'];
  // Mapeamos el icon de react-icons a ionicons aproximado
  const ioniconMap = {
    'bag': 'cart',
    'tech': 'phone-portrait',
    'home': 'home',
    'sparkles': 'sparkles',
    'tag': 'pricetag'
  };
  const iconName = ioniconMap[parentCat?.icon] || 'apps';

  return (
    <View style={styles.card}>
      {remoteImageUrl ? (
        <OptimizedImage
          uri={remoteImageUrl}
          alt={`Banner de categoría ${category}`}
          width={800}
          style={styles.img}
        />
      ) : (
        <Image
          source={localBanner}
          style={styles.img}
          resizeMode="cover"
          accessible={true}
          accessibilityRole="image"
          accessibilityLabel={`Banner de categoría ${category}`}
          alt={`Banner de categoría ${category}`}
        />
      )}
      <View style={styles.overlay} />
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Ionicons name={iconName} size={20} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{category}</Text>
          <Text style={styles.sub}>{subText}</Text>
        </View>
      </View>
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  card: {
    height: 110,
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.text,
  },
  img: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20,20,20,0.55)',
  },
  content: {
    flex: 1,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  name: { color: '#fff', fontWeight: '900', fontSize: 22, letterSpacing: -0.3 },
  sub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },
});

export default CategoryBanner;
