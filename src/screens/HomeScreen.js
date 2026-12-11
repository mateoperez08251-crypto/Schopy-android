import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import SearchBar from '../components/SearchBar';
import ProductCard from '../components/ProductCard';
import ActiveOrderBanner from '../components/ActiveOrderBanner';
import HeroPromoCarousel from '../components/HeroPromoCarousel';
import { SkeletonProductGrid } from '../components/Skeleton';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { layout, radius, spacing } from '../theme/spacing';

const getSecondsUntilMidnight = () => {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, Math.floor((midnight - now) / 1000));
};

const formatCountdown = (totalSeconds) => {
  const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  return `${hrs}h ${mins}m`;
};

const FlashCountdownPill = React.memo(({ styles }) => {
  const isFocused = useIsFocused();
  const [secondsLeft, setSecondsLeft] = useState(getSecondsUntilMidnight);

  useEffect(() => {
    if (!isFocused) return undefined;
    setSecondsLeft(getSecondsUntilMidnight());
    const timer = setInterval(() => {
      setSecondsLeft(getSecondsUntilMidnight());
    }, 30000);
    return () => clearInterval(timer);
  }, [isFocused]);

  return (
    <View style={styles.countdownPill}>
      <Text style={styles.countdownText}>{formatCountdown(secondsLeft)}</Text>
    </View>
  );
});

const HomeScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const products = useStore((s) => s.products);
  const productsLoaded = useStore((s) => s.productsLoaded);
  const hasMoreProducts = useStore((s) => s.hasMoreProducts);
  const loadingMoreProducts = useStore((s) => s.loadingMoreProducts);
  const loadMoreProducts = useStore((s) => s.loadMoreProducts);
  const pushRecentlyViewed = useStore((s) => s.pushRecentlyViewed);
  const getRecommendations = useStore((s) => s.getRecommendations);
  const userInterests = useStore((s) => s.userInterests);
  const recentlyViewed = useStore((s) => s.recentlyViewed);
  const user = useStore((s) => s.user);
  const address = useStore((s) => s.address);
  const hasActiveOrder = useStore((s) =>
    (s.orders || []).some((o) => !['delivered', 'cancelled', 'refunded'].includes(o.status))
  );
  const hasUnreadNotifications = useStore((s) => s.hasUnreadNotifications);

  useEffect(() => {
    if (productsLoaded || products.length > 0) {
      setLoading(false);
      return;
    }
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, [productsLoaded, products.length]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    useStore.getState().refreshProducts?.().finally(() => setRefreshing(false));
  }, []);

  const goDetail = useCallback(
    (p) => {
      if (!p?.id) return;
      navigation.navigate('Detail', { id: p.id });
      setTimeout(() => {
        pushRecentlyViewed(p.id);
      }, 220);
    },
    [pushRecentlyViewed, navigation]
  );

  const flashProducts = useMemo(() => {
    const discounted = products.filter(
      (p) => p.originalPrice && Number(p.originalPrice) > Number(p.price || 0)
    );
    const pool = discounted.length >= 2 ? discounted : products;
    return pool.slice(0, 2);
  }, [products]);

  const recommendations = useMemo(
    () => getRecommendations(10),
    [getRecommendations, products, userInterests, recentlyViewed]
  );

  const recommendedProducts = useMemo(() => {
    const seen = new Set(flashProducts.map((p) => p.id));
    const merged = [];
    for (const p of recommendations) {
      if (p?.id && !seen.has(p.id)) {
        seen.add(p.id);
        merged.push(p);
      }
    }
    for (const p of products) {
      if (p?.id && !seen.has(p.id)) {
        seen.add(p.id);
        merged.push(p);
      }
    }
    const targetCount = merged.length >= 6 ? 4 : merged.length >= 2 ? 2 : merged.length;
    return merged.slice(0, targetCount);
  }, [flashProducts, recommendations, products]);

  const restProducts = useMemo(() => {
    const usedIds = new Set([
      ...flashProducts.map((p) => p.id),
      ...recommendedProducts.map((p) => p.id),
    ]);
    return products.filter((p) => !usedIds.has(p.id));
  }, [products, flashProducts, recommendedProducts]);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView
        stickyHeaderIndices={[1]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* [0] Top Header: Delivery Location HUD + Notifications (sin logo) */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.locationWrap}
            activeOpacity={0.75}
            delayPressIn={0}
            onPress={() => navigation.navigate('Addresses')}
            accessibilityRole="button"
            accessibilityLabel="Cambiar dirección de entrega"
          >
            <View style={styles.deliverRow}>
              <Ionicons name="location-sharp" size={14} color={colors.primary} />
              <Text style={styles.deliverLabel}>Entregar en</Text>
            </View>
            <View style={styles.cityRow}>
              <Text style={styles.cityText} numberOfLines={1}>
                {[address?.sector, address?.city].filter(Boolean).join(', ') ||
                  address?.city ||
                  'Santo Domingo, D.N.'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            delayPressIn={0}
            onPress={() => navigation.navigate('Notifications')}
            accessibilityRole="button"
            accessibilityLabel="Notificaciones"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            {hasUnreadNotifications && <View style={styles.dotBadge} />}
          </TouchableOpacity>
        </View>

        {/* [1] Sticky Search Bar + Camera Search */}
        <View style={styles.stickyBar}>
          <SearchBar
            value=""
            onChangeText={() => { }}
            showFilterButton={false}
            dynamicPlaceholder={false}
            placeholder="Buscar tenis, perfumes, hogar..."
            onCameraPress={() => navigation.navigate('CameraSearch')}
            onPress={() => navigation.navigate('Search')}
          />
        </View>

        {/* [2] Main Content */}
        <View style={styles.mainBody}>
          {hasActiveOrder ? (
            <View style={styles.sectionPad}>
              <ActiveOrderBanner onPress={(order) => navigation.navigate('OrderDetail', { order })} />
            </View>
          ) : null}

          {/* Hero Promotional Banner (solo imágenes Stitch nuevas) */}
          <HeroPromoCarousel
            onPress={(slide) => {
              if (slide?.id === 'stitch-envio-rapido') {
                navigation.navigate('FlashSalesScreen');
              } else {
                navigation.navigate('Tabs', { screen: 'Shopping' });
              }
            }}
          />

          {/* Ofertas Relámpago */}
          <View style={styles.flashSection}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.flashTitleRow}>
                <Text style={[styles.h2, { flexShrink: 1 }]} numberOfLines={1}>
                  Ofertas Relámpago
                </Text>
                <FlashCountdownPill styles={styles} />
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('FlashSalesScreen')}
                delayPressIn={0}
                hitSlop={8}
              >
                <Text style={styles.linkText}>Ver todo</Text>
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={styles.sectionPad}>
                <SkeletonProductGrid count={2} tone="silver" />
              </View>
            ) : flashProducts.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="cube-outline" size={44} color={colors.textMuted} />
                <Text style={styles.emptyLabel}>No hay ofertas disponibles ahora</Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {flashProducts.map((item, idx) => (
                  <View key={item.id} style={styles.gridItem}>
                    <ProductCard
                      product={item}
                      edgeToEdge={true}
                      isRightColumn={idx % 2 === 1}
                      onSelect={goDetail}
                    />
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Recomendados para ti */}
          {!loading && recommendedProducts.length > 0 ? (
            <View style={styles.catalogSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.h2}>Recomendados para ti</Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
                  delayPressIn={0}
                  hitSlop={8}
                >
                  <Text style={styles.linkText}>Explorar</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.grid}>
                {recommendedProducts.map((item, idx) => (
                  <View key={item.id} style={styles.gridItem}>
                    <ProductCard
                      product={item}
                      edgeToEdge={true}
                      isRightColumn={idx % 2 === 1}
                      onSelect={goDetail}
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Catálogo restante edge-to-edge */}
          {!loading && restProducts.length > 0 ? (
            <View style={styles.catalogSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.h2}>Más para descubrir</Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
                  delayPressIn={0}
                  hitSlop={8}
                >
                  <Text style={styles.linkText}>Ver todo</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.grid}>
                {restProducts.map((item, idx) => (
                  <View key={item.id} style={styles.gridItem}>
                    <ProductCard
                      product={item}
                      edgeToEdge={true}
                      isRightColumn={idx % 2 === 1}
                      onSelect={goDetail}
                    />
                  </View>
                ))}
              </View>
              {hasMoreProducts ? (
                <View style={styles.sectionPad}>
                  <TouchableOpacity
                    style={styles.loadMoreBtn}
                    onPress={loadMoreProducts}
                    disabled={loadingMoreProducts}
                    activeOpacity={0.85}
                    delayPressIn={0}
                    accessibilityRole="button"
                    accessibilityLabel="Cargar más productos"
                  >
                    <Text style={styles.loadMoreText}>
                      {loadingMoreProducts ? 'Cargando más...' : 'Cargar más productos'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: 0 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: layout.screenPadding,
      paddingTop: 12,
      paddingBottom: 4,
      gap: 8,
    },
    locationWrap: {
      flex: 1,
      minWidth: 0,
    },
    deliverRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    deliverLabel: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '400',
    },
    cityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: 1,
    },
    cityText: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
      flexShrink: 1,
    },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.borderLight,
      shadowColor: colors.shadow,
      shadowOpacity: 0.05,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    dotBadge: {
      position: 'absolute',
      top: 9,
      right: 10,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
    },
    stickyBar: {
      backgroundColor: colors.background,
      paddingHorizontal: layout.screenPadding,
      paddingVertical: 8,
    },
    mainBody: {
      gap: 16,
    },
    sectionPad: {
      paddingHorizontal: layout.screenPadding,
    },
    flashSection: {
      gap: 8,
    },
    sectionHeaderRow: {
      paddingHorizontal: layout.screenPadding,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    flashTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexShrink: 1,
    },
    h2: {
      color: colors.text,
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    countdownPill: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 50,
      backgroundColor: colors.dangerSoft,
    },
    countdownText: {
      color: colors.dangerStrong,
      fontSize: 11,
      lineHeight: 14,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    linkText: {
      color: colors.primary,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      borderTopWidth: 1,
      borderColor: colors.borderLight,
    },
    gridItem: {
      width: '50%',
    },
    empty: {
      alignItems: 'center',
      paddingVertical: spacing.xl,
      gap: spacing.sm,
    },
    emptyLabel: {
      color: colors.textMuted,
      fontSize: 14,
      fontWeight: '500',
    },
    catalogSection: {
      gap: 12,
    },
    loadMoreBtn: {
      marginBottom: spacing.sm,
      minHeight: 44,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadMoreText: {
      color: colors.primary,
      fontWeight: '700',
      fontSize: 13.5,
    },
  });

export default HomeScreen;
