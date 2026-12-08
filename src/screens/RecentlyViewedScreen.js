import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';

const fmtRD = (price) =>
  `RD$ ${Number(price || 0).toLocaleString('en-US', {
    maximumFractionDigits: 0,
  })}`;

const classifyPeriod = (ts) => {
  if (!Number.isFinite(ts)) return null;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (ts >= startOfToday) return 'hoy';
  if (now.getTime() - ts <= 7 * 24 * 60 * 60 * 1000) return 'semana';
  return 'older';
};

const formatRelativeTime = (ts) => {
  if (!Number.isFinite(ts)) return null;
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - ts);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;

  if (diffMs < 2 * 60 * 1000) return 'Ahora';
  if (diffMs < 60 * 60 * 1000) return `Hace ${Math.floor(diffMs / 60000)} min`;
  if (ts >= startOfToday) return `Hace ${Math.max(1, Math.floor(diffMs / 3600000))} h`;
  if (ts >= startOfYesterday) return 'Ayer';

  const diffDays = Math.floor((startOfToday - ts) / (24 * 60 * 60 * 1000)) + 1;
  if (diffDays <= 7) return `Hace ${diffDays} días`;

  return new Intl.DateTimeFormat('es-DO', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(ts));
};

const RecentlyViewedScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();

  const recentlyViewed = useStore((s) => s.recentlyViewed) || [];
  const recentlyViewedAt = useStore((s) => s.recentlyViewedAt) || {};
  const products = useStore((s) => s.products) || [];
  const clearPersonalTrackingData = useStore((s) => s.clearPersonalTrackingData);
  const [filter, setFilter] = useState('all');

  const allItems = useMemo(() => {
    return recentlyViewed
      .map((id) => {
        const product = products.find((p) => String(p.id) === String(id));
        if (!product) return null;
        const ts = recentlyViewedAt[id] ?? recentlyViewedAt[product.id];
        return {
          ...product,
          _viewedAt: Number.isFinite(ts) ? ts : null,
          _period: classifyPeriod(ts),
        };
      })
      .filter(Boolean);
  }, [recentlyViewed, recentlyViewedAt, products]);

  const todayCount = useMemo(
    () => allItems.filter((item) => item._period === 'hoy').length,
    [allItems]
  );

  const weekCount = useMemo(
    () => allItems.filter((item) => item._period === 'semana').length,
    [allItems]
  );

  const items = useMemo(() => {
    if (filter === 'hoy') return allItems.filter((item) => item._period === 'hoy');
    if (filter === 'semana') return allItems.filter((item) => item._period === 'semana');
    return allItems;
  }, [allItems, filter]);

  const filterChips = useMemo(
    () => [
      { id: 'all', label: `Todos (${allItems.length})` },
      { id: 'hoy', label: `Hoy (${todayCount})` },
      { id: 'semana', label: `Esta semana (${weekCount})` },
    ],
    [allItems.length, todayCount, weekCount]
  );

  const handleClear = () => {
    if (allItems.length === 0) return;
    Alert.alert(
      'Limpiar historial',
      '¿Deseas borrar tus productos vistos recientemente?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpiar',
          style: 'destructive',
          onPress: () => clearPersonalTrackingData?.(),
        },
      ]
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Vistos recientemente
            </Text>
            <Text style={styles.headerSub}>
              {items.length} producto{items.length === 1 ? '' : 's'} reciente{items.length === 1 ? '' : 's'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.clearBtn, allItems.length === 0 && styles.clearBtnDisabled]}
          onPress={handleClear}
          disabled={allItems.length === 0}
          accessibilityRole="button"
          accessibilityLabel="Limpiar historial"
          activeOpacity={0.8}
        >
          <Text style={styles.clearText}>Limpiar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.chipsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setFilter(chip.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                activeOpacity={0.85}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={{ gap: 0 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          items.length > 0 && styles.listContentBordered,
          { paddingBottom: insets.bottom + 32 },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <Ionicons name="time-outline" size={28} color={colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>
              {allItems.length > 0 ? 'Sin vistos en este periodo' : 'Historial vacío'}
            </Text>
            <Text style={styles.emptySub}>
              Aquí aparecerán los productos que explores en Schopy.
            </Text>
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => {
                if (allItems.length > 0) {
                  setFilter('all');
                } else {
                  navigation.navigate('Tabs', { screen: 'Shopping' });
                }
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.exploreText}>
                {allItems.length > 0 ? 'Ver todos' : 'Explorar catálogo'}
              </Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => {
          const img = Array.isArray(item.images) ? item.images[0] : item.image;
          const timeLabel = formatRelativeTime(item._viewedAt);
          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.88}
              onPress={() => navigation.navigate('Detail', { product: item })}
            >
              <View style={styles.imgWrap}>
                {img ? (
                  <Image
                    source={{ uri: img }}
                    alt={item.name || 'Producto visto recientemente'}
                    accessibilityLabel={item.name || 'Producto visto recientemente'}
                    style={styles.cardImg}
                    accessible={true}
                    accessibilityRole="image"
                  />
                ) : (
                  <View style={[styles.cardImg, styles.imgPlaceholder]}>
                    <Ionicons name="image-outline" size={24} color={colors.textMuted} />
                  </View>
                )}
                {timeLabel ? (
                  <View style={styles.timeBadge}>
                    <Text style={styles.timeBadgeText}>{timeLabel}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.cardBody}>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.cardStore} numberOfLines={1}>
                    {item.vendorName || item.store || 'Tienda en Schopy'}
                  </Text>
                  <Text style={styles.cardPrice}>{fmtRD(item.price)}</Text>
                </View>

                <View style={styles.viewPill}>
                  <Text style={styles.viewPillText}>Ver producto</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingHorizontal: 20,
      paddingVertical: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitleWrap: { flex: 1, minWidth: 0 },
    headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
    headerSub: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 1,
      fontVariant: ['tabular-nums'],
    },
    clearBtn: {
      borderRadius: 50,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 7,
    },
    clearBtnDisabled: { opacity: 0.45 },
    clearText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
    chipsWrap: { backgroundColor: colors.background },
    chipsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 20,
      paddingVertical: 12,
    },
    chip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 50,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
    chipTextActive: { color: '#FFFFFF' },
    listContent: { paddingHorizontal: 0, gap: 0, flexGrow: 1 },
    listContentBordered: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    card: {
      width: '50%',
      backgroundColor: colors.surface,
      borderRadius: 0,
      borderRightWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.borderLight,
      overflow: 'hidden',
    },
    imgWrap: { position: 'relative', width: '100%' },
    cardImg: { width: '100%', aspectRatio: 1, backgroundColor: colors.surfaceDim },
    imgPlaceholder: { alignItems: 'center', justifyContent: 'center' },
    timeBadge: {
      position: 'absolute',
      bottom: 8,
      left: 8,
      borderRadius: 50,
      backgroundColor: 'rgba(38, 38, 41, 0.80)',
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    timeBadgeText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
    cardBody: {
      padding: 10,
      flex: 1,
      justifyContent: 'space-between',
      gap: 8,
    },
    cardInfo: { gap: 2 },
    cardTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
    cardStore: { fontSize: 11, color: colors.textMuted },
    cardPrice: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.primary,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    viewPill: {
      minHeight: 32,
      backgroundColor: colors.primaryLight,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
    },
    viewPillText: {
      fontSize: 11,
      fontWeight: '800',
      color: colors.primaryDark || colors.primary,
    },
    emptyBox: {
      alignItems: 'center',
      paddingVertical: 48,
      paddingHorizontal: 24,
      gap: 10,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.text, textAlign: 'center' },
    emptySub: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
    },
    exploreBtn: {
      marginTop: 6,
      minHeight: 40,
      backgroundColor: colors.primary,
      borderRadius: 50,
      paddingHorizontal: 24,
      paddingVertical: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    exploreText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  });

export default RecentlyViewedScreen;
