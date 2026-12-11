import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Image,
  ActivityIndicator,
  FlatList,
  Keyboard,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import { spacing, radius } from '../theme/spacing';
const Haptics = { impactAsync: () => {}, selectionAsync: () => {}, notificationAsync: () => {}, ImpactFeedbackStyle: {}, NotificationFeedbackType: {} };
import { parseSearchIntent } from '../utils/searchAI';
import { useDebounce } from '../hooks/useDebounce';
import { filterAndRankCatalog } from '../domain/catalog';
import AIBadge from '../components/AIBadge';
import OptimizedImage from '../components/OptimizedImage';

const EMPTY_ARR = [];
const fmtRD = (val) =>
  `RD$ ${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const SearchScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const searchHistory = useStore(s => s.searchHistory || EMPTY_ARR);
  const products      = useStore(s => s.products || EMPTY_ARR);
  const categories    = useStore(s => s.categories || EMPTY_ARR);
  const searchCatalogRemote = useStore(s => s.searchCatalogRemote);
  const recentlyViewed = useStore(s => s.recentlyViewed || EMPTY_ARR);
  const [remoteMatches, setRemoteMatches] = useState([]);

  // ── Default sections (no query) ───────────────────────────────
  const featuredProducts = useMemo(() => products.slice(0, 8), [products]);
  const historyProducts  = useMemo(() =>
    recentlyViewed.slice(0, 8).map(id => products.find(p => p.id === id)).filter(Boolean),
    [recentlyViewed, products]
  );
  const exploreProducts  = useMemo(() => products.slice(10, 16), [products]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2 || typeof searchCatalogRemote !== 'function') {
      setRemoteMatches([]);
      return undefined;
    }
    let cancelled = false;
    searchCatalogRemote({ query: trimmed, limit: 24 }).then((res) => {
      if (!cancelled && Array.isArray(res?.items)) {
        setRemoteMatches(res.items);
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, searchCatalogRemote]);

  // ── Live instant matches (query >= 2, tildes y alcance remoto) ─
  const liveResults = useMemo(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) return [];
    const seen = new Set();
    const pool = [];
    for (const item of [...remoteMatches, ...products]) {
      if (!item?.id || seen.has(String(item.id))) continue;
      seen.add(String(item.id));
      pool.push(item);
    }
    return filterAndRankCatalog(pool, { query: trimmed }).items.slice(0, 6);
  }, [remoteMatches, products, debouncedQuery]);

  // ── AI recommended products (after Groq returns) ──────────────
  const aiProducts = useMemo(() => {
    if (!aiSuggestion) return [];
    const seen = new Set();
    const pool = [];
    for (const item of [...remoteMatches, ...products]) {
      if (!item?.id || seen.has(String(item.id))) continue;
      seen.add(String(item.id));
      pool.push(item);
    }
    return filterAndRankCatalog(pool, {
      query: aiSuggestion.query || '',
      category: aiSuggestion.category || 'Todo',
      minPrice: aiSuggestion.minPrice,
      maxPrice: aiSuggestion.maxPrice,
    }).items.slice(0, 8);
  }, [remoteMatches, products, aiSuggestion]);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, []);

  // ── AI debounce + AbortController ─────────────────────────────
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 4) {
      setAiSuggestion(null);
      setAiLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setAiLoading(true);

    const timer = setTimeout(async () => {
      const result = await parseSearchIntent(trimmed, {
        signal: controller.signal,
        categories,
      });
      if (active && !controller.signal.aborted) {
        setAiSuggestion(result);
        setAiLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [debouncedQuery, categories]);

  const goDetail = useCallback((item) => {
    Haptics.selectionAsync();
    navigation.navigate('Detail', { id: item.id });
  }, [navigation]);

  const handleSearchSubmit = useCallback((text) => {
    if (!text.trim()) return;
    Haptics.selectionAsync();
    navigation.navigate('SearchResults', { search: text });
  }, [navigation]);

  const handleAiSuggestion = useCallback(() => {
    if (!aiSuggestion) return;
    Haptics.selectionAsync();
    navigation.navigate('SearchResults', {
      search: aiSuggestion.query,
      category: aiSuggestion.category,
      maxPrice: aiSuggestion.maxPrice,
      minPrice: aiSuggestion.minPrice,
    });
  }, [aiSuggestion, navigation]);

  const isTyping = query.trim().length >= 2;

  return (
    <View style={[styles.safe, { paddingTop: Math.max(insets.top, StatusBar.currentHeight || 28) }]}>

      {/* ── Search Header ─────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          delayPressIn={0}
          hitSlop={8}
          onPress={() => {
            Keyboard.dismiss();
            navigation.goBack();
          }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.inputWrapper}>
          <Ionicons name="search" size={20} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="¿Qué estás buscando hoy?"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={(e) => handleSearchSubmit(e.nativeEvent.text)}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── AI chip ───────────────────────────────────────────── */}
      {(aiLoading || aiSuggestion) && (
        <View style={styles.aiRow}>
          {aiLoading ? (
            <View style={styles.aiChipLoading}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.aiChipLoadingText}>Schopy IA analizando...</Text>
            </View>
          ) : aiSuggestion ? (
            <View style={{ gap: 6 }}>
              <AIBadge label="Sugerencia generada con IA" />
              <TouchableOpacity style={styles.aiChip} onPress={handleAiSuggestion} activeOpacity={0.8}>
                <Ionicons name="sparkles" size={14} color={colors.primary} />
                <Text style={styles.aiChipText} numberOfLines={1}>{aiSuggestion.label}</Text>
                <Ionicons name="arrow-forward" size={13} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      )}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >

        {/* ═══════════════════════════════════════════════════════
            LIVE SEARCH MODE
        ═══════════════════════════════════════════════════════ */}
        {isTyping ? (
          <>
            {/* Instant local matches */}
            <View style={styles.section}>
              <View style={styles.liveHeader}>
                <Text style={styles.sectionTitle}>
                  {liveResults.length > 0
                    ? `${liveResults.length} resultado${liveResults.length > 1 ? 's' : ''}`
                    : 'Sin resultados exactos'}
                </Text>
                {liveResults.length > 0 && (
                  <TouchableOpacity
                    onPress={() => handleSearchSubmit(query)}
                    style={styles.seeAllBtn}
                  >
                    <Text style={styles.seeAllText}>Ver todos</Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                  </TouchableOpacity>
                )}
              </View>

              {liveResults.length === 0 ? (
                <View style={styles.noResultsRow}>
                  <Ionicons name="search-outline" size={20} color={colors.textMuted} />
                  <Text style={styles.noResultsText}>Prueba con otro término</Text>
                </View>
              ) : (
                liveResults.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.liveRow}
                    onPress={() => goDetail(p)}
                    activeOpacity={0.75}
                  >
                    <OptimizedImage
                      uri={p.image || p.imageUrl}
                      alt={p.name || 'Resultado de búsqueda'}
                      width={160}
                      style={styles.liveRowImg}
                    />
                    <View style={styles.liveRowInfo}>
                      <Text style={styles.liveRowName} numberOfLines={1}>{p.name}</Text>
                      {p.brand && (
                        <Text style={styles.liveRowBrand} numberOfLines={1}>{p.brand}</Text>
                      )}
                      <View style={styles.liveRowPriceRow}>
                        <Text style={styles.liveRowPrice}>{fmtRD(p.price)}</Text>
                        {p.originalPrice && (
                          <Text style={styles.liveRowOriginal}>{fmtRD(p.originalPrice)}</Text>
                        )}
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.borderStrong} />
                  </TouchableOpacity>
                ))
              )}
            </View>

            {/* AI Recommendations */}
            {aiProducts.length > 0 && (
              <View style={styles.section}>
                <View style={styles.liveHeader}>
                  <View style={styles.aiSectionLabel}>
                    <Ionicons name="sparkles" size={14} color={colors.primary} />
                    <Text style={styles.sectionTitle}>
                      {aiSuggestion?.category
                        ? `Recomendado · ${aiSuggestion.category}`
                        : 'Schopy recomienda'}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={handleAiSuggestion} style={styles.seeAllBtn}>
                    <Text style={styles.seeAllText}>Ver todos</Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                  </TouchableOpacity>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hScroll}
                >
                  {aiProducts.map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      style={styles.aiCard}
                      onPress={() => goDetail(p)}
                      activeOpacity={0.8}
                    >
                      <OptimizedImage
                        uri={p.image || p.imageUrl}
                        alt={p.name || 'Producto sugerido con IA'}
                        width={260}
                        style={styles.aiCardImg}
                      />
                      <View style={styles.aiCardInfo}>
                        <Text style={styles.aiCardName} numberOfLines={2}>{p.name}</Text>
                        <Text style={styles.aiCardPrice}>{fmtRD(p.price)}</Text>
                        <View style={styles.ratingRow}>
                          <Ionicons name="star" size={11} color="#9E5A00" />
                          <Text style={styles.ratingText}>
                            {p.rating != null && !isNaN(Number(p.rating)) ? Number(p.rating).toFixed(1) : 'Nuevo'}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </>
        ) : (
          /* ═══════════════════════════════════════════════════════
              DEFAULT MODE (no query)
          ═══════════════════════════════════════════════════════ */
          <>
            {searchHistory.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Búsquedas recientes</Text>
                <View style={styles.historyWrap}>
                  {searchHistory.map((item, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={styles.historyChip}
                      onPress={() => navigation.navigate('SearchResults', { search: item })}
                    >
                      <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                      <Text style={styles.historyText}>{item}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Descubre en Schopy</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                {featuredProducts.map((p, idx) => (
                  <TouchableOpacity key={p.id ?? `pop-${idx}`} style={styles.popularCard} onPress={() => goDetail(p)} activeOpacity={0.8}>
                    <OptimizedImage
                      uri={p.image || p.imageUrl}
                      alt={p.name || 'Producto destacado'}
                      width={160}
                      style={styles.popularImg}
                    />
                    <Text style={styles.popularName} numberOfLines={2}>{p.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {historyProducts.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Vistos recientemente</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                  {historyProducts.map((p, idx) => (
                    <TouchableOpacity key={p.id ?? `hist-${idx}`} style={styles.historyCard} onPress={() => goDetail(p)} activeOpacity={0.8}>
                      <OptimizedImage
                        uri={p.image || p.imageUrl}
                        alt={p.name || 'Visto recientemente'}
                        width={240}
                        style={styles.historyImg}
                      />
                      <Text style={styles.historyCardName} numberOfLines={1}>{p.name}</Text>
                      <View style={styles.ratingRow}>
                        <Ionicons name="star" size={12} color="#9E5A00" />
                        <Text style={styles.ratingText}>
                          {p.rating != null && !isNaN(Number(p.rating)) ? Number(p.rating).toFixed(1) : 'Nuevo'}
                        </Text>
                      </View>
                      <Text style={styles.price}>${p.price?.toFixed(2)}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Más en Schopy</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                {exploreProducts.map((p, idx) => (
                  <TouchableOpacity key={p.id ?? `rec-${idx}`} style={styles.historyCard} onPress={() => goDetail(p)} activeOpacity={0.8}>
                    <OptimizedImage
                      uri={p.image || p.imageUrl}
                      alt={p.name || 'Explorar en Schopy'}
                      width={240}
                      style={styles.historyImg}
                    />
                    <Text style={styles.historyCardName} numberOfLines={1}>{p.name}</Text>
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={12} color="#9E5A00" />
                      <Text style={styles.ratingText}>
                        {p.rating != null && !isNaN(Number(p.rating)) ? Number(p.rating).toFixed(1) : 'Nuevo'}
                      </Text>
                    </View>
                    <Text style={styles.price}>${p.price?.toFixed(2)}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </>
        )}

      </ScrollView>
    </View>
  );
};

function getStyles(colors) { return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { marginRight: 12 },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceDim,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: { marginRight: 8 },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '500',
    height: '100%',
  },
  clearBtn: { padding: 4 },

  // ── AI chip ──────────────────────────────────────────────────
  aiRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.background,
  },
  aiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  aiChipText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  aiChipLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  aiChipLoadingText: { color: colors.textMuted, fontSize: 13 },

  // ── Sections ─────────────────────────────────────────────────
  section: { marginTop: 24, paddingBottom: 4 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  liveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 16,
    marginBottom: 4,
  },
  aiSectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingLeft: 8,
  },
  seeAllText: { color: colors.primary, fontSize: 13, fontWeight: '600' },

  // ── Live result rows ─────────────────────────────────────────
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  liveRowImg: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceDim,
  },
  liveRowInfo: { flex: 1 },
  liveRowName: { fontSize: 14, fontWeight: '600', color: colors.text },
  liveRowBrand: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  liveRowPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 3 },
  liveRowPrice: { fontSize: 14, fontWeight: '800', color: colors.text },
  liveRowOriginal: {
    fontSize: 11,
    color: colors.textStrike,
    textDecorationLine: 'line-through',
  },
  noResultsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  noResultsText: { color: colors.textMuted, fontSize: 14 },

  // ── AI product cards ─────────────────────────────────────────
  hScroll: { paddingHorizontal: 16, gap: 12 },
  aiCard: {
    width: 130,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  aiCardImg: {
    width: '100%',
    height: 100,
    backgroundColor: colors.surfaceDim,
  },
  aiCardInfo: { padding: 8 },
  aiCardName: { fontSize: 12, fontWeight: '600', color: colors.text, lineHeight: 16 },
  aiCardPrice: { fontSize: 13, fontWeight: '800', color: colors.text, marginTop: 4 },

  // ── Default sections ─────────────────────────────────────────
  historyWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: 16,
  },
  historyChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.surfaceDim,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyText: { color: colors.textSecondary, fontSize: 13, fontWeight: '500' },
  popularCard: { width: 72, alignItems: 'center' },
  popularImg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surfaceDim,
    marginBottom: 6,
  },
  popularName: { fontSize: 11, color: colors.textSecondary, textAlign: 'center', lineHeight: 14 },
  historyCard: { width: 120 },
  historyImg: {
    width: 120,
    height: 120,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceDim,
    marginBottom: 8,
  },
  historyCardName: { fontSize: 12, color: colors.text, fontWeight: '500', marginBottom: 4 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 2 },
  ratingText: { fontSize: 11, color: colors.textMuted },
  price: { fontSize: 14, fontWeight: '700', color: colors.text },
}); }

export default SearchScreen;
