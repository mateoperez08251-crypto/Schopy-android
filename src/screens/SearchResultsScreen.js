import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, Animated, Modal, Pressable,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import { spacing, radius } from '../theme/spacing';
import ProductCard from '../components/ProductCard';
import { SkeletonProductGrid } from '../components/Skeleton';
import { applyFilters, DEFAULT_FILTERS } from '../components/FilterModal';
import { useDebounce } from '../hooks/useDebounce';
const Haptics = { impactAsync: () => {}, selectionAsync: () => {}, notificationAsync: () => {}, ImpactFeedbackStyle: {}, NotificationFeedbackType: {} };

// ── SORT OPTIONS ─────────────────────────────────────────────────
const SORT_OPTIONS = [
  { id: 'relevance',   label: 'Más relevantes',  icon: 'star-outline' },
  { id: 'best_seller', label: 'Más vendidos',     icon: 'trending-up-outline' },
  { id: 'worst_seller',label: 'Menos vendidos',   icon: 'trending-down-outline' },
  { id: 'price_asc',   label: 'Menor precio',     icon: 'arrow-up-outline' },
  { id: 'price_desc',  label: 'Mayor precio',     icon: 'arrow-down-outline' },
  { id: 'discount',    label: 'Mayor descuento',  icon: 'pricetag-outline' },
  { id: 'newest',      label: 'Más nuevos',       icon: 'time-outline' },
];

// ── PRICE RANGES ─────────────────────────────────────────────────
const PRICE_RANGES = [
  { id: 'any',       label: 'Cualquier precio', min: 0,    max: Infinity },
  { id: 'under500',  label: 'Hasta RD$ 500',   min: 0,    max: 500 },
  { id: '500_1500',  label: 'RD$ 500–1,500',   min: 500,  max: 1500 },
  { id: '1500_5000', label: 'RD$ 1,500–5,000', min: 1500, max: 5000 },
  { id: 'over5000',  label: 'RD$ 5,000+',      min: 5000, max: Infinity },
];

// ── RATING FILTERS ────────────────────────────────────────────────
const RATING_OPTIONS = [
  { id: 'any', label: 'Todos' },
  { id: '4.5', label: '4.5+ ⭐' },
  { id: '4.0', label: '4.0+ ⭐' },
  { id: '3.5', label: '3.5+ ⭐' },
];

// ── CATEGORIES (derived from products) ───────────────────────────
function getCategories(products) {
  const cats = [...new Set(products.map(p => p.category).filter(Boolean))];
  return ['Todas', ...cats];
}

// ── APPLY CUSTOM SORT ────────────────────────────────────────────
function applySort(list, sortId) {
  const arr = [...list];
  switch (sortId) {
    case 'best_seller':  return arr.sort((a, b) => (b.sold || 0) - (a.sold || 0));
    case 'worst_seller': return arr.sort((a, b) => (a.sold || 0) - (b.sold || 0));
    case 'price_asc':    return arr.sort((a, b) => a.price - b.price);
    case 'price_desc':   return arr.sort((a, b) => b.price - a.price);
    case 'discount':     return arr.sort((a, b) => (b.discount || 0) - (a.discount || 0));
    case 'newest':       return arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    default:             return arr;
  }
}

// ════════════════════════════════════════════════════════════════
// BOTTOM SHEET — generic reusable
// ════════════════════════════════════════════════════════════════
const BottomSheet = ({ visible, onClose, title, children }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const slideY = useRef(new Animated.Value(800)).current;
  const bgOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideY, { toValue: 0, friction: 22, tension: 220, useNativeDriver: true }),
        Animated.timing(bgOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideY, { toValue: 800, duration: 240, useNativeDriver: true }),
        Animated.timing(bgOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)', opacity: bgOpacity }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: colors.surface,
        borderTopLeftRadius: 28, borderTopRightRadius: 28,
        maxHeight: '85%',
        paddingBottom: insets.bottom + 16,
        shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 30,
        shadowOffset: { width: 0, height: -6 }, elevation: 30,
        transform: [{ translateY: slideY }],
      }}>
        {/* Handle */}
        <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginTop: 12, marginBottom: 8 }} />
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.borderLight }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surfaceDim, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="close" size={18} color={colors.text} />
          </TouchableOpacity>
        </View>
        {children}
      </Animated.View>
    </Modal>
  );
};

// ════════════════════════════════════════════════════════════════
// MAIN SCREEN
// ════════════════════════════════════════════════════════════════
const SearchResultsScreen = ({ navigation, route }) => {
  const initialQuery    = route?.params?.search    || '';
  const initialCategory = route?.params?.category  || 'Todas';
  const initialMaxPrice = route?.params?.maxPrice  ?? null;
  const initialMinPrice = route?.params?.minPrice  ?? null;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);

  // Filters
  const [sortId, setSortId]       = useState('relevance');
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [priceRange, setPriceRange] = useState('any');
  const [aiMaxPrice] = useState(initialMaxPrice);
  const [aiMinPrice] = useState(initialMinPrice);
  const [minRating, setMinRating]   = useState('any');
  const [onlyDeals, setOnlyDeals]   = useState(false);

  // Sheet visibility
  const [sheetSort, setSheetSort]         = useState(false);
  const [sheetCat, setSheetCat]           = useState(false);
  const [sheetPrice, setSheetPrice]       = useState(false);
  const [sheetRating, setSheetRating]     = useState(false);

  const products = useStore(s => s.products);
  const productsLoaded = useStore(s => s.productsLoaded);
  const trackSearch = useStore(s => s.trackSearch);
  const debouncedQuery = useDebounce(query, 300);
  const categories = useMemo(() => getCategories(products), [products]);

  useEffect(() => {
    if (productsLoaded || products.length > 0) {
      setLoading(false);
      return;
    }
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, [productsLoaded, products.length]);

  // Re-search when query changes
  useEffect(() => {
    if (debouncedQuery.length > 2) trackSearch(debouncedQuery);
  }, [debouncedQuery, trackSearch]);

  // ── Filtered results ────────────────────────────────────────
  const { exact, similar } = useMemo(() => {
    const q = debouncedQuery.toLowerCase().trim();
    const range = PRICE_RANGES.find(r => r.id === priceRange);
    const minR = minRating === 'any' ? 0 : parseFloat(minRating);

    const passesCommon = (p) => {
      const passCat = activeCategory === 'Todas' || p.category === activeCategory;
      const passRangeFilter = !range || range.id === 'any' || (p.price >= range.min && p.price <= range.max);
      const passAiMax = aiMaxPrice === null || p.price <= aiMaxPrice;
      const passAiMin = aiMinPrice === null || p.price >= aiMinPrice;
      const passPrice = passRangeFilter && passAiMax && passAiMin;
      const passRating = (p.rating ?? 0) >= minR || minR === 0;
      const passDeals = !onlyDeals || (p.discount > 0);
      return passCat && passPrice && passRating && passDeals;
    };

    if (!q) {
      const all = applySort(products.filter(passesCommon), sortId);
      return { exact: all, similar: [] };
    }

    const exactList   = [];
    const similarList = [];

    for (const p of products) {
      if (!passesCommon(p)) continue;
      const name   = (p.name || '').toLowerCase();
      const brand  = (p.brand || '').toLowerCase();
      const desc   = (p.description || '').toLowerCase();
      const cat    = (p.category || '').toLowerCase();

      if (name.includes(q) || brand.includes(q)) {
        exactList.push(p);
      } else if (desc.includes(q) || cat.includes(q)) {
        similarList.push(p);
      }
    }

    return {
      exact:   applySort(exactList, sortId),
      similar: applySort(similarList, sortId),
    };
  }, [products, debouncedQuery, sortId, activeCategory, priceRange, minRating, onlyDeals, aiMaxPrice, aiMinPrice]);

  const goDetail = useCallback((item) => {
    Haptics.selectionAsync();
    navigation.navigate('Detail', { id: item.id });
  }, [navigation]);

  const handleSearch = (text) => {
    setQuery(text);
  };

  const submitSearch = () => {
    if (query.length > 2) trackSearch(query);
  };

  // ── Active filter count ──────────────────────────────────────
  const activeCount = [
    sortId !== 'relevance',
    activeCategory !== 'Todas',
    priceRange !== 'any',
    minRating !== 'any',
    onlyDeals,
  ].filter(Boolean).length;

  const resetAll = () => {
    setSortId('relevance');
    setActiveCategory('Todas');
    setPriceRange('any');
    setMinRating('any');
    setOnlyDeals(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // ── Chip labels ──────────────────────────────────────────────
  const sortLabel    = SORT_OPTIONS.find(o => o.id === sortId)?.label || 'Ordenar';
  const catLabel     = activeCategory === 'Todas' ? 'Categoría' : activeCategory;
  const priceLabel   = PRICE_RANGES.find(r => r.id === priceRange)?.label || 'Precio';
  const ratingLabel  = minRating === 'any' ? 'Calificación' : `${minRating}+ ⭐`;

  const isChipActive = (key) => {
    if (key === 'sort')   return sortId !== 'relevance';
    if (key === 'cat')    return activeCategory !== 'Todas';
    if (key === 'price')  return priceRange !== 'any';
    if (key === 'rating') return minRating !== 'any';
    if (key === 'deals')  return onlyDeals;
    return false;
  };

  // ── Render product item ──────────────────────────────────────
  const renderItem = ({ item }) => (
    <View style={{ flex: 1, maxWidth: '48%' }}>
      <ProductCard product={item} onPress={() => goDetail(item)} />
    </View>
  );

  // ── Section separator component ──────────────────────────────
  const SimilarHeader = () => (
    similar.length > 0 ? (
      <View style={[s.sectionHead, { marginTop: 24 }]}>
        <View style={s.sectionDivider} />
        <Text style={[s.sectionLabel, { color: colors.textMuted }]}>Productos similares</Text>
        <View style={s.sectionDivider} />
      </View>
    ) : null
  );

  // Combine data for single FlatList
  const listData = useMemo(() => {
    if (similar.length === 0) return exact;
    // sentinel item separates the two sections
    return [...exact, { __separator: true, id: '__sep__' }, ...similar];
  }, [exact, similar]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>

      {/* ── Search bar ────────────────────────────────────── */}
      <View style={[s.searchRow, { backgroundColor: colors.background, borderBottomColor: colors.borderLight }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={[s.inputWrap, { backgroundColor: colors.surfaceDim }]}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={[s.input, { color: colors.text }]}
            value={query}
            onChangeText={handleSearch}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
            placeholder="Buscar productos..."
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Filter chips ──────────────────────────────────── */}
      <View style={[s.chipsOuter, { borderBottomColor: colors.borderLight, backgroundColor: colors.background }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipsRow}>

          {/* Reset badge */}
          {activeCount > 0 && (
            <TouchableOpacity style={[s.chip, { backgroundColor: colors.primary, borderColor: colors.primary }]} onPress={resetAll}>
              <Ionicons name="refresh" size={13} color="#fff" />
              <Text style={[s.chipText, { color: '#fff' }]}>{activeCount}</Text>
            </TouchableOpacity>
          )}

          {/* Ordenar */}
          <FilterChip
            label={sortLabel}
            icon="swap-vertical-outline"
            active={isChipActive('sort')}
            onPress={() => { Haptics.selectionAsync(); setSheetSort(true); }}
            colors={colors}
          />

          {/* Categorías */}
          <FilterChip
            label={catLabel}
            icon="grid-outline"
            active={isChipActive('cat')}
            onPress={() => { Haptics.selectionAsync(); setSheetCat(true); }}
            colors={colors}
          />

          {/* Precio */}
          <FilterChip
            label={priceLabel}
            icon="cash-outline"
            active={isChipActive('price')}
            onPress={() => { Haptics.selectionAsync(); setSheetPrice(true); }}
            colors={colors}
          />

          {/* Calificación */}
          <FilterChip
            label={ratingLabel}
            icon="star-outline"
            active={isChipActive('rating')}
            onPress={() => { Haptics.selectionAsync(); setSheetRating(true); }}
            colors={colors}
          />

          {/* Solo ofertas */}
          <FilterChip
            label="Ofertas"
            icon="pricetag-outline"
            active={onlyDeals}
            onPress={() => { Haptics.selectionAsync(); setOnlyDeals(v => !v); }}
            colors={colors}
          />

        </ScrollView>
      </View>

      {/* ── Results count ─────────────────────────────────── */}
      {!loading && query.length > 0 && (
        <View style={[s.countRow, { borderBottomColor: colors.borderLight }]}>
          <Text style={[s.countText, { color: colors.textMuted }]}>
            {exact.length + similar.length === 0
              ? 'Sin resultados'
              : `${exact.length + similar.length} resultado${exact.length + similar.length !== 1 ? 's' : ''} para "${query}"`}
          </Text>
        </View>
      )}

      {/* ── Product list ──────────────────────────────────── */}
      {loading ? (
        <View style={{ padding: 16 }}>
          <SkeletonProductGrid count={6} tone="silver" />
        </View>
      ) : listData.length === 0 ? (
        <View style={s.emptyWrap}>
          <Text style={{ fontSize: 42, marginBottom: 12 }}>🔍</Text>
          <Text style={[s.emptyTitle, { color: colors.text }]}>Sin resultados</Text>
          <Text style={[s.emptyBody, { color: colors.textMuted }]}>
            Intenta con otras palabras o ajusta los filtros.
          </Text>
          <TouchableOpacity style={[s.resetBtn, { backgroundColor: colors.primary }]} onPress={resetAll}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Limpiar filtros</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={item => item.id?.toString()}
          numColumns={2}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          columnWrapperStyle={{ gap: 12, marginBottom: 12 }}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 120 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            exact.length > 0 && query.length > 0 ? (
              <View style={[s.sectionHead, { marginBottom: 12 }]}>
                <Text style={[s.sectionLabel, { color: colors.text }]}>Resultados para "{query}"</Text>
                <Text style={[s.sectionCount, { color: colors.textMuted }]}>{exact.length} productos</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            if (item.__separator) {
              return (
                <View style={{ width: '100%', marginBottom: 12 }}>
                  <SimilarHeader />
                </View>
              );
            }
            // FlatList with numColumns=2 handles pairs automatically
            return renderItem({ item });
          }}
        />
      )}

      {/* ── SORT SHEET ───────────────────────────────────── */}
      <BottomSheet visible={sheetSort} onClose={() => setSheetSort(false)} title="Ordenar por">
        <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }} showsVerticalScrollIndicator={false}>
          {SORT_OPTIONS.map(opt => {
            const active = sortId === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[s.optRow, { backgroundColor: active ? colors.primaryTint : colors.surfaceElevated, borderColor: active ? colors.primary : colors.border }]}
                onPress={() => { Haptics.selectionAsync(); setSortId(opt.id); setSheetSort(false); }}
              >
                <View style={[s.optIcon, { backgroundColor: active ? colors.primary : colors.surfaceDim }]}>
                  <Ionicons name={opt.icon} size={16} color={active ? '#fff' : colors.textMuted} />
                </View>
                <Text style={[s.optLabel, { color: active ? colors.primary : colors.text, fontWeight: active ? '700' : '500' }]}>{opt.label}</Text>
                {active && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </BottomSheet>

      {/* ── CATEGORY SHEET ───────────────────────────────── */}
      <BottomSheet visible={sheetCat} onClose={() => setSheetCat(false)} title="Categorías">
        <ScrollView contentContainerStyle={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} showsVerticalScrollIndicator={false}>
          {categories.map(cat => {
            const active = activeCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[s.pill, { backgroundColor: active ? colors.primary : colors.surfaceDim, borderColor: active ? colors.primary : colors.border }]}
                onPress={() => { Haptics.selectionAsync(); setActiveCategory(cat); setSheetCat(false); }}
              >
                <Text style={[s.pillText, { color: active ? '#fff' : colors.text }]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </BottomSheet>

      {/* ── PRICE SHEET ──────────────────────────────────── */}
      <BottomSheet visible={sheetPrice} onClose={() => setSheetPrice(false)} title="Rango de precio">
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} showsVerticalScrollIndicator={false}>
          {PRICE_RANGES.map(r => {
            const active = priceRange === r.id;
            return (
              <TouchableOpacity
                key={r.id}
                style={[s.optRow, { backgroundColor: active ? colors.primaryTint : colors.surfaceElevated, borderColor: active ? colors.primary : colors.border }]}
                onPress={() => { Haptics.selectionAsync(); setPriceRange(r.id); setSheetPrice(false); }}
              >
                <Ionicons name="cash-outline" size={18} color={active ? colors.primary : colors.textMuted} />
                <Text style={[s.optLabel, { color: active ? colors.primary : colors.text, fontWeight: active ? '700' : '500' }]}>{r.label}</Text>
                {active && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </BottomSheet>

      {/* ── RATING SHEET ─────────────────────────────────── */}
      <BottomSheet visible={sheetRating} onClose={() => setSheetRating(false)} title="Calificación mínima">
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} showsVerticalScrollIndicator={false}>
          {RATING_OPTIONS.map(r => {
            const active = minRating === r.id;
            return (
              <TouchableOpacity
                key={r.id}
                style={[s.optRow, { backgroundColor: active ? colors.primaryTint : colors.surfaceElevated, borderColor: active ? colors.primary : colors.border }]}
                onPress={() => { Haptics.selectionAsync(); setMinRating(r.id); setSheetRating(false); }}
              >
                <Ionicons name="star-outline" size={18} color={active ? colors.primary : colors.textMuted} />
                <Text style={[s.optLabel, { color: active ? colors.primary : colors.text, fontWeight: active ? '700' : '500' }]}>{r.label}</Text>
                {active && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </BottomSheet>

    </SafeAreaView>
  );
};

// ── Chip component ────────────────────────────────────────────────
const FilterChip = ({ label, icon, active, onPress, colors }) => (
  <TouchableOpacity
    onPress={onPress}
    style={[s.chip, {
      backgroundColor: active ? colors.primaryTint : colors.surfaceDim,
      borderColor: active ? colors.primary : colors.border,
    }]}
  >
    <Ionicons name={icon} size={13} color={active ? colors.primary : colors.textMuted} />
    <Text style={[s.chipText, { color: active ? colors.primary : colors.textSecondary, fontWeight: active ? '700' : '500' }]}>
      {label}
    </Text>
    <Ionicons name="chevron-down" size={11} color={active ? colors.primary : colors.textMuted} />
  </TouchableOpacity>
);

// ── Styles ────────────────────────────────────────────────────────
const s = StyleSheet.create({
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: 1, gap: 10,
  },
  backBtn: { padding: 4 },
  inputWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    borderRadius: 50, paddingHorizontal: 12, height: 42, gap: 8,
  },
  input: { flex: 1, fontSize: 15, fontWeight: '500', height: '100%' },
  chipsOuter: { borderBottomWidth: 1 },
  chipsRow: { paddingHorizontal: 12, paddingVertical: 10, gap: 8, flexDirection: 'row' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 50, borderWidth: 1.5,
  },
  chipText: { fontSize: 13 },
  countRow: { paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1 },
  countText: { fontSize: 12, fontWeight: '500' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  sectionLabel: { fontSize: 14, fontWeight: '700' },
  sectionCount: { fontSize: 12, fontWeight: '500' },
  sectionDivider: { flex: 1, height: 1, backgroundColor: '#e0e0e0', marginHorizontal: 8 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  emptyBody: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  resetBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 50 },
  optRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: 12, borderWidth: 1.5,
  },
  optIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  optLabel: { flex: 1, fontSize: 15 },
  pill: {
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 50, borderWidth: 1.5,
  },
  pillText: { fontSize: 13, fontWeight: '600' },
});

export default SearchResultsScreen;
