import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import SearchBar from '../components/SearchBar';
import CategorySidebar from '../components/CategorySidebar';
import SectionHeader from '../components/SectionHeader';
import ProductCard from '../components/ProductCard';
import OrangeBanner from '../components/OrangeBanner';
import { SkeletonProductGrid, SkeletonBanner } from '../components/Skeleton';
import FilterModal, { DEFAULT_FILTERS, applyFilters, countActiveFilters } from '../components/FilterModal';
import { useStore } from '../store/useStore';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, layout, radius } from '../theme/spacing';

const ShoppingScreen = ({ navigation, route }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const initialSearch = route?.params?.search || '';
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState('Todo');
  const products = useStore((s) => s.products);
  const productsLoaded = useStore((s) => s.productsLoaded);
  const [loading, setLoading] = useState(!productsLoaded && products.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
  const [filterModalOpen, setFilterModalOpen] = useState(false);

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
    setTimeout(() => setRefreshing(false), 800);
  };

  const filtered = useMemo(() => {
    const base = products.filter((p) => {
      const matchCat = category === 'Todo' || p.category === category;
      const searchLower = search.toLowerCase();
      const matchSearch = !search || (
        p.name.toLowerCase().includes(searchLower) ||
        (p.brand && p.brand.toLowerCase().includes(searchLower)) ||
        (p.description && p.description.toLowerCase().includes(searchLower))
      );
      return matchCat && matchSearch;
    });
    return applyFilters(base, filters);
  }, [products, category, search, filters]);

  const trackSearch = useStore((s) => s.trackSearch);

  const handleSearch = (text) => {
    setSearch(text);
    if (text.length > 2) {
      trackSearch(text);
    }
  };

  const bottomPad = insets.bottom + 120;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <SearchBar
          value={search}
          onChangeText={handleSearch}
          onFilterPress={() => setFilterModalOpen(true)}
          activeFilterCount={countActiveFilters(filters)}
        />
      </View>
      <View style={styles.body}>
        <CategorySidebar active={category} onChange={setCategory} />

        <FlatList
          style={styles.right}
          contentContainerStyle={[styles.rightContent, { paddingBottom: bottomPad }]}
          showsVerticalScrollIndicator={false}
          data={filtered}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.md, marginBottom: spacing.md }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.section}>
              <SectionHeader
                title={category === 'Todo' ? 'Todos los productos' : category}
                onSeeAll={category !== 'Todo' ? () => setCategory('Todo') : undefined}
              />
            </View>
          }
          ListFooterComponent={
            <View style={[styles.section, { marginTop: spacing.md }]}>
              {loading ? (
                <SkeletonBanner tone="orange" />
              ) : (
                <OrangeBanner
                  kicker="Envío gratis"
                  title={'En compras\nsobre RD$ 1,500'}
                  copy="Garantía 30 días"
                  emoji="🚚"
                  ctaLabel="Ver productos"
                  onPress={() => setCategory('Todo')}
                />
              )}
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <SkeletonProductGrid count={4} tone="silver" />
            ) : (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>Sin productos</Text>
                <Text style={styles.emptyCopy}>
                  Pronto sumaremos artículos en {category}.
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            return (
              <View style={{ flex: 1, maxWidth: '48%' }}>
                <ProductCard
                  product={item}
                  onPress={() => navigation.navigate('Detail', { id: item.id })}
                />
              </View>
            );
          }}
        />
      </View>

      <FilterModal
        visible={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        filters={filters}
        onApply={setFilters}
      />
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  body: { flex: 1, flexDirection: 'row' },
  right: { flex: 1 },
  rightContent: { padding: spacing.md },
  section: { marginBottom: spacing.lg },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});

export default ShoppingScreen;
