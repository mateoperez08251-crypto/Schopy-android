import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import { spacing, layout, radius } from '../theme/spacing';
import OptimizedImage from '../components/OptimizedImage';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/Toast';
import { filterAndRankCatalog } from '../domain/catalog';

const FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'hot', label: 'Hasta -45%' },
  { id: 'low', label: 'Últimas unidades' },
];

const formatTime = (num) => num.toString().padStart(2, '0');

const FlashTimerBar = React.memo(({ endsAtMs, styles }) => {
  const isFocused = useIsFocused();
  const computeLeft = useCallback(() => {
    let target = Number(endsAtMs);
    if (!endsAtMs || !Number.isFinite(target)) {
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      target = midnight.getTime();
    }
    const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
    return {
      hours: Math.floor(diff / 3600),
      minutes: Math.floor((diff % 3600) / 60),
      seconds: diff % 60,
    };
  }, [endsAtMs]);

  const [timeLeft, setTimeLeft] = useState(computeLeft);

  useEffect(() => {
    if (!isFocused) return undefined;
    setTimeLeft(computeLeft());
    const timer = setInterval(() => setTimeLeft(computeLeft()), 1000);
    return () => clearInterval(timer);
  }, [isFocused, computeLeft]);

  return (
    <View style={styles.timerBar}>
      <View style={styles.timerLeft}>
        <Ionicons name="timer-outline" size={16} color="#FFFFFF" />
        <Text style={styles.timerLabel}>Termina en</Text>
      </View>
      <View style={styles.timerBlocks}>
        <View style={styles.timerBlock}>
          <Text style={styles.timerText}>{`${formatTime(timeLeft.hours)}h`}</Text>
        </View>
        <Text style={styles.timerColon}>:</Text>
        <View style={styles.timerBlock}>
          <Text style={styles.timerText}>{`${formatTime(timeLeft.minutes)}m`}</Text>
        </View>
        <Text style={styles.timerColon}>:</Text>
        <View style={styles.timerBlock}>
          <Text style={styles.timerText}>{`${formatTime(timeLeft.seconds)}s`}</Text>
        </View>
      </View>
    </View>
  );
});

const FlashSalesScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const products = useStore((state) => state.products || []);
  const toggleWishlist = useStore((state) => state.toggleWishlist);
  const showToast = useToast();
  const [activeFilter, setActiveFilter] = useState('all');

  // Solo mostrar ofertas con descuento real en el catálogo (cero porcentajes ficticios)
  const discountedProducts = useMemo(
    () =>
      filterAndRankCatalog(products, {
        onlyDeals: true,
        sort: 'discount',
      }).items,
    [products]
  );

  const visibleProducts = useMemo(() => {
    if (activeFilter === 'hot') {
      return discountedProducts.filter((p) => p.discount >= 25);
    }
    if (activeFilter === 'low') {
      return discountedProducts.filter((p) => typeof p.stock === 'number' && p.stock > 0 && p.stock <= 10);
    }
    return discountedProducts;
  }, [discountedProducts, activeFilter]);

  const endsAtMs = route?.params?.endsAtMs || null;

  const renderItem = ({ item }) => {
    const lowStock = typeof item.stock === 'number' && item.stock > 0 && item.stock <= 10;
    const freeShip = Boolean(item.freeShipping);
    const stockPct = lowStock ? Math.min(92, Math.max(35, Math.round(((12 - item.stock) / 12) * 100))) : 0;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.9}
        delayPressIn={0}
        onPress={() => navigation.navigate('Detail', { id: item.id })}
      >
        <View style={styles.imageContainer}>
          <OptimizedImage
            uri={item.imageUrl || item.image}
            alt={item.name || 'Producto en oferta'}
            width={360}
            style={styles.image}
          />
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>-{item.discount}%</Text>
          </View>
          <TouchableOpacity
            style={styles.heartBtn}
            delayPressIn={0}
            onPress={() => {
              toggleWishlist?.(item.id);
              showToast(!item.inWishlist ? 'Guardado en favoritos' : 'Quitado de favoritos', !item.inWishlist ? 'heart' : 'info');
            }}
            accessibilityRole="button"
            accessibilityLabel={`Guardar ${item.name} en favoritos`}
          >
            <Ionicons
              name={item.inWishlist ? 'heart' : 'heart-outline'}
              size={16}
              color={item.inWishlist ? colors.dangerStrong : colors.textSecondary}
            />
          </TouchableOpacity>
          <View style={[styles.shipBadge, !freeShip && styles.courierBadge]}>
            <Text style={[styles.shipBadgeText, !freeShip && styles.courierBadgeText]}>
              {freeShip ? 'Envío gratis' : 'Envío automático'}
            </Text>
          </View>
        </View>

        <View style={styles.cardInfo}>
          <View>
            {item.vendorName ? (
              <View style={styles.vendorRow}>
                <Ionicons name="checkmark-circle" size={13} color={colors.success} />
                <Text style={styles.vendorText} numberOfLines={1}>{item.vendorName}</Text>
              </View>
            ) : null}
            <Text style={styles.itemName} numberOfLines={1}>
              {item.name}
            </Text>
          </View>

          <View style={styles.bottomMeta}>
            <View style={styles.priceContainer}>
              <Text style={styles.price}>{`RD$ ${Number(item.price || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}</Text>
              <Text style={styles.originalPrice}>{`RD$ ${Number(item.originalPrice || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}</Text>
            </View>
            <Text style={styles.savingsText}>{`Ahorras RD$ ${item.savings.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}</Text>

            <View style={styles.ratingRow}>
              {item.rating != null && !isNaN(Number(item.rating)) && Number(item.rating) > 0 && (
                <Ionicons name="star" size={12} color={colors.warning} />
              )}
              <Text style={styles.ratingText}>
                {item.rating != null && !isNaN(Number(item.rating)) && Number(item.rating) > 0
                  ? `${Number(item.rating).toFixed(1)} · ${item.sold || 0} vendidos`
                  : Number(item.sold || 0) > 0
                    ? `${item.sold} vendidos`
                    : 'Oferta verificada'}
              </Text>
            </View>

            {lowStock && (
              <View style={styles.stockProgressRow}>
                <View style={styles.stockTrack}>
                  <View style={[styles.stockFill, { width: `${stockPct}%` }]} />
                </View>
                <Text style={styles.stockLeftText}>{`Quedan ${item.stock}`}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <View style={styles.decoCircleTop} />
          <View style={styles.decoCircleBottom} />

          <View style={styles.handleWrap}>
            <View style={styles.handleBar} />
          </View>

          <View style={styles.headerTopRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.kickerRow}>
                <Ionicons name="flash" size={15} color="#FFFFFF" />
                <Text style={styles.kickerText}>Solo por hoy · Stock limitado</Text>
              </View>
              <Text style={styles.headerTitle} accessibilityRole="header">
                Ofertas Relámpago
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              delayPressIn={0}
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Cerrar ofertas relámpago"
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <FlashTimerBar endsAtMs={endsAtMs} styles={styles} />
        </View>
      </SafeAreaView>

      {/* Filter Pills */}
      <View style={styles.filterBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterBarContent}
        >
          {FILTERS.map((f) => {
            const active = activeFilter === f.id;
            const label = f.id === 'all' ? `${f.label} (${discountedProducts.length})` : f.label;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setActiveFilter(f.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={visibleProducts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={styles.columnWrap}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 96, flexGrow: 1 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="pricetag-outline"
              title="No hay ofertas activas en este filtro"
              subtitle="Cuando las tiendas publiquen descuentos reales, aparecerán aquí."
              ctaLabel="Explorar catálogo"
              onCta={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
            />
          </View>
        }
      />

      {/* Warm Footer Bar */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.footerLeft}>
          <Ionicons name="car-outline" size={20} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.footerTitle} numberOfLines={1}>Envío gratis hoy en RD</Text>
            <Text style={styles.footerSub} numberOfLines={1}>Asignación automática a empresa registrada</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.footerBtn}
          onPress={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
          activeOpacity={0.85}
        >
          <Text style={styles.footerBtnText}>Ver catálogo</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerSafe: { backgroundColor: colors.primary },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  decoCircleTop: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  decoCircleBottom: {
    position: 'absolute',
    bottom: -40,
    left: -20,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 10,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  kickerText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  headerTitle: {
    fontWeight: '700',
    fontSize: 22,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerBar: {
    marginTop: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerLabel: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
  },
  subtitleBanner: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  timerBlocks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timerBlock: {
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  timerText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  timerColon: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  filterBarWrap: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  filterBarContent: {
    paddingHorizontal: layout.screenPadding,
    paddingVertical: 10,
    gap: 8,
  },
  filterPill: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    color: colors.text,
    fontSize: 12.5,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 0,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  columnWrap: {
    gap: 0,
    marginBottom: 0,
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
  imageContainer: {
    aspectRatio: 17 / 20,
    backgroundColor: colors.surfaceDim,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  discountText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceGlass,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shipBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: colors.success,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  courierBadge: {
    backgroundColor: '#1E1E1E',
  },
  shipBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  courierBadgeText: {
    color: '#F5F5F5',
  },
  cardInfo: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
    gap: 6,
  },
  vendorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  vendorText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  itemName: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.text,
  },
  bottomMeta: {
    gap: 3,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  originalPrice: {
    fontSize: 11.5,
    color: colors.textStrike,
    textDecorationLine: 'line-through',
  },
  savingsText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  ratingText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  stockProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  stockTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surfaceDim,
    overflow: 'hidden',
  },
  stockFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: colors.danger,
  },
  stockLeftText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.dangerStrong,
  },
  addBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 8,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  emptyWrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 20,
    marginTop: 12,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.primarySoft,
    borderTopWidth: 1,
    borderTopColor: colors.primaryEdge,
    paddingHorizontal: layout.screenPadding,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerTitle: {
    color: colors.primaryDark,
    fontSize: 12.5,
    fontWeight: '700',
  },
  footerSub: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  footerBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default FlashSalesScreen;
