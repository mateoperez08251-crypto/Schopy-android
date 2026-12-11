import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Share,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useToast } from '../components/Toast';
import ProductCard from '../components/ProductCard';
import OptimizedImage from '../components/OptimizedImage';
import EmptyState from '../components/EmptyState';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';
import { getCachedVendor, fetchVendorCached } from '../utils/vendorCache';
import { filterAndRankCatalog } from '../domain/catalog';

const EMPTY_ARR = [];

const StoreProfileScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const rawParams = route.params ?? {};
  const sellerId = sanitizeRouteId(rawParams.sellerId || rawParams.storeId);
  const [vendorInfo, setVendorInfo] = useState(() => getCachedVendor(sellerId));

  useEffect(() => {
    if (!sellerId) return undefined;
    const cached = getCachedVendor(sellerId);
    if (cached) {
      setVendorInfo(cached);
      return undefined;
    }
    let cancelled = false;
    fetchVendorCached(sellerId).then((data) => {
      if (!cancelled && data) setVendorInfo(data);
    });
    return () => {
      cancelled = true;
    };
  }, [sellerId]);

  const rawSellerName = sanitizeRouteText(rawParams.sellerName || rawParams.storeName, 80);
  const isGenericFallback =
    !rawSellerName ||
    rawSellerName === 'Tienda verificada' ||
    rawSellerName === 'Tienda en Schopy';
  const sellerName =
    (isGenericFallback ? vendorInfo?.store_name : rawSellerName) ||
    vendorInfo?.store_name ||
    rawSellerName ||
    'Tienda en Schopy';
  const storeSubtitle =
    sanitizeRouteText(rawParams.storeSubtitle, 80) ||
    sanitizeRouteText(vendorInfo?.description, 80);
  const storeImage =
    (typeof vendorInfo?.logo_url === 'string' && vendorInfo.logo_url.startsWith('https://')
      ? vendorInfo.logo_url
      : '') ||
    (typeof rawParams.storeImage === 'string' ? rawParams.storeImage : '');
  const verified = Boolean(vendorInfo?.verified ?? rawParams.verified);
  const isTopStore = Boolean(vendorInfo?.is_top_store ?? rawParams.isTopStore);

  const products = useStore((s) => s.products || EMPTY_ARR);
  const fetchVendorProducts = useStore((s) => s.fetchVendorProducts);
  const followedStores = useStore((s) => s.followedStores || EMPTY_ARR);
  const toggleFollowStore = useStore((s) => s.toggleFollowStore);
  const [remoteStoreProducts, setRemoteStoreProducts] = useState([]);

  useEffect(() => {
    if (!sellerId || typeof fetchVendorProducts !== 'function') {
      setRemoteStoreProducts([]);
      return undefined;
    }
    let cancelled = false;
    fetchVendorProducts(sellerId).then((items) => {
      if (!cancelled && Array.isArray(items)) {
        setRemoteStoreProducts(items);
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sellerId, fetchVendorProducts]);

  const handleSelectProduct = useCallback(
    (p) => {
      if (p?.id) navigation.push('Detail', { id: p.id });
    },
    [navigation]
  );

  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('Todo');

  const storeProducts = useMemo(() => {
    if (!sellerId) return [];
    const seen = new Set();
    const out = [];
    for (const p of [...remoteStoreProducts, ...products]) {
      if (!p?.id || seen.has(String(p.id))) continue;
      if (String(p.vendorId || p.sellerId || '') !== String(sellerId)) continue;
      seen.add(String(p.id));
      out.push(p);
    }
    return out;
  }, [remoteStoreProducts, products, sellerId]);

  const isFollowing = followedStores.some((store) =>
    typeof store === 'string' ? store === sellerId : store.id === sellerId
  );

  const categories = useMemo(() => {
    const set = new Set();
    storeProducts.forEach((p) => {
      if (p.category) set.add(String(p.category));
    });
    return ['Todo', ...Array.from(set)];
  }, [storeProducts]);

  const filteredProducts = useMemo(() => {
    return filterAndRankCatalog(storeProducts, {
      query,
      category: activeCat,
      vendorId: sellerId,
    }).items;
  }, [storeProducts, activeCat, query, sellerId]);

  const totalSold = useMemo(
    () => storeProducts.reduce((sum, p) => sum + (Number(p.sold) || 0), 0),
    [storeProducts]
  );

  const ratedProducts = useMemo(
    () =>
      storeProducts.filter(
        (p) => p.rating != null && !Number.isNaN(Number(p.rating)) && Number(p.rating) > 0
      ),
    [storeProducts]
  );

  const avgRatingText = useMemo(() => {
    if (ratedProducts.length === 0) return null;
    const sum = ratedProducts.reduce((acc, p) => acc + Number(p.rating), 0);
    return (sum / ratedProducts.length).toFixed(1);
  }, [ratedProducts]);

  const handleToggleFollow = useCallback(() => {
    toggleFollowStore({ id: sellerId || 'default', name: sellerName });
    showToast(
      isFollowing ? `Dejaste de seguir a ${sellerName}` : `Siguiendo a ${sellerName}`,
      'info'
    );
  }, [toggleFollowStore, sellerId, sellerName, isFollowing, showToast]);

  const handleShareStore = useCallback(async () => {
    try {
      await Share.share({
        message: `Mira ${sellerName} en Schopy RD: https://schopy.app/tienda/${sellerId || ''}`,
      });
    } catch {
      showToast('No se pudo compartir la tienda', 'error');
    }
  }, [sellerName, sellerId, showToast]);

  return (
    <View style={[styles.safe, { paddingTop: Math.max(insets.top, StatusBar.currentHeight || 28) }]}>
      {/* Contextual Header sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.roundBtn}
            delayPressIn={0}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Volver atrás"
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">
              {sellerName}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {vendorInfo?.city
                ? `${vendorInfo.city}, República Dominicana`
                : 'República Dominicana'}
            </Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.chatHeaderBtn}
            delayPressIn={0}
            hitSlop={8}
            onPress={() =>
              navigation.navigate('VendorChat', {
                vendorId: sellerId || 'default',
                vendorName: sellerName,
                productName: 'productos en general',
              })
            }
            accessibilityRole="button"
            accessibilityLabel="Chatear con la tienda"
            activeOpacity={0.8}
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={19}
              color={colors.primary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.roundBtn}
            delayPressIn={0}
            hitSlop={8}
            onPress={handleShareStore}
            accessibilityRole="button"
            accessibilityLabel="Compartir tienda"
            activeOpacity={0.8}
          >
            <Ionicons name="share-outline" size={19} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
      >
        {/* Storefront Identity Card */}
        <View style={styles.identityCard}>
          <View style={styles.identityTopRow}>
            <View style={styles.identityLeft}>
              {storeImage ? (
                <OptimizedImage
                  uri={storeImage}
                  alt={sellerName}
                  width={120}
                  style={styles.storeAvatarImg}
                />
              ) : (
                <View style={styles.storeAvatarFallback}>
                  <Ionicons name="storefront-outline" size={26} color={colors.primary} />
                </View>
              )}

              <View style={styles.identityTextCol}>
                <View style={styles.badgesRow}>
                  {isTopStore && (
                    <View style={styles.topStoreBadge}>
                      <Text style={styles.topStoreText}>¡TIENDA DURA!</Text>
                    </View>
                  )}
                  {verified && (
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={colors.success}
                    />
                  )}
                </View>
                <Text style={styles.storeBio} numberOfLines={2}>
                  {storeSubtitle || 'Tienda verificada en República Dominicana'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.followBtn, isFollowing && styles.followBtnActive]}
              onPress={handleToggleFollow}
              accessibilityRole="button"
              activeOpacity={0.85}
            >
              <Ionicons
                name={isFollowing ? 'checkmark' : 'add'}
                size={16}
                color={isFollowing ? colors.text : '#FFFFFF'}
              />
              <Text
                style={[styles.followBtnText, isFollowing && styles.followBtnTextActive]}
              >
                {isFollowing ? 'Siguiendo' : 'Seguir'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 3-Column Metrics Strip (solo datos reales) */}
          <View style={styles.metricsRow}>
            <View style={styles.metricCell}>
              <Text style={styles.metricValue}>
                {verified ? 'Verificada' : 'Activa'}
              </Text>
              <Text style={styles.metricLabel}>Tienda oficial RD</Text>
            </View>

            <View style={styles.metricCell}>
              <Text style={[styles.metricValue, { color: colors.success }]}>
                {avgRatingText ? `${avgRatingText} ★` : `${totalSold}`}
              </Text>
              <Text style={styles.metricLabel}>
                {avgRatingText ? 'Calificación' : 'Ventas'}
              </Text>
            </View>

            <View style={styles.metricCell}>
              <Text style={styles.metricValue}>{storeProducts.length}</Text>
              <Text style={styles.metricLabel}>Artículos</Text>
            </View>
          </View>
        </View>

        {/* Search in Store & Dynamic Category Chips */}
        <View style={styles.filterBlock}>
          <View style={styles.searchPill}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={`Buscar en ${sellerName}...`}
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity
                onPress={() => setQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={17} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {categories.map((cat) => {
              const active = activeCat === cat;
              const label =
                cat === 'Todo' ? `Todo (${storeProducts.length})` : cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setActiveCat(cat)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Edge-to-Edge 2-Column Store Catalog */}
        {filteredProducts.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="storefront-outline"
              title="Sin productos en esta vista"
              subtitle="Prueba otra categoría o limpia tu búsqueda dentro de la tienda."
            />
          </View>
        ) : (
          <View style={styles.edgeGrid}>
            {filteredProducts.map((p, idx) => (
              <View key={p.id} style={styles.edgeCell}>
                <ProductCard
                  product={p}
                  edgeToEdge={true}
                  isRightColumn={idx % 2 === 1}
                  onSelect={handleSelectProduct}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 10,
      gap: 10,
    },
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    roundBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chatHeaderBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: {
      flex: 1,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },

    identityCard: {
      marginHorizontal: 20,
      marginTop: 4,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 14,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    identityTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    identityLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    storeAvatarImg: {
      width: 56,
      height: 56,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceDim,
    },
    storeAvatarFallback: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    identityTextCol: {
      flex: 1,
      gap: 4,
    },
    badgesRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    topStoreBadge: {
      backgroundColor: colors.purple,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    topStoreText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    storeBio: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 16,
    },
    followBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      minHeight: 36,
    },
    followBtnActive: {
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
    },
    followBtnText: {
      color: '#FFFFFF',
      fontSize: 12.5,
      fontWeight: '700',
    },
    followBtnTextActive: {
      color: colors.text,
    },
    metricsRow: {
      flexDirection: 'row',
      gap: 8,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 12,
    },
    metricCell: {
      flex: 1,
      backgroundColor: colors.surfaceDim,
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 8,
      alignItems: 'center',
      gap: 2,
    },
    metricValue: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    metricLabel: {
      color: colors.textMuted,
      fontSize: 11,
      textAlign: 'center',
    },

    filterBlock: {
      paddingHorizontal: 20,
      paddingVertical: 14,
      gap: 10,
    },
    searchPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      minHeight: 44,
    },
    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 13.5,
      paddingVertical: 8,
    },
    chipsRow: {
      gap: 8,
    },
    chip: {
      paddingHorizontal: 14,
      minHeight: 34,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    chipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    emptyWrap: {
      paddingHorizontal: 20,
      paddingTop: 10,
    },
    edgeGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 0,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    edgeCell: {
      width: '50%',
    },
  });

export default StoreProfileScreen;
