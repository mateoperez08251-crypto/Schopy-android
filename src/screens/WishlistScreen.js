import React, { useState, useMemo } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import SearchBar from '../components/SearchBar';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import FilterModal, { DEFAULT_FILTERS, applyFilters, countActiveFilters } from '../components/FilterModal';
import { useStore } from '../store/useStore';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, layout } from '../theme/spacing';

const WishlistScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const products = useStore((s) => s.products);

  const filtered = useMemo(
    () => {
      const base = products.filter(
        (p) => {
          if (!p.inWishlist) return false;
          if (!search) return true;
          const searchLower = search.toLowerCase();
          return (
            p.name.toLowerCase().includes(searchLower) ||
            (p.brand && p.brand.toLowerCase().includes(searchLower)) ||
            (p.description && p.description.toLowerCase().includes(searchLower))
          );
        }
      );
      return applyFilters(base, filters);
    },
    [products, search, filters]
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <FlatList
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={{ gap: spacing.md, marginBottom: spacing.md }}
        ListHeaderComponent={
          <>
            <Text style={styles.title}>Mi Wishlist</Text>
            <View style={styles.section}>
              <SearchBar
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar en favoritos..."
                onFilterPress={() => setFilterModalOpen(true)}
                activeFilterCount={countActiveFilters(filters)}
              />
            </View>
          </>
        }
        ListEmptyComponent={
          <EmptyState
            icon="heart-outline"
            title="Tu wishlist está vacía"
            subtitle={`Guarda los productos que más te gustan\npara encontrarlos fácilmente después.`}
            ctaLabel="Explorar productos"
            onCta={() => navigation.navigate('Home')}
          />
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
  content: {
    padding: layout.screenPadding,
  },
  title: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 20,
    textAlign: 'center',
    marginVertical: spacing.sm,
  },
  section: { marginTop: spacing.md, marginBottom: spacing.lg },
});

export default WishlistScreen;
