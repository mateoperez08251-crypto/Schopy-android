import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  FlatList,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import { radius, spacing } from '../theme/spacing';

const { width: SCREEN_W } = Dimensions.get('window');

// ─── Insignia "Más Vendido" ────────────────────────────────────────────────
const BestSellerBadge = ({ rank, colors, size = 'normal' }) => {
  const isTop3 = rank <= 3;
  const medals = ['🥇', '🥈', '🥉'];
  
  // Metales más realistas
  const bgColors = [
    ['#FFF7B0', '#FFD700', '#B8860B'], // Oro
    ['#FFFFFF', '#E0E0E0', '#8E8E8E'], // Plata
    ['#FFA07A', '#CD7F32', '#8B4513'], // Bronce
  ];

  if (isTop3) {
    return (
      <View style={[badgeS.medalShadow, size === 'small' && badgeS.medalShadowSmall]}>
        <LinearGradient
          colors={bgColors[rank - 1]}
          start={{ x: 0.1, y: 0.1 }}
          end={{ x: 0.9, y: 0.9 }}
          style={[badgeS.medalWrap, size === 'small' && badgeS.medalSmall]}
        >
          {/* Inner shadow effect at top */}
          <View style={badgeS.medalHighlight} />
          
          <Text style={[badgeS.medal, size === 'small' && badgeS.medalTextSmall]}>
            {medals[rank - 1]}
          </Text>
          <Text style={[badgeS.medalLabel, size === 'small' && badgeS.medalLabelSmall]}>
            TOP {rank}
          </Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={[badgeS.rankPill, size === 'small' && badgeS.rankPillSmall, { backgroundColor: colors.surfaceDim, borderColor: colors.borderLight }]}>
      <View style={badgeS.innerShadow} />
      <Ionicons name="flame" size={size === 'small' ? 10 : 12} color={colors.primary} />
      <Text style={[badgeS.rankNum, size === 'small' && badgeS.rankNumSmall, { color: colors.primary }]}>
        #{rank}
      </Text>
    </View>
  );
};

const badgeS = StyleSheet.create({
  medalShadow: {
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
    borderRadius: 20,
  },
  medalShadowSmall: {
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  medalWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    overflow: 'hidden',
  },
  medalHighlight: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: '50%',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  medalSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  medal: { fontSize: 14, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  medalTextSmall: { fontSize: 11 },
  medalLabel: { fontSize: 11, fontWeight: '900', color: '#fff', letterSpacing: 0.5, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  medalLabelSmall: { fontSize: 9 },
  rankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 3,
    borderWidth: 1,
    overflow: 'hidden',
  },
  innerShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: 2,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  rankPillSmall: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 12,
  },
  rankNum: { fontSize: 12, fontWeight: '900', textShadowColor: 'rgba(255,255,255,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  rankNumSmall: { fontSize: 10 },
});

// ─── Sold progress bar ─────────────────────────────────────────────────────
const SoldBar = ({ sold, maxSold, colors }) => {
  const pct = maxSold > 0 ? Math.min((sold / maxSold) * 100, 100) : 0;
  return (
    <View style={soldS.wrap}>
      <View style={[soldS.trackOuter, { backgroundColor: colors.surfaceDim, borderColor: colors.borderLight }]}>
        <View style={soldS.trackInnerShadow} />
        <LinearGradient
          colors={['#FFD194', '#FF7E5F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[soldS.fill, { width: `${pct}%` }]}
        >
          {/* Brillo en la barra líquida */}
          <View style={soldS.fillHighlight} />
        </LinearGradient>
      </View>
      <Text style={[soldS.label, { color: colors.textMuted }]}>
        {sold} vendidos
      </Text>
    </View>
  );
};

const soldS = StyleSheet.create({
  wrap: { marginTop: 10, gap: 5 },
  trackOuter: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    borderWidth: 1,
    borderBottomWidth: 0, // simula hueco
  },
  trackInnerShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: 3,
    backgroundColor: 'rgba(0,0,0,0.1)',
    zIndex: 1,
  },
  fill: { height: '100%', borderRadius: 5, overflow: 'hidden' },
  fillHighlight: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: '40%',
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  label: { fontSize: 11, fontWeight: '800' },
});

// ─── Category Pill ─────────────────────────────────────────────────────────
const CategoryPill = ({ label, active, onPress, colors, count }) => {
  return (
    <TouchableOpacity
      style={[
        pillS.pillOuter,
        active && pillS.pillActiveOuter,
        { backgroundColor: active ? colors.primary : colors.surface }
      ]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <LinearGradient
        colors={active ? [colors.primary, colors.primaryDark || '#d32f2f'] : [colors.surface, colors.surfaceDim]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={pillS.pillInner}
      >
        {/* Highlight de botón levantado */}
        {!active && <View style={pillS.pillHighlight} />}
        {active && <View style={pillS.pillInnerShadow} />}

        <Text style={[pillS.label, { color: active ? '#fff' : colors.text }]}>{label}</Text>
        {count > 0 && (
          <View style={[pillS.count, { backgroundColor: active ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.06)' }]}>
            <View style={pillS.countInnerShadow} />
            <Text style={[pillS.countText, { color: active ? '#fff' : colors.textMuted }]}>{count}</Text>
          </View>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
};

const pillS = StyleSheet.create({
  pillOuter: {
    borderRadius: 22,
    marginRight: 10,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  pillActiveOuter: {
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
    borderBottomWidth: 0,
    transform: [{ translateY: 1.5 }],
  },
  pillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    overflow: 'hidden',
  },
  pillHighlight: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: '40%',
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  pillInnerShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: 4,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  label: { fontSize: 13, fontWeight: '800', textShadowColor: 'rgba(255,255,255,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  count: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    alignItems: 'center',
    overflow: 'hidden',
  },
  countInnerShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: 2,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  countText: { fontSize: 10, fontWeight: '900' },
});

// ─── Hero Stats Banner ─────────────────────────────────────────────────────
const HeroStats = ({ totalProducts, totalSold, topCategory, colors }) => (
  <View style={heroS.bezel}>
    <LinearGradient
      colors={['#1a1a1a', '#0a0a0a']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={heroS.screen}
    >
      {/* Reflejo de cristal de pantalla */}
      <LinearGradient
        colors={['rgba(255,255,255,0.1)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      
      <View style={heroS.row}>
        <View style={heroS.stat}>
          <View style={heroS.iconBox}>
            <View style={heroS.iconInnerShadow} />
            <Ionicons name="trending-up" size={18} color="#00ffcc" style={heroS.glowIcon} />
          </View>
          <Text style={[heroS.statValue, { color: '#00ffcc' }]}>{totalProducts}</Text>
          <Text style={heroS.statLabel}>PRODUCTOS</Text>
        </View>
        
        <View style={heroS.divider} />
        
        <View style={heroS.stat}>
          <View style={heroS.iconBox}>
            <View style={heroS.iconInnerShadow} />
            <Ionicons name="cart" size={18} color="#ffcc00" style={heroS.glowIcon} />
          </View>
          <Text style={[heroS.statValue, { color: '#ffcc00' }]}>{totalSold.toLocaleString()}</Text>
          <Text style={heroS.statLabel}>VENTAS TOTALES</Text>
        </View>
        
        <View style={heroS.divider} />
        
        <View style={heroS.stat}>
          <View style={heroS.iconBox}>
            <View style={heroS.iconInnerShadow} />
            <Ionicons name="trophy" size={18} color="#ff3366" style={heroS.glowIcon} />
          </View>
          <Text style={[heroS.statValue, { color: '#ff3366' }]} numberOfLines={1}>{topCategory}</Text>
          <Text style={heroS.statLabel}>TOP CATEGORÍA</Text>
        </View>
      </View>
    </LinearGradient>
  </View>
);

const heroS = StyleSheet.create({
  bezel: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    backgroundColor: '#333',
    borderRadius: 16,
    padding: 6, // grosor del marco exterior
    borderTopWidth: 2,
    borderTopColor: '#555',
    borderBottomWidth: 2,
    borderBottomColor: '#111',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  screen: {
    borderRadius: 10,
    padding: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#000',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#222',
    overflow: 'hidden',
  },
  iconInnerShadow: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.6)',
    borderRadius: 19,
  },
  glowIcon: {
    textShadowColor: 'currentColor',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '900',
    fontFamily: 'monospace',
    letterSpacing: -0.5,
    textShadowColor: 'currentColor',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  statLabel: {
    color: '#666',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  divider: {
    width: 2,
    height: '80%',
    backgroundColor: '#222',
    borderRightWidth: 1,
    borderRightColor: '#444',
    marginHorizontal: 8,
  },
});

// ─── Top 3 Podium Card ────────────────────────────────────────────────────
const PodiumCard = ({ item, rank, onPress, colors }) => {
  const discount = item.originalPrice
    ? Math.round(100 - (item.price * 100) / item.originalPrice)
    : 0;

  return (
    <TouchableOpacity style={[podS.card, { backgroundColor: colors.surface, borderColor: colors.borderLight }]} onPress={onPress} activeOpacity={0.88}>
      <View style={podS.imageWrap}>
        {(item.imageUrl || item.image) ? (
          <Image
            source={{ uri: item.imageUrl || item.image }}
            style={podS.image}
            accessible={true}
            accessibilityRole="image"
            accessibilityLabel={item.name || 'Producto más vendido'}
            alt={item.name || 'Producto más vendido'}
          />
        ) : (
          <View style={[podS.image, { backgroundColor: colors.surfaceDim }]} />
        )}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.45)']}
          style={podS.imageGrad}
        />
        {discount > 0 && (
          <View style={[podS.discountTag, { backgroundColor: colors.primary }]}>
            <Text style={podS.discountText}>-{discount}%</Text>
          </View>
        )}
        <View style={podS.badgePos}>
          <BestSellerBadge rank={rank} colors={colors} size="small" />
        </View>
      </View>
      <View style={podS.info}>
        <Text style={[podS.name, { color: colors.text }]} numberOfLines={2}>{item.name}</Text>
        <Text style={[podS.price, { color: colors.text }]}>${item.price?.toFixed(2)}</Text>
        <View style={podS.soldRow}>
          <Ionicons name="flame" size={11} color={colors.primary} />
          <Text style={[podS.soldText, { color: colors.primary }]}>{item.sold || 0} vend.</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const podS = StyleSheet.create({
  card: {
    width: (SCREEN_W - 48) / 3,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  imageWrap: {
    aspectRatio: 0.85,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  imageGrad: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 40 },
  discountTag: {
    position: 'absolute',
    top: 6,
    right: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
  },
  discountText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  badgePos: {
    position: 'absolute',
    bottom: 6,
    left: 4,
  },
  info: {
    padding: 8,
    gap: 2,
  },
  name: { fontSize: 11, fontWeight: '600', lineHeight: 14 },
  price: { fontSize: 13, fontWeight: '800', letterSpacing: -0.3 },
  soldRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  soldText: { fontSize: 10, fontWeight: '700' },
});

// ─── Product List Item ─────────────────────────────────────────────────────
const ProductItem = ({ item, rank, maxSold, onPress, colors }) => {
  const discount = item.originalPrice
    ? Math.round(100 - (item.price * 100) / item.originalPrice)
    : 0;

  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animValue, {
      toValue: 1,
      duration: 400,
      delay: Math.min(rank * 80, 800),
      useNativeDriver: true,
    }).start();
  }, []);

  const translateY = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0]
  });

  return (
    <Animated.View style={{ opacity: animValue, transform: [{ translateY }] }}>
      <TouchableOpacity
        style={[itemS.card, { backgroundColor: colors.surface }]}
        onPress={onPress}
        activeOpacity={0.88}
      >
        <View style={itemS.cardBevel} />
        {/* Image */}
      <View style={itemS.imageWrap}>
        <View style={itemS.imageInnerShadow} />
        {(item.imageUrl || item.image) ? (
          <Image
            source={{ uri: item.imageUrl || item.image }}
            style={itemS.image}
            accessible={true}
            accessibilityRole="image"
            accessibilityLabel={item.name || 'Producto destacado'}
            alt={item.name || 'Producto destacado'}
          />
        ) : (
          <View style={[itemS.image, { backgroundColor: colors.surfaceDim }]} />
        )}
        {discount > 0 && (
          <View style={[itemS.discountBadge, { backgroundColor: colors.primary }]}>
            <View style={itemS.discountBadgeHighlight} />
            <Text style={itemS.discountText}>-{discount}%</Text>
          </View>
        )}
      </View>

      {/* Details */}
      <View style={itemS.details}>
        <Text style={[itemS.name, { color: colors.text }]} numberOfLines={2}>{item.name}</Text>
        <Text style={[itemS.category, { color: colors.textMuted }]}>{item.category || 'General'}</Text>

        <View style={itemS.priceRow}>
          <Text style={[itemS.price, { color: colors.text }]}>${item.price?.toFixed(2)}</Text>
          {item.originalPrice > item.price && (
            <Text style={[itemS.oldPrice, { color: colors.textStrike }]}>
              ${item.originalPrice?.toFixed(2)}
            </Text>
          )}
        </View>

        <View style={itemS.metaRow}>
          <View style={itemS.metaItem}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={[itemS.metaText, { color: colors.text }]}>
              {Number(item.rating || 0).toFixed(1)}
            </Text>
          </View>
          <View style={[itemS.metaDot, { backgroundColor: colors.border }]} />
          <View style={itemS.metaItem}>
            <Ionicons name="eye-outline" size={14} color={colors.textMuted} />
            <Text style={[itemS.metaText, { color: colors.textMuted }]}>
              {Math.floor((item.sold || 0) * 3.2)} vistas
            </Text>
          </View>
        </View>

        <SoldBar sold={item.sold || 0} maxSold={maxSold} colors={colors} />
      </View>

      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} style={{ alignSelf: 'center', opacity: 0.5 }} />
      </TouchableOpacity>
    </Animated.View>
  );
};

const itemS = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 18,
    padding: 14,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)', // Borde claro (luz)
  },
  cardBevel: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
    borderBottomWidth: 3,
    borderBottomColor: 'rgba(0,0,0,0.1)',
    pointerEvents: 'none',
  },
  imageWrap: {
    width: 90,
    height: 90,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  imageInnerShadow: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 3,
    borderColor: 'rgba(0,0,0,0.1)',
    borderRadius: 12,
    zIndex: 2,
    pointerEvents: 'none',
  },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  discountBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    zIndex: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  discountBadgeHighlight: {
    position: 'absolute',
    top: 0, left: 0, right: 0, height: '40%',
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  discountText: { color: '#fff', fontSize: 10, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  details: { flex: 1, marginRight: 6, justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '800', lineHeight: 18, marginBottom: 2 },
  category: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 6 },
  price: { fontSize: 18, fontWeight: '900', letterSpacing: -0.5 },
  oldPrice: { fontSize: 12, textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaDot: { width: 4, height: 4, borderRadius: 2 },
  metaText: { fontSize: 12, fontWeight: '700' },
});

// ─── Main Modal ────────────────────────────────────────────────────────────
const BestSellersModal = ({ visible, onClose, navigation }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const s = getStyles(colors);

  const products = useStore((st) => st.products);
  const categories = useStore((st) => st.categories);
  const pushRecentlyViewed = useStore((st) => st.pushRecentlyViewed);

  const [activeCategory, setActiveCategory] = useState('Todos');

  const bestSellers = useMemo(() => {
    const sorted = [...products].sort((a, b) => (b.sold || 0) - (a.sold || 0));
    if (activeCategory === 'Todos') return sorted;
    return sorted.filter((p) => p.category === activeCategory);
  }, [products, activeCategory]);

  const maxSold = useMemo(() => {
    if (bestSellers.length === 0) return 1;
    return bestSellers[0]?.sold || 1;
  }, [bestSellers]);

  const totalSold = useMemo(
    () => products.reduce((sum, p) => sum + (p.sold || 0), 0),
    [products],
  );

  const topCategory = useMemo(() => {
    const catMap = {};
    products.forEach((p) => {
      const cat = p.category || 'General';
      catMap[cat] = (catMap[cat] || 0) + (p.sold || 0);
    });
    let best = 'General';
    let max = 0;
    Object.entries(catMap).forEach(([k, v]) => {
      if (v > max) { max = v; best = k; }
    });
    return best;
  }, [products]);

  const categoryCounts = useMemo(() => {
    const map = { Todos: products.length };
    products.forEach((p) => {
      const cat = p.category || 'General';
      map[cat] = (map[cat] || 0) + 1;
    });
    return map;
  }, [products]);

  const handlePress = (product) => {
    pushRecentlyViewed(product.id);
    onClose();
    setTimeout(() => {
      navigation?.navigate('Detail', { id: product.id });
    }, 350);
  };

  const allCategories = useMemo(() => {
    const cats = categories.filter((c) => c !== 'Todo');
    return ['Todos', ...cats];
  }, [categories]);

  const renderHeader = () => (
    <View>
      {/* Stats banner */}
      <HeroStats
        totalProducts={bestSellers.length}
        totalSold={totalSold}
        topCategory={topCategory}
        colors={colors}
      />

      {/* Category pills */}
      <View style={s.pillsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.pillsScroll}
        >
          {allCategories.map((cat) => (
            <CategoryPill
              key={cat}
              label={cat}
              active={cat === activeCategory}
              onPress={() => setActiveCategory(cat)}
              colors={colors}
              count={categoryCounts[cat] || 0}
            />
          ))}
        </ScrollView>
      </View>

      {/* Rest list header */}
      {bestSellers.length > 0 && (
        <View style={s.listHeader}>
          <View style={s.listHeaderLeft}>
            <Ionicons name="flame" size={16} color={colors.primary} />
            <Text style={[s.listHeaderTitle, { color: colors.text }]}>
              Más vendidos
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <LinearGradient colors={['#F5F5F5', '#EAEAEA']} style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={[s.safe, { backgroundColor: 'transparent' }]}>
        {/* Header */}
        <View style={[s.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={s.headerLeft}>
            <LinearGradient
              colors={[colors.primary, colors.primaryEdge || colors.primary + 'CC']}
              style={s.headerIconBox}
            >
              <Ionicons name="trending-up" size={22} color="#fff" />
            </LinearGradient>
            <View>
              <Text style={[s.headerTitle, { color: colors.text }]}>Más Vendidos</Text>
              <Text style={[s.headerSubtitle, { color: colors.textMuted }]}>
                Los productos favoritos de nuestros clientes
              </Text>
            </View>
          </View>
          <TouchableOpacity style={[s.closeBtn, { backgroundColor: colors.surfaceDim }]} onPress={onClose}>
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={bestSellers}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            <View style={s.empty}>
              <View style={[s.emptyIcon, { backgroundColor: colors.surfaceDim }]}>
                <Ionicons name="cube-outline" size={40} color={colors.textMuted} />
              </View>
              <Text style={[s.emptyTitle, { color: colors.text }]}>Sin productos</Text>
              <Text style={[s.emptyText, { color: colors.textMuted }]}>
                No hay productos en esta categoría aún
              </Text>
            </View>
          }
          renderItem={({ item, index }) => (
            <View style={{ paddingHorizontal: 16 }}>
              <ProductItem
                item={item}
                rank={index + 1}
                maxSold={maxSold}
                onPress={() => handlePress(item)}
                colors={colors}
              />
            </View>
          )}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
};

const getStyles = () =>
  StyleSheet.create({
    safe: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    headerIconBox: {
      width: 42,
      height: 42,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '900',
      letterSpacing: -0.3,
    },
    headerSubtitle: {
      fontSize: 11,
      marginTop: 1,
    },
    closeBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pillsContainer: {
      paddingTop: 12,
      paddingBottom: 6,
    },
    pillsScroll: {
      paddingHorizontal: 16,
    },
    podiumSection: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 8,
    },
    podiumHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 12,
    },
    podiumTitle: {
      fontSize: 16,
      fontWeight: '800',
      letterSpacing: -0.2,
    },
    podiumRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 8,
    },
    listHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 10,
    },
    listHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    listHeaderTitle: {
      fontSize: 15,
      fontWeight: '800',
    },
    listHeaderCount: {
      fontSize: 12,
      fontWeight: '600',
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      padding: 40,
    },
    emptyIcon: {
      width: 80,
      height: 80,
      borderRadius: 40,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '800',
    },
    emptyText: {
      fontSize: 13,
      textAlign: 'center',
    },
  });

export default BestSellersModal;
