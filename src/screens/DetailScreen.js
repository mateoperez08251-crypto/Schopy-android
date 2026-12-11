import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Animated,
  useWindowDimensions,
  Share,
  Modal,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';
import VariantModal from '../components/VariantModal';
import ShippingInfoModal from '../components/ShippingInfoModal';
import PolicyModal from '../components/PolicyModal';
import ProductCard from '../components/ProductCard';
import ProductSpecs from '../components/product-detail/ProductSpecs';
import ProductReviews from '../components/product-detail/ProductReviews';
import ProductBottomBar from '../components/product-detail/ProductBottomBar';
import ProductGallery from '../components/product-detail/ProductGallery';
import { useTheme } from '../theme/ThemeProvider';
import { isValidResourceId } from '../utils/validators';
import { sanitizeRouteId } from '../utils/safeLinking';
import { getCachedVendor, fetchVendorCached } from '../utils/vendorCache';
import { db } from '../config/firebaseConfig';
import { loadClientShippingConfig, resolveShippingQuote } from '../domain/orderPricing';
import {
  MAX_CART_QTY,
  getProductVariantSchema,
  resolveVariantSelection,
} from '../domain/productVariants';

const FREE_SHIPPING_THRESHOLD_FALLBACK = 0;

const SIZE_GUIDE_ROWS = [
  { val: 'XS', dom: 'XP (Extrapequeño)', us: 'XS (0-2)', eu: '30-32' },
  { val: 'S', dom: 'P (Pequeño)', us: 'S (4-6)', eu: '34-36' },
  { val: 'M', dom: 'M (Mediano)', us: 'M (8-10)', eu: '38-40' },
  { val: 'L', dom: 'G (Grande)', us: 'L (12-14)', eu: '42-44' },
  { val: 'XL', dom: 'XG (Extragrande)', us: 'XL (16-18)', eu: '46-48' },
  { val: 'XXL', dom: 'XXG', us: 'XXL (20+)', eu: '50-52' },
];

const DetailScreen = ({ route, navigation }) => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const id = sanitizeRouteId(route.params?.id);
  const product = useStore((s) => s.products.find((p) => p.id === id));
  const fetchProductById = useStore((s) => s.fetchProductById);
  const wishlistIds = useStore((s) => s.wishlistIds) || [];
  const address = useStore((s) => s.address);
  const userPoints = useStore((s) => s.userPoints) || 0;
  const addToCart = useStore((s) => s.addToCart);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const userProfile = useStore((s) => s.userProfile);
  const getRecommendations = useStore((s) => s.getRecommendations);
  const showToast = useToast();

  const [loadingProduct, setLoadingProduct] = useState(Boolean(id && !product));

  useEffect(() => {
    if (!id || product || typeof fetchProductById !== 'function') {
      setLoadingProduct(false);
      return undefined;
    }
    let cancelled = false;
    setLoadingProduct(true);
    fetchProductById(id)
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setLoadingProduct(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, product, fetchProductById]);

  const [qty, setQty] = useState(1);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedDimensions, setSelectedDimensions] = useState({});
  const selectedSize = selectedDimensions.tallas || null;
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [securityModal, setSecurityModal] = useState(false);
  const [guaranteeModal, setGuaranteeModal] = useState(false);
  const [variantModal, setVariantModal] = useState(false);
  const [variantAction, setVariantAction] = useState('cart');
  const [fullScreenIndex, setFullScreenIndex] = useState(null);
  const [showShippingModal, setShowShippingModal] = useState(false);
  const [showAllDetails, setShowAllDetails] = useState(false);
  const [complianceOpen, setComplianceOpen] = useState(false);
  const [vendorData, setVendorData] = useState(() => getCachedVendor(product?.vendorId));
  const [recReady, setRecReady] = useState(false);
  const [shippingCfg, setShippingCfg] = useState({
    shippingZones: [],
    shippingCompanies: [],
    globalSettings: null,
  });

  useEffect(() => {
    let cancelled = false;
    loadClientShippingConfig(db).then((cfg) => {
      if (!cancelled && cfg) setShippingCfg(cfg);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const priceScale = useRef(new Animated.Value(1)).current;
  const scrollRef = useRef(null);
  const cardsStackYRef = useRef(0);
  const reviewsYRef = useRef(0);
  const goingBackRef = useRef(false);

  useEffect(() => {
    setRecReady(false);
    const timer = setTimeout(() => {
      setRecReady(true);
    }, 500);
    return () => clearTimeout(timer);
  }, [id]);

  const handleGoBack = useCallback(() => {
    if (goingBackRef.current) return;
    goingBackRef.current = true;
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Tabs');
    }
  }, [navigation]);

  useEffect(() => {
    goingBackRef.current = false;
  }, [id, isFocused]);

  useEffect(() => {
    const vid = product?.vendorId;
    const cached = getCachedVendor(vid);
    if (cached) {
      setVendorData(cached);
      return undefined;
    }
    if (!isValidResourceId(String(vid || ''))) return undefined;
    let cancelled = false;
    const t = setTimeout(() => {
      fetchVendorCached(vid).then((data) => {
        if (!cancelled && data) setVendorData(data);
      });
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [product?.vendorId]);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Mira este artículo en Schopy: ${product.name} por RD$ ${Number(product.price || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}.`,
      });
    } catch {
      // ignore cancel
    }
  };

  const variantSchema = useMemo(() => getProductVariantSchema(product), [product]);
  const variantResolved = useMemo(
    () =>
      resolveVariantSelection(product, {
        color: selectedColor,
        dimensions: selectedDimensions,
      }),
    [product, selectedColor, selectedDimensions]
  );

  const selectedColorData = variantResolved.selectedPrimary;
  const currentPrice = variantResolved.unitPrice;
  const originalPrice = variantResolved.originalPrice;
  const effectiveStock = variantResolved.effectiveStock;
  const isOutOfStock = variantResolved.isOutOfStock;
  const activeGallery = variantResolved.gallery;

  useEffect(() => {
    setSelectedColor(null);
    setSelectedDimensions({});
    setQty(1);
    setShowAllDetails(false);
    setComplianceOpen(false);
  }, [id]);

  useEffect(() => {
    const availablePrimary = variantSchema.primaryOptions.filter((opt) => !opt.outOfStock);
    if (variantSchema.primaryOptions.length === 1 && availablePrimary.length === 1 && !selectedColor) {
      setSelectedColor(availablePrimary[0].id);
    }
  }, [variantSchema.primaryOptions, selectedColor]);

  useEffect(() => {
    const updates = {};
    variantSchema.selectableDimensions.forEach((dim) => {
      if (dim.values.length === 1 && !selectedDimensions[dim.key]) {
        updates[dim.key] = dim.values[0];
      }
    });
    if (Object.keys(updates).length > 0) {
      setSelectedDimensions((prev) => ({ ...prev, ...updates }));
    }
  }, [variantSchema.selectableDimensions, selectedDimensions]);

  useEffect(() => {
    const cap =
      typeof effectiveStock === 'number' && effectiveStock > 0
        ? Math.min(MAX_CART_QTY, effectiveStock)
        : MAX_CART_QTY;
    if (qty > cap) {
      setQty(cap);
    }
  }, [effectiveStock, qty]);

  const prevPriceRef = useRef(currentPrice);
  useEffect(() => {
    if (prevPriceRef.current === currentPrice) return;
    prevPriceRef.current = currentPrice;
    Animated.sequence([
      Animated.timing(priceScale, { toValue: 1.08, duration: 90, useNativeDriver: true }),
      Animated.spring(priceScale, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();
  }, [currentPrice, priceScale]);

  const salesCount = Number(product?.sold || 0);
  const subtotal = currentPrice * qty;
  const tierMultiplier =
    userPoints >= 5000 ? 2 : userPoints >= 2000 ? 1.5 : userPoints >= 500 ? 1.2 : 1;
  const earnedPts = Math.max(1, Math.round((subtotal / 20) * tierMultiplier));
  const isFavorite = product ? wishlistIds.includes(product.id) || !!product.inWishlist : false;
  const baseLikes = Math.max(
    0,
    Number(product?.likes ?? product?.likes_count ?? product?.favorites_count ?? 0)
  );
  const realLikesCount = baseLikes + (isFavorite ? 1 : 0);

  const detailShippingQuote = useMemo(
    () =>
      resolveShippingQuote({
        subtotal,
        weightKg: Number(product?.weightKg ?? product?.weight ?? 0) * qty,
        destinationProvincia: address?.provincia || '',
        destinationCity: address?.city || '',
        destinationProvinciaId: address?.provinciaId || null,
        shippingZones: shippingCfg.shippingZones,
        shippingCompanies: shippingCfg.shippingCompanies,
        globalSettings: shippingCfg.globalSettings,
      }),
    [subtotal, product?.weightKg, product?.weight, qty, address, shippingCfg]
  );

  const liveSignals = useMemo(() => {
    if (!product) return [];
    if (isOutOfStock) {
      return [{ key: 'out', dot: colors.danger, text: 'Agotado' }];
    }
    const list = [];
    if (salesCount > 0) {
      list.push({
        key: 'sold',
        dot: colors.primaryAccent || colors.primary,
        text: `${salesCount} ${salesCount === 1 ? 'vendido' : 'vendidos'}`,
      });
    }
    if (realLikesCount > 0) {
      list.push({
        key: 'likes',
        dot: colors.danger,
        text: `${realLikesCount} me gusta`,
      });
    }
    if (typeof effectiveStock === 'number' && effectiveStock > 0 && effectiveStock <= 10) {
      list.push({
        key: 'stock',
        dot: colors.gold || colors.warning,
        text: `Solo quedan ${effectiveStock}`,
      });
    }
    if (earnedPts > 0) {
      list.push({
        key: 'pts',
        dot: colors.success,
        text: `+${earnedPts.toLocaleString('en-US')} pts Club`,
      });
    }
    if (!detailShippingQuote.pendingAddress && detailShippingQuote.isFree) {
      list.push({
        key: 'ship',
        dot: colors.success,
        text: 'Envío gratis',
      });
    }
    return list;
  }, [product, isOutOfStock, salesCount, realLikesCount, effectiveStock, earnedPts, detailShippingQuote, colors]);

  const related = useMemo(() => {
    if (!recReady || !product) return [];
    const relatedPool = getRecommendations(10).filter(
      (p) => p.id !== product.id && !(typeof p.stock === 'number' && p.stock <= 0)
    );
    const evenRelatedCount =
      relatedPool.length >= 2 ? relatedPool.length - (relatedPool.length % 2) : 0;
    return relatedPool.slice(0, Math.min(6, evenRelatedCount));
  }, [recReady, getRecommendations, product]);

  const handleSelectRelated = useCallback(
    (p) => {
      if (p?.id) navigation.push('Detail', { id: p.id });
    },
    [navigation]
  );

  if (!product) {
    return (
      <View style={[styles.safe, { paddingTop: Math.max(insets.top, StatusBar.currentHeight || 28) }]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerIcon}
            delayPressIn={0}
            hitSlop={8}
            onPress={handleGoBack}
            accessibilityRole="button"
            accessibilityLabel="Volver al catálogo"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerCenterTitle}>Detalle del producto</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.notFoundBox}>
          {loadingProduct ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <Text style={styles.notFoundText}>Producto no encontrado.</Text>
          )}
        </View>
      </View>
    );
  }

  const reviewsCount = Number(product.reviews || 0);
  const ratingVal =
    product.rating != null && !isNaN(product.rating)
      ? Number(product.rating).toFixed(1)
      : vendorData?.rating != null
      ? Number(vendorData.rating).toFixed(1)
      : null;

  const discountPercent = variantResolved.discountPercent;
  const categoryAndTitle = `${product.category || ''} ${product.name || ''}`;
  const recommendedSize = /(calzado|zapato|tenis|sandalia|bota)/i.test(categoryAndTitle)
    ? userProfile?.sizes?.shoes?.value || null
    : /(pantal|jean|bermuda|short)/i.test(categoryAndTitle)
    ? userProfile?.sizes?.pants?.value || null
    : userProfile?.sizes?.shirts?.value || userProfile?.sizes?.top || null;
  const storeName = vendorData?.store_name || product.vendorName || 'Tienda verificada';
  const storeLogoUri =
    typeof vendorData?.logo_url === 'string' && vendorData.logo_url.startsWith('https://')
      ? vendorData.logo_url
      : null;
  const storeSubtitle =
    [
      vendorData?.city || null,
      salesCount > 0 ? `${salesCount} vend.` : null,
      'Envío automático RD',
    ]
      .filter(Boolean)
      .join(' · ');

  const missingRequiredVariant = !variantResolved.isComplete;

  const destinationLabel =
    [address?.sector || address?.neighborhood, address?.city || address?.provincia]
      .filter(Boolean)
      .join(', ') || 'República Dominicana';
  const activeFreeThreshold =
    detailShippingQuote.freeThreshold ||
    Number(shippingCfg?.globalSettings?.freeShippingThreshold || FREE_SHIPPING_THRESHOLD_FALLBACK);
  const detailFreeShipping = !detailShippingQuote.pendingAddress && detailShippingQuote.isFree;
  const freeShipProgressPct =
    activeFreeThreshold > 0
      ? Math.min(100, Math.round((subtotal / activeFreeThreshold) * 100))
      : detailFreeShipping
        ? 100
        : 0;

  const handleScrollToReviews = () => {
    scrollRef.current?.scrollTo({
      y: Math.max(0, cardsStackYRef.current + reviewsYRef.current - 12),
      animated: true,
    });
  };

  const executeAddOrBuy = ({ color, dimensions, quantity }, action) => {
    const resolvedInput = resolveVariantSelection(product, { color, dimensions });
    const chosenQty = Math.max(1, Number(quantity || qty) || 1);
    if (action === 'cart') {
      const res = addToCart({
        productId: product.id,
        color: resolvedInput.color,
        dimensions: resolvedInput.cleanDimensions,
        size: resolvedInput.formattedSize,
        quantity: chosenQty,
      });
      if (!res?.ok) {
        showToast(
          res?.outOfStock
            ? 'Este artículo está agotado'
            : `Ya tienes el máximo disponible (${res?.maxAllowed ?? 0}) en tu carrito`,
          'info'
        );
        return;
      }
      showToast(
        res.capped
          ? `Añadimos ${res.addedQty} (máximo disponible en stock)`
          : 'Añadido al carrito',
        'cart'
      );
    } else {
      navigation.navigate('Checkout', {
        directCheckoutItem: {
          productId: product.id,
          color: resolvedInput.color,
          dimensions: resolvedInput.cleanDimensions,
          size: resolvedInput.formattedSize,
          quantity: chosenQty,
          lineKey: resolvedInput.lineKey,
        },
      });
    }
  };

  const handlePurchaseAction = (action) => {
    if (isOutOfStock) {
      showToast('Este artículo está agotado', 'info');
      return;
    }
    if (missingRequiredVariant) {
      setVariantAction(action);
      setVariantModal(true);
      return;
    }
    executeAddOrBuy(
      { color: selectedColor, dimensions: selectedDimensions, quantity: qty },
      action
    );
  };

  const handleOpenVendorChat = () => {
    navigation.navigate('VendorChat', {
      vendorId: product.vendorId || 'default',
      vendorName: storeName,
      vendorAvatar: vendorData?.logo_url || null,
      vendorCity: vendorData?.city || 'República Dominicana',
      productId: product.id,
      productName: product.name,
    });
  };

  return (
    <View style={styles.safe}>
      {/* Top Contextual Header */}
      <View style={[styles.headerSafe, { paddingTop: Math.max(insets.top, StatusBar.currentHeight || 28) }]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerIcon}
            delayPressIn={0}
            hitSlop={8}
            onPress={handleGoBack}
            accessibilityRole="button"
            accessibilityLabel="Volver al catálogo"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.headerCenterTitle} numberOfLines={1}>
            Detalle del producto
          </Text>

          <TouchableOpacity
            style={styles.headerIcon}
            delayPressIn={0}
            onPress={handleShare}
            accessibilityRole="button"
            accessibilityLabel="Compartir producto"
          >
            <Ionicons name="share-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: 112 + Math.max(insets.bottom, 12) }}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={() => {
          if (!recReady) setRecReady(true);
        }}
      >
        {/* Interactive Micro-Glass Image Gallery (Concept 2) */}
        <View style={styles.gallery}>
          <ProductGallery
            images={activeGallery}
            width={width}
            setFullScreenIndex={setFullScreenIndex}
            activeTrigger={selectedColor}
            storeName={storeName}
            statusTag={ratingVal ? `★ ${ratingVal}` : 'Nuevo'}
            onStorePress={() =>
              navigation.navigate('StoreProfile', {
                sellerId: product.vendorId || 'default',
                sellerName: storeName,
                verified: vendorData?.verified,
                isTopStore: vendorData?.is_top_store,
              })
            }
            onStatusPress={handleScrollToReviews}
            isFavorite={isFavorite}
            likesCount={realLikesCount}
            onToggleFavorite={() => {
              toggleWishlist?.(product.id);
              showToast(
                isFavorite ? 'Quitado de favoritos' : 'Añadido a favoritos',
                isFavorite ? 'info' : 'heart'
              );
            }}
            liveSignals={liveSignals}
            pauseTicker={
              !isFocused ||
              variantModal ||
              fullScreenIndex !== null ||
              showShippingModal ||
              securityModal ||
              guaranteeModal ||
              showSizeGuide
            }
          />
        </View>

        {/* Compact Purchase Zone */}
        <View style={styles.mainInfo}>
          {/* Product Title */}
          <Text style={styles.productTitle} numberOfLines={2}>
            {product.name}
          </Text>

          {/* Editorial Price Cluster + Stock + Club/Reviews Anchor */}
          <View style={styles.priceClusterWrap}>
            <Animated.View style={[styles.pricingRow, { transform: [{ scale: priceScale }] }]}>
              <View style={styles.priceGroup}>
                <Text style={styles.priceCurrent}>
                  {`RD$ ${Number(currentPrice || 0).toLocaleString('en-US', {
                    maximumFractionDigits: 2,
                  })}`}
                </Text>
                {originalPrice && originalPrice > currentPrice ? (
                  <Text style={styles.priceOld}>
                    {`RD$ ${Number(originalPrice).toLocaleString('en-US', {
                      maximumFractionDigits: 2,
                    })}`}
                  </Text>
                ) : null}
                {discountPercent > 0 ? (
                  <View style={styles.priceDiscountPill}>
                    <Text style={styles.priceDiscountPillText}>{`-${discountPercent}%`}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.stockStatusInline}>
                <View
                  style={[
                    styles.stockDot,
                    {
                      backgroundColor:
                        isOutOfStock || (effectiveStock != null && effectiveStock <= 10)
                          ? colors.danger
                          : colors.success,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.stockStatusText,
                    {
                      color:
                        isOutOfStock || (effectiveStock != null && effectiveStock <= 10)
                          ? colors.dangerStrong
                          : colors.success,
                    },
                  ]}
                >
                  {isOutOfStock
                    ? 'Agotado'
                    : effectiveStock != null && effectiveStock <= 10
                    ? `Solo quedan ${effectiveStock}`
                    : 'En stock'}
                </Text>
              </View>
            </Animated.View>

            <View style={styles.clubStockRow}>
              <View style={styles.clubLeftGroup}>
                <TouchableOpacity
                  style={styles.clubInlineLink}
                  activeOpacity={0.75}
                  hitSlop={6}
                  onPress={() => navigation.navigate('PointsRedeem')}
                  accessibilityRole="button"
                  accessibilityLabel={`Ganas ${earnedPts} puntos Schopy Club`}
                >
                  <Ionicons
                    name="gift-outline"
                    size={13}
                    color={colors.primaryAccent || colors.primary}
                  />
                  <Text style={styles.clubInlineText}>
                    {`+${earnedPts.toLocaleString('en-US')} pts Schopy Club`}
                  </Text>
                </TouchableOpacity>
                {!!vendorData?.is_top_store && (
                  <View style={styles.storeBadge}>
                    <Text style={styles.storeBadgeText}>¡TIENDA DURA!</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                onPress={handleScrollToReviews}
                style={styles.reviewsAnchorBtn}
                activeOpacity={0.75}
                hitSlop={{ top: 6, bottom: 6, left: 8, right: 4 }}
                accessibilityRole="button"
                accessibilityLabel={`Ver reseñas (${reviewsCount})`}
              >
                <Text style={styles.reviewsAnchorText}>
                  {`Ver reseñas (${reviewsCount}) ›`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Inline Variant & Dimension Selectors */}
          {(variantSchema.primaryOptions.length > 0 || variantSchema.selectableDimensions.length > 0) && (
            <View style={styles.selectorsBlock}>
              {variantSchema.primaryOptions.length > 0 && (
                <View style={styles.selectorGroup}>
                  <View style={styles.selectorHeaderRow}>
                    <Text style={styles.selectorLabel}>
                      {variantSchema.primaryLabel}
                      {selectedColorData?.name ? (
                        <Text style={styles.selectorSelectedValue}>{`: ${selectedColorData.name}`}</Text>
                      ) : null}
                    </Text>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.colorScroll}
                  >
                    {variantSchema.primaryOptions.map((c) => {
                      const selected = selectedColorData?.id === c.id;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          disabled={c.outOfStock}
                          delayPressIn={0}
                          onPress={() => setSelectedColor(c.id)}
                          activeOpacity={0.82}
                          style={[
                            styles.colorChip,
                            selected && styles.colorChipActive,
                            c.outOfStock && { opacity: 0.45 },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`${variantSchema.primaryLabel} ${c.name}${c.outOfStock ? ', agotado' : ''}`}
                          accessibilityState={{ selected, disabled: c.outOfStock }}
                        >
                          {c.thumbUri ? (
                            <Image
                              source={{ uri: c.thumbUri }}
                              style={styles.colorChipMiniImg}
                              accessible={true}
                              accessibilityRole="image"
                              accessibilityLabel={`${variantSchema.primaryLabel} ${c.name}`}
                              alt={`${variantSchema.primaryLabel} ${c.name}`}
                            />
                          ) : (
                            <View
                              style={[
                                styles.colorChipDot,
                                { backgroundColor: c.hex || colors.surface },
                              ]}
                            />
                          )}
                          <Text
                            style={[
                              styles.colorChipLabel,
                              selected && styles.colorChipLabelActive,
                              c.outOfStock && styles.strikeText,
                            ]}
                            numberOfLines={1}
                          >
                            {c.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {variantSchema.selectableDimensions.map((dim) => {
                const selVal = selectedDimensions[dim.key];
                return (
                  <View key={dim.key} style={styles.selectorGroup}>
                    <View style={styles.sizeHeaderRow}>
                      <Text style={styles.selectorLabel} numberOfLines={1}>
                        {dim.label}
                        {selVal ? (
                          <Text style={styles.selectorSelectedValue}>{`: ${selVal}`}</Text>
                        ) : null}
                        {dim.key === 'tallas' && !!recommendedSize ? (
                          <Text style={styles.sizeInlineRec}>{` · Te sugerimos ${recommendedSize}`}</Text>
                        ) : null}
                      </Text>
                      {dim.key === 'tallas' && (
                        <TouchableOpacity
                          onPress={() => setShowSizeGuide(true)}
                          style={styles.sizeGuideLink}
                          delayPressIn={0}
                          hitSlop={6}
                        >
                          <Ionicons name="resize-outline" size={14} color={colors.primaryAccent || colors.primary} />
                          <Text style={styles.sizeGuideLinkText}>Guía de tallas</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <View style={styles.sizePillRow}>
                      {dim.values.map((val) => {
                        const active = selVal === val;
                        return (
                          <TouchableOpacity
                            key={val}
                            style={[styles.sizeBtn, active && styles.sizeBtnActive]}
                            delayPressIn={0}
                            onPress={() =>
                              setSelectedDimensions((d) => ({
                                ...d,
                                [dim.key]: d[dim.key] === val ? null : val,
                              }))
                            }
                            activeOpacity={0.8}
                          >
                            <Text style={[styles.sizeBtnText, active && styles.sizeBtnTextActive]}>
                              {val}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Dedicated Quantity Row */}
          <View style={styles.qtyRow}>
            <View style={styles.qtyLabelCol}>
              <Text style={styles.qtyLabel}>
                Cantidad
                {typeof effectiveStock === 'number' && effectiveStock > 0 && effectiveStock <= 10 ? (
                  <Text style={styles.qtyMaxHint}>{` · Máx. ${effectiveStock}`}</Text>
                ) : null}
              </Text>
            </View>

            <View style={styles.stepper}>
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => setQty(Math.max(1, qty - 1))}
                disabled={isOutOfStock || qty <= 1}
                style={[styles.stepperBtn, (isOutOfStock || qty <= 1) && { opacity: 0.35 }]}
                accessibilityRole="button"
                accessibilityLabel="Disminuir cantidad"
                accessibilityState={{ disabled: isOutOfStock || qty <= 1 }}
              >
                <Ionicons name="remove" size={18} color={colors.text} />
              </TouchableOpacity>
              <Text style={styles.stepperVal}>{qty}</Text>
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => {
                  const maxAllowed =
                    typeof effectiveStock === 'number' && effectiveStock > 0
                      ? Math.min(MAX_CART_QTY, effectiveStock)
                      : MAX_CART_QTY;
                  setQty(Math.min(maxAllowed, qty + 1));
                }}
                disabled={
                  isOutOfStock ||
                  qty >= MAX_CART_QTY ||
                  (typeof effectiveStock === 'number' && qty >= effectiveStock)
                }
                style={[
                  styles.stepperBtn,
                  (isOutOfStock ||
                    qty >= MAX_CART_QTY ||
                    (typeof effectiveStock === 'number' && qty >= effectiveStock)) && {
                    opacity: 0.35,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Aumentar cantidad"
                accessibilityState={{
                  disabled:
                    isOutOfStock ||
                    qty >= MAX_CART_QTY ||
                    (typeof effectiveStock === 'number' && qty >= effectiveStock),
                }}
              >
                <Ionicons name="add" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Compromiso para nuevos compradores (PRIMERO antes de Ficha y Ley 358-05) */}
        <View style={styles.commitmentBand}>
          <View style={styles.commitmentHeader}>
            <View style={styles.commitmentTitleRow}>
              <Ionicons name="shield-checkmark" size={15} color={colors.success} />
              <Text style={styles.commitmentTitle}>
                Compromiso para nuevos compradores
              </Text>
            </View>
            <View style={styles.commitmentBadge}>
              <Text style={styles.commitmentBadgeText}>Garantía RD</Text>
            </View>
          </View>

          {/* 1. Envío y entrega rápida */}
          <TouchableOpacity
            style={styles.commitmentRow}
            activeOpacity={0.78}
            delayPressIn={0}
            onPress={() => setShowShippingModal(true)}
            accessibilityRole="button"
            accessibilityLabel={`Entrega rápida 24 a 48 horas a ${destinationLabel}`}
          >
            <Ionicons
              name="car-outline"
              size={16}
              color={
                detailFreeShipping
                  ? colors.success
                  : colors.primaryAccent || colors.primary
              }
              style={styles.commitmentIcon}
            />
            <View style={styles.commitmentBody}>
              <View style={styles.commitmentHeadLine}>
                <Text style={styles.commitmentRowTitle} numberOfLines={1}>
                  {detailShippingQuote.estimatedDays
                    ? `Entrega ${detailShippingQuote.estimatedDays} día(s) a ${destinationLabel}`
                    : `Envío automático a ${destinationLabel}`}
                </Text>
                <Ionicons name="chevron-forward" size={13} color={colors.textMuted} />
              </View>
              <Text style={styles.commitmentRowDesc}>
                {detailShippingQuote.pendingAddress
                  ? 'Tarifa dinámica calculada según tu provincia y empresa registrada asignada.'
                  : detailFreeShipping
                    ? `Envío gratis desbloqueado para ${destinationLabel} · ${detailShippingQuote.companyName}.`
                    : `Envío RD$ ${detailShippingQuote.cost.toLocaleString('en-US', { maximumFractionDigits: 2 })} · ${detailShippingQuote.companyName}${activeFreeThreshold > 0 ? ` · Gratis desde RD$ ${activeFreeThreshold.toLocaleString('en-US')}` : ''}.`}
              </Text>
              <View style={styles.deliveryTrack}>
                <View
                  style={[
                    styles.deliveryFill,
                    {
                      width: `${freeShipProgressPct}%`,
                      backgroundColor: detailFreeShipping ? colors.success : colors.primary,
                    },
                  ]}
                />
              </View>
            </View>
          </TouchableOpacity>

          {/* 2. Devolución gratis y pago retenido */}
          <TouchableOpacity
            style={[styles.commitmentRow, styles.commitmentRowDivider]}
            activeOpacity={0.78}
            delayPressIn={0}
            onPress={() => setGuaranteeModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Devolución gratis 30 días y pago protegido"
          >
            <Ionicons
              name="refresh-circle-outline"
              size={16}
              color={colors.success}
              style={styles.commitmentIcon}
            />
            <View style={styles.commitmentBody}>
              <View style={styles.commitmentHeadLine}>
                <Text style={styles.commitmentRowTitle} numberOfLines={1}>
                  Devolución gratis 30 días y pago protegido
                </Text>
                <Ionicons name="chevron-forward" size={13} color={colors.textMuted} />
              </View>
              <Text style={styles.commitmentRowDesc}>
                Tu dinero se retiene seguro hasta recibir el pedido conforme; cambios o reembolso sin costo.
              </Text>
            </View>
          </TouchableOpacity>

          {/* 3. Seguridad y privacidad */}
          <TouchableOpacity
            style={[styles.commitmentRow, styles.commitmentRowDivider]}
            activeOpacity={0.78}
            delayPressIn={0}
            onPress={() => setSecurityModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Seguridad TLS y privacidad Ley 172-13"
          >
            <Ionicons
              name="lock-closed-outline"
              size={16}
              color={colors.success}
              style={styles.commitmentIcon}
            />
            <View style={styles.commitmentBody}>
              <View style={styles.commitmentHeadLine}>
                <Text style={styles.commitmentRowTitle} numberOfLines={1}>
                  Seguridad TLS y privacidad (Ley 172-13)
                </Text>
                <Ionicons name="chevron-forward" size={13} color={colors.textMuted} />
              </View>
              <Text style={styles.commitmentRowDesc}>
                Nunca almacenamos tu tarjeta completa ni compartimos tus datos personales con terceros.
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Continuous Editorial Flow Stack (Zero gaps) */}
        <View
          style={styles.cardsStack}
          onLayout={(e) => {
            cardsStackYRef.current = e.nativeEvent.layout.y;
          }}
        >
          {/* 1. Open Description + Flat Tags + Accordion Specs */}
          <ProductSpecs
            product={product}
            showAllDetails={showAllDetails}
            setShowAllDetails={setShowAllDetails}
          />

          {/* 2. Accordion Compliance Declaration (Ley 358-05 RD) */}
          <View style={styles.complianceAccordion}>
            <TouchableOpacity
              style={styles.complianceAccordionHeader}
              activeOpacity={0.75}
              delayPressIn={0}
              onPress={() => setComplianceOpen((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel="Ley 358-05 y garantía en República Dominicana"
              accessibilityState={{ expanded: complianceOpen }}
            >
              <Text style={styles.complianceAccordionTitle} numberOfLines={1}>
                Ley 358-05 y garantía RD
                {!complianceOpen ? (
                  <Text style={styles.complianceSummaryInline}> · Precios claros RD$</Text>
                ) : null}
              </Text>
              <Ionicons
                name={complianceOpen ? 'chevron-up' : 'chevron-down'}
                size={17}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {complianceOpen ? (
              <View style={styles.complianceAccordionBody}>
                <Text style={styles.complianceCopy}>
                  Este artículo cumple con los estándares de calidad y etiquetado exigidos en República Dominicana (Ley 358-05 de Protección al Consumidor), con precios transparentes en RD$.
                </Text>
                <View style={styles.complianceFoot}>
                  <Text style={styles.complianceOwner} numberOfLines={1}>
                    {`Responsable: ${storeName}`}
                  </Text>
                  <TouchableOpacity
                    style={styles.complianceLinkBtn}
                    onPress={() => navigation.navigate('Terms', { initialTab: 'terms' })}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel="Ver políticas de cumplimiento"
                  >
                    <Text style={styles.complianceLink}>Ver políticas</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </View>

          {/* 3. Unboxed Customer Reviews (0dp gap to Store) */}
          <View
            onLayout={(e) => {
              reviewsYRef.current = e.nativeEvent.layout.y;
            }}
          >
            <ProductReviews product={product} />
          </View>

          {/* 4. Welded Seller Flow Band */}
          <View style={styles.storeFlowBand}>
            {storeLogoUri ? (
              <Image
                source={{ uri: storeLogoUri }}
                alt={`Logo de ${storeName}`}
                accessibilityLabel={`Logo de ${storeName}`}
                style={styles.storeAvatarImg}
                accessible={true}
                accessibilityRole="image"
              />
            ) : (
              <View style={styles.storeAvatarFallback}>
                <Ionicons
                  name="storefront-outline"
                  size={18}
                  color={colors.primaryAccent || colors.primary}
                />
              </View>
            )}

            <View style={styles.storeStripInfo}>
              <View style={styles.storeCardNameRow}>
                <Text style={styles.storeCardName} numberOfLines={1}>
                  {storeName}
                </Text>
                <Ionicons name="checkmark-circle" size={14} color={colors.success} />
              </View>
              <Text style={styles.storeCardMetaText} numberOfLines={1}>
                {storeSubtitle}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.visitStoreBtn}
              activeOpacity={0.85}
              delayPressIn={0}
              onPress={() =>
                navigation.navigate('StoreProfile', {
                  sellerId: product.vendorId || 'default',
                  sellerName: storeName,
                  verified: vendorData?.verified,
                  isTopStore: vendorData?.is_top_store,
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Visitar tienda ${storeName}`}
            >
              <Text style={styles.visitStoreBtnText}>Visitar ›</Text>
            </TouchableOpacity>
          </View>

          {/* 5. Recommended Products (Even Edge-to-Edge 2-Column Grid) */}
          {recReady && related.length >= 2 ? (
            <View style={styles.recSection}>
              <View style={styles.recHeaderRow}>
                <Text style={styles.recSectionTitle}>También te puede gustar</Text>
                <TouchableOpacity
                  style={styles.recMoreBtn}
                  onPress={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Ver más productos similares"
                >
                  <Text style={styles.recMoreLink}>Ver más</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.recGrid}>
                {related.map((p, idx) => (
                  <View key={p.id} style={styles.recGridItem}>
                    <ProductCard
                      product={p}
                      edgeToEdge={true}
                      isRightColumn={idx % 2 === 1}
                      onSelect={handleSelectRelated}
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Sticky Bottom Action Bar */}
      <ProductBottomBar
        insets={insets}
        onChatPress={handleOpenVendorChat}
        onAddToCart={() => handlePurchaseAction('cart')}
        onBuyNow={() => handlePurchaseAction('buy')}
        currentPrice={currentPrice}
        qty={qty}
        stock={effectiveStock}
      />

      {securityModal ? (
        <PolicyModal visible={securityModal} onClose={() => setSecurityModal(false)} type="security" />
      ) : null}
      {guaranteeModal ? (
        <PolicyModal visible={guaranteeModal} onClose={() => setGuaranteeModal(false)} type="guarantee" />
      ) : null}

      {variantModal ? (
        <VariantModal
          visible={variantModal}
          onClose={() => setVariantModal(false)}
          product={product}
          actionType={variantAction}
          initialColor={selectedColor}
          initialDimensions={selectedDimensions}
          initialQty={qty}
          onOpenSizeGuide={() => setShowSizeGuide(true)}
          onConfirm={({ color: col, dimensions: dims, qty: qt }) => {
            if (col) setSelectedColor(col);
            if (dims) setSelectedDimensions(dims);
            if (qt) setQty(qt);
            executeAddOrBuy(
              { color: col, dimensions: dims, quantity: qt || qty },
              variantAction
            );
          }}
        />
      ) : null}

      {/* SIZE GUIDE MODAL */}
      {showSizeGuide ? (
        <Modal
          visible={showSizeGuide}
          animationType="slide"
          transparent
          onRequestClose={() => setShowSizeGuide(false)}
        >
          <View style={styles.sgOverlay}>
            <TouchableOpacity
              style={styles.sgBackdrop}
              activeOpacity={1}
              onPress={() => setShowSizeGuide(false)}
            />
            <View style={[styles.sgSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
              <View style={styles.sgHandleWrap}>
                <View style={styles.sgHandleBar} />
              </View>
              <TouchableOpacity onPress={() => setShowSizeGuide(false)} style={styles.sgClose}>
                <Ionicons name="close" size={20} color={colors.text} />
              </TouchableOpacity>
              <View style={styles.sgBody}>
                <Text style={styles.sgTitle}>Guía de Tallas (RD)</Text>
                <Text style={styles.sgSub}>Toca una talla para seleccionarla</Text>
                <View style={styles.sgTableHead}>
                  <Text style={[styles.sgHeadCol, { flex: 1.3 }]}>Rep. Dom.</Text>
                  <Text style={styles.sgHeadCol}>US</Text>
                  <Text style={styles.sgHeadCol}>Europa</Text>
                  <View style={{ width: 20 }} />
                </View>
                {SIZE_GUIDE_ROWS.map((row) => {
                  const isSelected = selectedSize === row.val;
                  return (
                    <TouchableOpacity
                      key={row.val}
                      style={[styles.sgRow, isSelected && styles.sgRowActive]}
                      onPress={() => {
                        setSelectedDimensions((d) => ({ ...d, tallas: row.val }));
                        setShowSizeGuide(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.sgColMain,
                          { flex: 1.3 },
                          isSelected && { color: colors.primary, fontWeight: '700' },
                        ]}
                      >
                        {row.dom}
                      </Text>
                      <Text style={styles.sgColMuted}>{row.us}</Text>
                      <Text style={styles.sgColMuted}>{row.eu}</Text>
                      {isSelected ? (
                        <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                      ) : (
                        <View style={{ width: 18 }} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </Modal>
      ) : null}

      {showShippingModal ? (
        <ShippingInfoModal
          visible={showShippingModal}
          onClose={() => setShowShippingModal(false)}
          vendorId={product?.vendorId}
        />
      ) : null}

      {/* FULL SCREEN IMAGE MODAL */}
      {fullScreenIndex !== null ? (
        <Modal
          visible={true}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setFullScreenIndex(null)}
        >
          <View style={styles.fsOverlay}>
            <TouchableOpacity
              style={[styles.fsCloseBtn, { top: Math.max(insets.top, 20) }]}
              onPress={() => setFullScreenIndex(null)}
            >
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
            <FlatList
              data={activeGallery}
              keyExtractor={(_, i) => `fs-${i}`}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={
                activeGallery.length > 0
                  ? Math.min(fullScreenIndex || 0, activeGallery.length - 1)
                  : 0
              }
              getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
              renderItem={({ item, index }) => (
                <View style={{ width, flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 70 }}>
                  <Image
                    source={{ uri: item }}
                    style={{ width: '100%', height: '75%', resizeMode: 'contain' }}
                    accessible={true}
                    accessibilityRole="image"
                    accessibilityLabel={`Imagen ${index + 1} de ${product.name}`}
                    alt={`Imagen ${index + 1} de ${product.name}`}
                  />
                </View>
              )}
            />

            <View style={[styles.fsBottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <TouchableOpacity
                style={[styles.fsBtnCart, isOutOfStock && { opacity: 0.5 }]}
                disabled={isOutOfStock}
                onPress={() => {
                  setFullScreenIndex(null);
                  setTimeout(() => {
                    handlePurchaseAction('cart');
                  }, 100);
                }}
              >
                <Text style={styles.fsBtnCartText}>Al carrito</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.fsBtnBuy, isOutOfStock && { backgroundColor: colors.textMuted, opacity: 0.6 }]}
                disabled={isOutOfStock}
                onPress={() => {
                  setFullScreenIndex(null);
                  setTimeout(() => {
                    handlePurchaseAction('buy');
                  }, 100);
                }}
              >
                <Text style={styles.fsBtnBuyText}>{isOutOfStock ? 'Agotado' : 'Comprar ahora'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
};

function getStyles(colors) {
  const accentText = colors.primaryAccent || colors.primary;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    headerSafe: { backgroundColor: colors.background, zIndex: 10 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: 60,
      paddingHorizontal: 20,
    },
    headerIcon: {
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
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    headerCenterTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },
    headerSpacer: { width: 44, height: 44 },
    notFoundBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    notFoundText: { color: colors.textMuted, fontSize: 14 },

    gallery: { position: 'relative' },

    mainInfo: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 10,
      gap: 8,
    },
    storeBadge: {
      backgroundColor: colors.featuredBadge,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
    },
    storeBadgeText: { color: colors.onPrimary, fontSize: 10, fontWeight: '800' },
    productTitle: {
      fontSize: 19.5,
      lineHeight: 25,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
    },
    priceClusterWrap: {
      gap: 4,
    },
    pricingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    priceGroup: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 8,
      flex: 1,
      flexWrap: 'wrap',
    },
    priceCurrent: {
      fontSize: 23,
      lineHeight: 27,
      color: accentText,
      fontWeight: '800',
      letterSpacing: -0.5,
      fontVariant: ['tabular-nums'],
    },
    priceOld: {
      fontSize: 14,
      lineHeight: 18,
      color: colors.textStrike,
      textDecorationLine: 'line-through',
      fontVariant: ['tabular-nums'],
    },
    priceDiscountPill: {
      backgroundColor: colors.primary,
      borderRadius: 6,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    priceDiscountPillText: {
      color: colors.onPrimary || '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    clubStockRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    clubLeftGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flexShrink: 1,
    },
    clubInlineLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      minHeight: 32,
    },
    clubInlineText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      color: accentText,
      fontVariant: ['tabular-nums'],
    },
    reviewsAnchorBtn: {
      minHeight: 32,
      justifyContent: 'center',
    },
    reviewsAnchorText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    stockStatusInline: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    stockDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    stockStatusText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },

    selectorsBlock: { gap: 12, paddingTop: 2 },
    selectorGroup: { gap: 8 },
    selectorHeaderRow: { flexDirection: 'row', alignItems: 'center' },
    selectorLabel: { fontSize: 13.5, fontWeight: '600', color: colors.text, flexShrink: 1 },
    selectorSelectedValue: { color: accentText, fontWeight: '700' },
    sizeInlineRec: { fontSize: 12, fontWeight: '600', color: colors.success },
    colorScroll: { gap: 8, paddingBottom: 2 },
    colorChip: {
      minHeight: 44,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 12,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    colorChipActive: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    colorChipMiniImg: {
      width: 30,
      height: 30,
      borderRadius: 7,
      resizeMode: 'cover',
      backgroundColor: colors.surface,
    },
    colorChipDot: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
    },
    colorChipLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
      maxWidth: 150,
    },
    colorChipLabelActive: {
      color: colors.primaryAccent || colors.primaryDark,
      fontWeight: '700',
    },
    strikeText: {
      textDecorationLine: 'line-through',
    },
    sizeHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    sizeGuideLink: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 },
    sizeGuideLinkText: { fontSize: 12, fontWeight: '600', color: accentText },
    sizePillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    sizeBtn: {
      minWidth: 52,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sizeBtnActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    sizeBtnText: { fontSize: 12.5, fontWeight: '600', color: colors.text },
    sizeBtnTextActive: { color: colors.onPrimary || '#FFFFFF' },

    qtyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 44,
      paddingTop: 2,
    },
    qtyLabelCol: {
      flex: 1,
      paddingRight: 10,
    },
    qtyLabel: {
      fontSize: 13.5,
      lineHeight: 18,
      fontWeight: '600',
      color: colors.text,
    },
    qtyMaxHint: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 44,
      backgroundColor: colors.surfaceDim,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
    },
    stepperBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepperVal: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
      minWidth: 28,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
    },

    commitmentBand: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: colors.surfaceDim,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.borderLight,
      gap: 6,
    },
    commitmentHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    commitmentTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
      minWidth: 0,
    },
    commitmentTitle: {
      fontSize: 12.2,
      lineHeight: 16,
      fontWeight: '700',
      letterSpacing: -0.2,
      color: colors.text,
      flexShrink: 1,
    },
    commitmentBadge: {
      backgroundColor: colors.successSoft,
      borderRadius: 50,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    commitmentBadgeText: {
      fontSize: 10,
      lineHeight: 13,
      fontWeight: '700',
      color: colors.success,
    },
    commitmentRow: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      paddingVertical: 2,
    },
    commitmentRowDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 6,
    },
    commitmentIcon: {
      marginTop: 2,
    },
    commitmentBody: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    commitmentHeadLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
    },
    commitmentRowTitle: {
      flex: 1,
      fontSize: 12.5,
      lineHeight: 17,
      fontWeight: '700',
      color: colors.text,
    },
    commitmentRowDesc: {
      fontSize: 11.5,
      lineHeight: 15.5,
      color: colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    deliveryTrack: {
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.border,
      overflow: 'hidden',
      marginTop: 2,
    },
    deliveryFill: {
      height: '100%',
      borderRadius: 2,
    },

    cardsStack: { gap: 0 },

    complianceAccordion: {
      paddingHorizontal: 16,
      backgroundColor: colors.background,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    complianceAccordionHeader: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    complianceAccordionTitle: {
      flex: 1,
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.text,
    },
    complianceSummaryInline: {
      fontSize: 12.5,
      fontWeight: '500',
      color: colors.textMuted,
    },
    complianceAccordionBody: {
      paddingBottom: 10,
      gap: 6,
    },
    complianceCopy: { fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 },
    complianceFoot: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    complianceOwner: { fontSize: 12, color: colors.textMuted, flex: 1 },
    complianceLinkBtn: { minHeight: 44, justifyContent: 'center' },
    complianceLink: { fontSize: 13, fontWeight: '600', color: accentText },

    storeFlowBand: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      minHeight: 56,
      backgroundColor: colors.primaryTint,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    storeAvatarImg: {
      width: 36,
      height: 36,
      borderRadius: 18,
      resizeMode: 'cover',
      backgroundColor: colors.surface,
    },
    storeAvatarFallback: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    storeStripInfo: {
      flex: 1,
      minWidth: 0,
      gap: 1,
    },
    storeCardNameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    storeCardName: { fontSize: 13.5, fontWeight: '700', color: colors.text, flexShrink: 1 },
    storeCardMetaText: {
      fontSize: 11.5,
      fontWeight: '500',
      color: colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    visitStoreBtn: {
      minHeight: 44,
      paddingHorizontal: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    visitStoreBtnText: { fontSize: 13, fontWeight: '700', color: accentText },

    recSection: { gap: 8, paddingTop: 10 },
    recHeaderRow: {
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 44,
    },
    recSectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    recMoreBtn: { minHeight: 44, justifyContent: 'center' },
    recMoreLink: { fontSize: 12.5, fontWeight: '600', color: accentText },
    recGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    recGridItem: { width: '50%' },

    sgOverlay: { flex: 1, justifyContent: 'flex-end' },
    sgBackdrop: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    sgSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
    sgHandleWrap: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
    sgHandleBar: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border },
    sgClose: {
      position: 'absolute',
      top: 10,
      right: 16,
      width: 44,
      height: 44,
      backgroundColor: colors.background,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10,
    },
    sgBody: { padding: 20 },
    sgTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 4 },
    sgSub: { fontSize: 12, color: colors.textMuted, marginBottom: 16 },
    sgTableHead: {
      flexDirection: 'row',
      backgroundColor: colors.background,
      padding: 12,
      borderRadius: 10,
      marginBottom: 4,
    },
    sgHeadCol: { flex: 1, fontWeight: '700', fontSize: 12, color: colors.text },
    sgRow: {
      flexDirection: 'row',
      padding: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      alignItems: 'center',
      borderRadius: 8,
    },
    sgRowActive: { backgroundColor: colors.primarySoft },
    sgColMain: { fontSize: 13, fontWeight: '500', color: colors.text },
    sgColMuted: { flex: 1, fontSize: 13, color: colors.textMuted },

    fsOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center' },
    fsCloseBtn: { position: 'absolute', right: 20, zIndex: 10, padding: 8 },
    fsBottomBar: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.shadow,
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingTop: 12,
      gap: 8,
    },
    fsBtnCart: {
      flex: 5,
      minHeight: 48,
      borderRadius: 50,
      backgroundColor: colors.surfaceElevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fsBtnCartText: { color: colors.text, fontWeight: '600', fontSize: 13 },
    fsBtnBuy: {
      flex: 7,
      minHeight: 48,
      borderRadius: 50,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fsBtnBuyText: { color: colors.onPrimary, fontWeight: '600', fontSize: 14 },
  });
}

export default DetailScreen;
