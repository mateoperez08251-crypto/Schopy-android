import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import SearchBar from '../components/SearchBar';
import CategoryChipsRow from '../components/CategoryChipsRow';
import SectionHeader from '../components/SectionHeader';
import ProductCard from '../components/ProductCard';
import HudLocation from '../components/HudLocation';
import ActiveOrderBanner from '../components/ActiveOrderBanner';
import HeroCarousel from '../components/HeroCarousel';
import RecentlyViewedRow from '../components/RecentlyViewedRow';
import GuaranteeBanner from '../components/GuaranteeBanner';
import OfertasLocasHero from '../components/OfertasLocasHero';
import FlashSalesRow from '../components/FlashSalesRow';
import PromoBannerPair from '../components/PromoBannerPair';
import CategoryBanner from '../components/CategoryBanner';
import DynamicBanner from '../components/DynamicBanner';
import HeroPromoCarousel from '../components/HeroPromoCarousel';
import SubcategoryPills from '../components/SubcategoryPills';
import { SkeletonProductGrid, SkeletonBanner } from '../components/Skeleton';
import FilterModal, { DEFAULT_FILTERS, applyFilters, countActiveFilters } from '../components/FilterModal';
import BestSellersModal from '../components/BestSellersModal';
import NeumorphicToggle from '../components/NeumorphicToggle';
import BouncyLoader from '../components/BouncyLoader';
import { useStore } from '../store/useStore';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, layout, radius } from '../theme/spacing';
const Haptics = { impactAsync: () => {}, selectionAsync: () => {}, notificationAsync: () => {}, ImpactFeedbackStyle: {}, NotificationFeedbackType: {} };

const greetingByHour = () => {
  const h = new Date().getHours();
  if (h < 12) return '¡Buenos días!';
  if (h < 19) return '¡Buenas tardes!';
  return '¡Buenas noches!';
};

const HomeScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todo');
  const [subcat, setSubcat] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [bestSellersOpen, setBestSellersOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [isThemeLoading, setIsThemeLoading] = useState(false);
  
  const darkMode = useStore((s) => s.darkMode);
  const [targetMode, setTargetMode] = useState(darkMode);
  const setDarkMode = useStore((s) => s.setDarkMode);
  
  const products = useStore((s) => s.products);
  const productsLoaded = useStore((s) => s.productsLoaded);
  const hasMoreProducts = useStore((s) => s.hasMoreProducts);
  const loadingMoreProducts = useStore((s) => s.loadingMoreProducts);
  const loadMoreProducts = useStore((s) => s.loadMoreProducts);
  const searchHistory = useStore((s) => s.searchHistory || []);
  const recentIds = useStore((s) => s.recentlyViewed);
  const pushRecentlyViewed = useStore((s) => s.pushRecentlyViewed);
  const trackSearch = useStore((s) => s.trackSearch);
  const getRecommendations = useStore((s) => s.getRecommendations);
  const user = useStore((s) => s.user);
  const hasUnreadNotifications = useStore((s) => s.hasUnreadNotifications);
  const subscribeNotifications = useStore((s) => s.subscribeNotifications);
  const unsubscribeNotifications = useStore((s) => s.unsubscribeNotifications);

  useEffect(() => {
    if (user) {
      subscribeNotifications();
      return () => unsubscribeNotifications();
    }
  }, [user, subscribeNotifications, unsubscribeNotifications]);

  const userName =
    (user && user.name) ||
    (user && user.email ? user.email.split('@')[0] : 'Invitado');
  const userAvatar = (user && user.picture) || null;
  const userInitial = (userName && userName.charAt(0).toUpperCase()) || '?';

  const greeting = useMemo(() => greetingByHour(), []);
  const slideX = useRef(new Animated.Value(0)).current;
  const fadeOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (productsLoaded || products.length > 0) {
      setLoading(false);
      return;
    }
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, [productsLoaded, products.length]);

  const isFirstRender = useRef(true);
  useEffect(() => {
    setSubcat('Todos');
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    slideX.setValue(40);
    fadeOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(slideX, {
        toValue: 0,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(fadeOpacity, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }, [category, slideX, fadeOpacity]);

  useFocusEffect(
    useCallback(() => {
      slideX.setValue(0);
      fadeOpacity.setValue(1);
    }, [slideX, fadeOpacity])
  );

  const filtered = useMemo(() => {
    const base = products.filter((p) => {
      const matchCat = category === 'Todo' || p.category === category;
      const matchSubcat = subcat === 'Todos' || p.subcategory === subcat;
      const searchLower = search.toLowerCase();
      const matchSearch = !search || (
        p.name.toLowerCase().includes(searchLower) ||
        (p.brand && p.brand.toLowerCase().includes(searchLower)) ||
        (p.description && p.description.toLowerCase().includes(searchLower))
      );
      return matchCat && matchSubcat && matchSearch;
    });
    return applyFilters(base, filters);
  }, [products, category, subcat, search, filters]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    useStore.getState().refreshProducts?.().finally(() => setRefreshing(false));
  }, []);

  const goDetail = useCallback((p) => {
    Haptics.selectionAsync();
    pushRecentlyViewed(p.id);
    navigation.navigate('Detail', { id: p.id });
  }, [pushRecentlyViewed, navigation]);

  const handleSearch = useCallback((text) => {
    setSearch(text);
    if (text.length > 2) {
      trackSearch(text);
    }
  }, [trackSearch]);

  const recommendations = useMemo(() => getRecommendations(6), [getRecommendations, products]);

  // If user is searching, hide the home banners and show grid only.
  const isAll = category === 'Todo' && !search;
  const isSearching = search.length > 0;

  const handleToggleTheme = useCallback((val) => {
    setTargetMode(val);
    setDarkMode(val);
  }, [setDarkMode]);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <BouncyLoader visible={isThemeLoading} isDarkMode={targetMode} />
      <ScrollView
        stickyHeaderIndices={[2]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
        {/* ── PREMIUM HEADER ── */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.userRow}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Account')}
          >
            {userAvatar ? (
              <Image
                source={{ uri: userAvatar }}
                style={styles.avatar}
                accessible={true}
                accessibilityRole="image"
                accessibilityLabel={`Avatar de ${userName}`}
                alt={`Avatar de ${userName}`}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarInitial}>{userInitial}</Text>
              </View>
            )}
            <View style={styles.userTexts}>
              <Text style={styles.hello} numberOfLines={1}>
                Hola {userName}
              </Text>
              <Text style={styles.greeting} numberOfLines={1}>
                {greeting}
              </Text>
              {/* Gamification Badge */}
              <View style={styles.levelWrap}>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelBadgeText}>Nivel Platanito</Text>
                </View>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: '40%' }]} />
                </View>
              </View>
            </View>
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <NeumorphicToggle value={darkMode} onValueChange={handleToggleTheme} />
            {hasUnreadNotifications && (
              <Animated.View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primary, marginRight: 2 }}>
                  ¡Hey, tienes algo nuevo!
                </Text>
                <Ionicons name="caret-forward" size={14} color={colors.primary} style={{ marginRight: -4 }} />
              </Animated.View>
            )}
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Notifications')}>
              <Ionicons name="notifications-outline" size={19} color={colors.text} />
              {hasUnreadNotifications && <View style={styles.dotBadge} />}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.gap8}>
          <View style={{ height: 4 }} />
          <ActiveOrderBanner onPress={(order) => navigation.navigate('OrderDetail', { order })} />
          
          {/* DYNAMIC AI BANNER FROM ADMIN */}
          <DynamicBanner />
        </View>

        {/* ── STICKY SEARCH ── */}
        <View style={styles.stickyBar}>
          <SearchBar
            value={search}
            onChangeText={handleSearch}
            onFilterPress={() => setFilterModalOpen(true)}
            activeFilterCount={countActiveFilters(filters)}
            onPress={() => navigation.navigate('Search')}
          />
        </View>

        <Animated.View
          style={{
            opacity: fadeOpacity,
            transform: [{ translateX: slideX }],
          }}
        >
          {/* ── HERO CAROUSEL + CATEGORIES (always visible) ── */}
          {!isSearching && (
            <>
              {isAll && (
                <View style={styles.heroWrap}>
                  <HeroPromoCarousel
                    onPress={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
                  />
                </View>
              )}
              <View style={{ marginTop: spacing.sm, marginBottom: spacing.xs }}>
                <CategoryChipsRow active={category} onChange={(c) => {
                  Haptics.selectionAsync();
                  setCategory(c);
                }} />
              </View>
            </>
          )}

          {/* ── CATEGORY VIEW ── */}
          {!isAll && !isSearching && (
            <>
              <View style={styles.gap8}>
                <CategoryBanner category={category} />
              </View>
              <View style={styles.section}>
                <SubcategoryPills
                  category={category}
                  value={subcat}
                  onChange={setSubcat}
                />
              </View>
            </>
          )}

          {/* ── ALL: promo banner pair + guarantee rotator ── */}
          {isAll && (
            <View style={styles.section}>
              <PromoBannerPair
                products={products}
                onBestSellers={() => setBestSellersOpen(true)}
                onFlashSales={() => navigation.navigate('FlashSalesScreen')}
              />
            </View>
          )}

          {isAll && (
            <View style={styles.section}>
              <GuaranteeBanner />
            </View>
          )}

          {/* ── PRODUCTS GRID (always) ── */}
          <View style={styles.section}>
            {!isAll && (
              <SectionHeader title={`${category} · ${filtered.length} productos`} />
            )}
            {loading ? (
              <View style={{ marginTop: spacing.md }}>
                <SkeletonProductGrid count={4} tone="silver" />
              </View>
            ) : filtered.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="cube-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyLabel}>Sin productos en esta categoría</Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {filtered.map((item) => (
                  <View key={item.id} style={styles.gridItem}>
                    <ProductCard product={item} onPress={() => goDetail(item)} />
                  </View>
                ))}
              </View>
            )}
            {hasMoreProducts && !isSearching && (
              <TouchableOpacity
                style={styles.loadMoreBtn}
                onPress={loadMoreProducts}
                disabled={loadingMoreProducts}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Cargar más productos"
              >
                <Text style={styles.loadMoreText}>
                  {loadingMoreProducts ? 'Cargando más...' : 'Cargar más productos'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* ── PROMOS: after products, max 2 consecutive ── */}
          {isAll && (
            <>



            </>
          )}
        </Animated.View>
      </ScrollView>

      <FilterModal
        visible={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        filters={filters}
        onApply={setFilters}
      />
      <BestSellersModal
        visible={bestSellersOpen}
        onClose={() => setBestSellersOpen(false)}
        navigation={navigation}
      />
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: layout.screenPadding },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 58,
    marginBottom: spacing.md,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
    paddingRight: spacing.sm,
  },
  userTexts: { flex: 1 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  avatarFallback: {
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 18,
  },
  hello: { color: colors.textMuted, fontSize: 12, fontWeight: '500', letterSpacing: 0.1 },
  greeting: { color: colors.text, fontWeight: '700', fontSize: 17, letterSpacing: -0.2 },
  levelWrap: { marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 6 },
  levelBadge: { backgroundColor: colors.warningSoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm },
  levelBadgeText: { color: colors.warning, fontSize: 10, fontWeight: '800' },
  progressBar: { flex: 1, height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden', maxWidth: 80 },
  progressFill: { height: '100%', backgroundColor: colors.warning, borderRadius: 2 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadowSoft,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  dotBadge: {
    position: 'absolute',
    top: 9,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.dangerStrong,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  stickyBar: {
    backgroundColor: colors.background,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  heroWrap: {
    marginTop: spacing.sm,
  },
  microWrap: { marginTop: 4 },
  gap8: { marginTop: 0 },
  section: { marginTop: spacing.sm },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 0,
  },
  gridItem: { width: '48%', marginBottom: spacing.md },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  emptyLabel: { color: colors.textMuted, fontSize: 14, fontWeight: '500' },
  recommendScroll: { gap: spacing.md, paddingVertical: 4 },
  recommendItem: { width: 160 },
  loadMoreBtn: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    paddingVertical: 13,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  loadMoreText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13.5,
  },
});

export default HomeScreen;
