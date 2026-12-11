import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import SearchBar from '../components/SearchBar';
import CategoryChipsRow from '../components/CategoryChipsRow';
import ProductCard from '../components/ProductCard';
import { SkeletonProductGrid } from '../components/Skeleton';
import FilterModal, { DEFAULT_FILTERS, countActiveFilters } from '../components/FilterModal';
import { filterAndRankCatalog } from '../domain/catalog';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, layout } from '../theme/spacing';

const SORT_OPTIONS = [
  { id: 'popular', label: 'Más populares' },
  { id: 'price_asc', label: 'Menor precio' },
  { id: 'price_desc', label: 'Mayor precio' },
  { id: 'rating', label: 'Mejor calificados' },
];

const ShoppingScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const insets = useSafeAreaInsets();
  const initialSearch = route?.params?.search || '';
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState('Todo');
  const [sortIdx, setSortIdx] = useState(0);
  const products = useStore((s) => s.products);
  const productsLoaded = useStore((s) => s.productsLoaded);
  const searchCatalogRemote = useStore((s) => s.searchCatalogRemote);
  const hasUnreadNotifications = useStore((s) => s.hasUnreadNotifications);
  const [loading, setLoading] = useState(!productsLoaded && products.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const trackSearch = useStore((s) => s.trackSearch);

  useEffect(() => {
    const trimmed = search.trim();
    if (typeof searchCatalogRemote !== 'function') return undefined;
    if (trimmed.length < 2 && category === 'Todo' && !filters.onlyDeals) {
      return undefined;
    }
    const timer = setTimeout(() => {
      searchCatalogRemote({
        query: trimmed,
        category,
        onlyDeals: filters.onlyDeals,
        limit: 48,
      }).catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [search, category, filters.onlyDeals, searchCatalogRemote]);

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
    }
    if (productsLoaded || products.length > 0) {
      setLoading(false);
      return;
    }
    const t = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(t);
  }, [initialSearch, productsLoaded, products.length]);

  const onRefresh = () => {
    setRefreshing(true);
    useStore.getState().refreshProducts?.().finally(() => setRefreshing(false));
    setTimeout(() => setRefreshing(false), 800);
  };

  const activeSort = SORT_OPTIONS[sortIdx % SORT_OPTIONS.length];

  const filtered = useMemo(() => {
    const effectiveSort =
      filters.sort && filters.sort !== DEFAULT_FILTERS.sort ? filters.sort : activeSort.id;
    return filterAndRankCatalog(products, {
      query: search,
      category,
      priceRange: filters.priceRange,
      onlyDeals: filters.onlyDeals,
      freeShipping: filters.freeShipping,
      sort: effectiveSort,
    }).items;
  }, [products, category, search, filters, activeSort.id]);

  const handleSearch = (text) => {
    setSearch(text);
    if (text.length > 2) {
      trackSearch(text);
    }
  };

  const bottomPad = insets.bottom + 120;

  const goDetail = useCallback(
    (p) => {
      if (p?.id) navigation.navigate('Detail', { id: p.id });
    },
    [navigation]
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Shell-parity Top Header (sin logo) */}
      <View style={styles.topHeader}>
        <View style={styles.brandGroup}>
          <View>
            <Text style={styles.headerTitle} accessibilityRole="header">Explorar</Text>
            <Text style={styles.headerSubtitle}>Catálogo verificado en RD</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.notifBtn}
          onPress={() => navigation.navigate('Notifications')}
          accessibilityRole="button"
          accessibilityLabel="Notificaciones"
        >
          <Ionicons name="notifications-outline" size={20} color={colors.text} />
          {hasUnreadNotifications && <View style={styles.notifDot} />}
        </TouchableOpacity>
      </View>

      {/* Search + Camera + Active Filter */}
      <View style={styles.searchWrap}>
        <SearchBar
          value={search}
          onChangeText={handleSearch}
          dynamicPlaceholder={false}
          placeholder="Buscar en Moda, Belleza, Hogar..."
          onCameraPress={() => navigation.navigate('CameraSearch')}
          onFilterPress={() => setFilterModalOpen(true)}
          activeFilterCount={countActiveFilters(filters)}
        />
      </View>

      {/* Full-width Category Squircles */}
      <View style={styles.catsWrap}>
        <CategoryChipsRow active={category} onChange={setCategory} />
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.columnWrap}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={styles.resultsBar}>
            <Text style={styles.resultsCount}>
              {filtered.length} {filtered.length === 1 ? 'producto disponible' : 'productos disponibles'}
              {category !== 'Todo' ? ` · ${category}` : ''}
            </Text>
            <TouchableOpacity
              style={styles.sortBtn}
              onPress={() => setSortIdx((i) => (i + 1) % SORT_OPTIONS.length)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`Ordenar por ${activeSort.label}`}
            >
              <Ionicons name="swap-vertical-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.sortLabel}>{activeSort.label}</Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={{ paddingHorizontal: layout.screenPadding }}>
              <SkeletonProductGrid count={4} tone="silver" />
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={44} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>Sin productos</Text>
              <Text style={styles.emptyCopy}>
                Pronto sumaremos artículos en {category}.
              </Text>
            </View>
          )
        }
        renderItem={({ item, index }) => (
          <View style={styles.gridItem}>
            <ProductCard
              product={item}
              edgeToEdge={true}
              isRightColumn={index % 2 === 1}
              onSelect={goDetail}
            />
          </View>
        )}
      />

      <FilterModal
        visible={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        filters={filters}
        onApply={setFilters}
      />
    </SafeAreaView>
  );
};

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topHeader: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandLogo: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '400',
  },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  notifDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  searchWrap: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.sm,
  },
  catsWrap: {
    paddingBottom: spacing.xs,
  },
  list: { flex: 1 },
  listContent: {
    paddingHorizontal: 0,
    paddingTop: spacing.xs,
  },
  columnWrap: {
    gap: 0,
    marginBottom: 0,
  },
  gridItem: {
    width: '50%',
  },
  resultsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: spacing.sm,
  },
  resultsCount: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  sortLabel: {
    color: colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 6,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});

export default ShoppingScreen;
