import React, { useRef, useState, useEffect, useMemo } from 'react';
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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { supabase } from '../config/supabaseConfig';
import { isValidResourceId } from '../utils/validators';
import { sanitizeRouteId } from '../utils/safeLinking';

const DIM_LABELS = {
  tallas: 'Elige tu talla (RD)',
  rodada: 'Rodada',
  material: 'Material',
  tamanio: 'Tamaño',
  storage: 'Almacenamiento',
  ram: 'RAM',
  voltaje: 'Voltaje',
  compatibilidad: 'Compatibilidad',
  edad: 'Edad recomendada',
  tipo_mascota: 'Tipo de mascota',
  tipo: 'Tipo',
  habitacion: 'Habitación / Área',
  estilo_deco: 'Estilo',
  piezas: 'Piezas',
  piezas_dim: 'Piezas',
};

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
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const id = sanitizeRouteId(route.params?.id);
  const product = useStore((s) => s.products.find((p) => p.id === id));
  const addToCart = useStore((s) => s.addToCart);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const userProfile = useStore((s) => s.userProfile);
  const getRecommendations = useStore((s) => s.getRecommendations);
  const showToast = useToast();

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
  const [vendorData, setVendorData] = useState(null);

  const priceScale = useRef(new Animated.Value(1)).current;
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!isValidResourceId(String(product?.vendorId || ''))) return;
    const safeVendorId = String(product.vendorId);
    const PUBLIC_VENDOR_COLS = 'id, store_name, logo_url, banner_url, rating, is_top_store, verified, city, description';

    const fetchVendor = async () => {
      try {
        let { data, error } = await supabase
          .from('public_vendors')
          .select(PUBLIC_VENDOR_COLS)
          .eq('id', safeVendorId)
          .single();

        if (error || !data) {
          const fallback = await supabase
            .from('vendors')
            .select(PUBLIC_VENDOR_COLS)
            .eq('id', safeVendorId)
            .single();
          data = fallback.data;
        }
        if (data) setVendorData(data);
      } catch {
        // Non-fatal
      }
    };
    fetchVendor();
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

  const selectedColorData = product?.colores?.find((c) => c.id === selectedColor);
  const currentPrice = selectedColorData?.price || product?.price || 0;
  const rawOriginal = selectedColorData?.originalPrice || product?.originalPrice || null;
  const originalPrice =
    rawOriginal && Number(rawOriginal) > Number(currentPrice) ? Number(rawOriginal) : null;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(priceScale, { toValue: 1.08, duration: 90, useNativeDriver: true }),
      Animated.spring(priceScale, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();
  }, [currentPrice, priceScale]);

  if (!product) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Volver al catálogo"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerCenterTitle}>Detalle del producto</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.notFoundBox}>
          <Text style={styles.notFoundText}>Producto no encontrado.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const cover = product.imageUrl || product.image;
  const gallery = product.images?.length ? product.images : cover ? [cover] : [];
  const salesCount = Number(product.sold || 0);
  const reviewsCount = Number(product.reviews || 0);
  const ratingVal =
    product.rating != null && !isNaN(product.rating)
      ? Number(product.rating).toFixed(1)
      : vendorData?.rating != null
      ? Number(vendorData.rating).toFixed(1)
      : null;

  const discountPercent =
    originalPrice && originalPrice > currentPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0;

  const related = getRecommendations(8).filter((p) => p.id !== product.id).slice(0, 6);
  const recommendedSize = userProfile?.sizes?.top || null;
  const storeName = vendorData?.store_name || product.vendorName || 'Tienda verificada';
  const isFavorite = !!product.inWishlist;

  return (
    <View style={styles.safe}>
      {/* Top Contextual Header */}
      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => navigation.goBack()}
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
            onPress={handleShare}
            accessibilityRole="button"
            accessibilityLabel="Compartir producto"
          >
            <Ionicons name="share-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: 112 + Math.max(insets.bottom, 12) }}
        showsVerticalScrollIndicator={false}
      >
        {/* Interactive Edge-to-Edge Square Image Gallery */}
        <View style={styles.gallery}>
          <ProductGallery
            images={gallery}
            width={width}
            setFullScreenIndex={setFullScreenIndex}
            badgeLabel={product.category ? `${product.category} · Calidad RD` : 'Calidad verificada RD'}
          />
          {discountPercent > 0 && (
            <View style={styles.galleryDiscountBadge}>
              <Text style={styles.galleryDiscountText}>-{discountPercent}%</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.galleryHeartBtn}
            activeOpacity={0.8}
            onPress={() => {
              toggleWishlist?.(product.id);
              showToast(
                isFavorite ? 'Quitado de favoritos' : 'Añadido a favoritos',
                isFavorite ? 'info' : 'heart'
              );
            }}
            accessibilityRole="button"
            accessibilityLabel="Guardar en favoritos"
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={18}
              color={isFavorite ? colors.dangerStrong : colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Main Info Section */}
        <View style={styles.mainInfo}>
          {/* Verified Store + Rating */}
          <View style={styles.stitchTopMeta}>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('StoreProfile', {
                  sellerId: product.vendorId || 'default',
                  sellerName: storeName,
                  verified: vendorData?.verified,
                  isTopStore: vendorData?.is_top_store,
                })
              }
              style={styles.stitchStoreLink}
              activeOpacity={0.75}
            >
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.stitchStoreName} numberOfLines={1}>
                {storeName}
              </Text>
              {!!vendorData?.is_top_store && (
                <View style={styles.storeBadge}>
                  <Text style={styles.storeBadgeText}>¡TIENDA DURA!</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.stitchRatingGroup}>
              <Ionicons name="star" size={15} color={colors.warning} />
              <Text style={styles.stitchRatingCount}>
                {ratingVal ? ratingVal : 'Nuevo'}
                {reviewsCount > 0 ? ` (${reviewsCount} reseñas)` : salesCount > 0 ? ` (${salesCount} vend.)` : ''}
              </Text>
            </View>
          </View>

          {/* Product Title */}
          <Text style={styles.productTitle}>{product.name}</Text>

          {/* Pricing + Real Low Stock Pill */}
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
            </View>
            {product.stock != null && product.stock > 0 && product.stock <= 10 ? (
              <View style={styles.stitchStockPill}>
                <Text style={styles.stitchStockPillText}>{`¡Quedan ${product.stock} unidades!`}</Text>
              </View>
            ) : null}
          </Animated.View>

          {/* Inline Color & RD Size Selectors (si el producto tiene variantes reales) */}
          {(product.colores?.length > 0 ||
            Object.keys(product.dimensiones || {}).some((k) => product.dimensiones[k]?.length > 0)) && (
            <View style={styles.selectorsBlock}>
              {product.colores?.length > 0 && (
                <View style={styles.selectorGroup}>
                  <View style={styles.selectorHeaderRow}>
                    <Text style={styles.selectorLabel}>
                      Color / Modelo
                      {selectedColorData?.nombre ? (
                        <Text style={styles.selectorSelectedValue}>{`: ${selectedColorData.nombre}`}</Text>
                      ) : null}
                    </Text>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.colorScroll}
                  >
                    {product.colores.map((c) => {
                      const selected = selectedColor === c.id;
                      const thumb = c.images?.[0]?.url || c.imageUrl || null;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          onPress={() => setSelectedColor(c.id)}
                          activeOpacity={0.85}
                          style={[
                            styles.colorThumbBtn,
                            { backgroundColor: c.hex || colors.surfaceDim },
                            selected && styles.colorThumbBtnActive,
                          ]}
                        >
                          {thumb ? (
                            <Image
                              source={{ uri: thumb }}
                              style={styles.colorThumbImg}
                              accessible={true}
                              accessibilityRole="image"
                              accessibilityLabel={`Color ${c.nombre || 'modelo disponible'}`}
                              alt={`Color ${c.nombre || 'modelo disponible'}`}
                            />
                          ) : null}
                          {selected && (
                            <View style={styles.colorCheckBadge}>
                              <Ionicons name="checkmark" size={11} color="#fff" />
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {Object.entries(product.dimensiones || {}).map(([key, values]) => {
                if (!values?.length) return null;
                if (key === 'habitacion' || key === 'material' || key === 'estilo_deco') return null;
                const label = DIM_LABELS[key] || key;
                const selVal = selectedDimensions[key];
                return (
                  <View key={key} style={styles.selectorGroup}>
                    <View style={styles.sizeHeaderRow}>
                      <Text style={styles.selectorLabel}>
                        {label}
                        {selVal ? <Text style={styles.selectorSelectedValue}>{`: ${selVal}`}</Text> : null}
                      </Text>
                      {key === 'tallas' && (
                        <TouchableOpacity
                          onPress={() => setShowSizeGuide(true)}
                          style={styles.sizeGuideLink}
                          hitSlop={8}
                        >
                          <Ionicons name="resize-outline" size={15} color={colors.primary} />
                          <Text style={styles.sizeGuideLinkText}>Guía de tallas</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <View style={styles.sizePillRow}>
                      {values.map((val) => {
                        const active = selVal === val;
                        return (
                          <TouchableOpacity
                            key={val}
                            style={[styles.sizeBtn, active && styles.sizeBtnActive]}
                            onPress={() =>
                              setSelectedDimensions((d) => ({
                                ...d,
                                [key]: d[key] === val ? null : val,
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

              {product.dimensiones?.tallas?.length > 0 && !!recommendedSize && (
                <View style={styles.sizeRecommendation}>
                  <Ionicons name="body-outline" size={13} color={colors.success} />
                  <Text style={styles.sizeRecommendationText}>
                    {`Recomendamos talla ${recommendedSize} según tu perfil`}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Quantity Stepper & Delivery Trust */}
          <View style={styles.stitchQtyShippingRow}>
            <View style={styles.stepper}>
              <TouchableOpacity
                onPress={() => setQty(Math.max(1, qty - 1))}
                style={styles.stepperBtn}
                accessibilityRole="button"
                accessibilityLabel="Disminuir cantidad"
              >
                <Ionicons name="remove" size={18} color={colors.text} />
              </TouchableOpacity>
              <Text style={styles.stepperVal}>{qty}</Text>
              <TouchableOpacity
                onPress={() => setQty(qty + 1)}
                style={styles.stepperBtn}
                accessibilityRole="button"
                accessibilityLabel="Aumentar cantidad"
              >
                <Ionicons name="add" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.stitchFastShipRow}>
              <Ionicons name="car-outline" size={18} color={colors.success} />
              <Text style={styles.stitchFastShipText}>Envío gratis hoy</Text>
            </View>
          </View>
        </View>

        {/* Sections Stack */}
        <View style={styles.cardsStack}>
          {/* 1. Shipping, Couriers, Returns & Security Card */}
          <View style={styles.stitchTrustCard}>
            <Text style={styles.stitchCardTitle}>Envío, devoluciones y seguridad</Text>

            <TouchableOpacity
              style={styles.stitchTrustRow}
              onPress={() => setShowShippingModal(true)}
              activeOpacity={0.75}
            >
              <Ionicons name="car-outline" size={20} color={colors.success} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.stitchRowLabel, { color: colors.success }]}>
                  Envío gratis disponible
                </Text>
                <Text style={styles.stitchRowDesc}>
                  Gratis desde RD$ 1,500 en Santo Domingo y Santiago. Resto del país RD$ 195.
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.stitchTrustRow}>
              <Ionicons name="cube-outline" size={20} color={colors.primary} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.stitchRowLabel}>Empresas de envío en RD</Text>
                <Text style={styles.stitchRowDesc}>
                  Caribe Express, Vimenpaq y Metro Pac · Entrega en 24 a 48 horas.
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.stitchTrustRow}
              onPress={() => setGuaranteeModal(true)}
              activeOpacity={0.75}
            >
              <Ionicons
                name="return-down-back-outline"
                size={20}
                color={colors.text}
                style={{ marginTop: 2 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.stitchRowLabel}>Política de devoluciones</Text>
                <Text style={styles.stitchRowDesc}>
                  30 días para cambios de talla o devolución sin costo adicional.
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.stitchTrustRow, styles.stitchTrustRowLast]}
              onPress={() => setSecurityModal(true)}
              activeOpacity={0.75}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color={colors.success}
                style={{ marginTop: 2 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.stitchRowLabel}>Seguridad y privacidad</Text>
                <Text style={styles.stitchRowDesc}>
                  Pago protegido y datos cifrados. Tu dinero se libera al recibir el pedido.
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* 2. Product Details Card */}
          <ProductSpecs
            product={product}
            showAllDetails={showAllDetails}
            setShowAllDetails={setShowAllDetails}
          />

          {/* 3. Customer Reviews Card */}
          <ProductReviews
            product={product}
            onMyReviewsPress={() => navigation.navigate('MyReviews')}
          />

          {/* 4. Seller Store Card (datos reales, cero métricas inventadas) */}
          <View style={styles.storeCard}>
            <View style={styles.storeCardLeft}>
              <View style={styles.storeAvatar}>
                <Ionicons name="storefront-outline" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={styles.storeCardNameRow}>
                  <Text style={styles.storeCardName} numberOfLines={1}>
                    {storeName}
                  </Text>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                </View>
                <View style={styles.storeCardMetaRow}>
                  <Ionicons name="star" size={13} color={colors.warning} />
                  <Text style={styles.storeCardMetaText} numberOfLines={1}>
                    {ratingVal && salesCount > 0
                      ? `${ratingVal} · ${salesCount} vendidos`
                      : salesCount > 0
                      ? `${salesCount} vendidos · Tienda verificada RD`
                      : 'Tienda verificada en RD'}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.visitStoreBtn}
              activeOpacity={0.85}
              onPress={() =>
                navigation.navigate('StoreProfile', {
                  sellerId: product.vendorId || 'default',
                  sellerName: storeName,
                  verified: vendorData?.verified,
                  isTopStore: vendorData?.is_top_store,
                })
              }
            >
              <Text style={styles.visitStoreBtnText}>Visitar tienda</Text>
            </TouchableOpacity>
          </View>

          {/* 5. Compliance Declaration Card (Ley 358-05 RD) */}
          <View style={styles.complianceCard}>
            <View style={styles.complianceHead}>
              <View style={styles.complianceTitleGroup}>
                <Ionicons name="checkmark-done-circle-outline" size={18} color={colors.textSecondary} />
                <Text style={styles.complianceTitle}>Declaración de cumplimiento</Text>
              </View>
              <View style={styles.complianceBadge}>
                <Text style={styles.complianceBadgeText}>Verificado RD</Text>
              </View>
            </View>
            <Text style={styles.complianceCopy}>
              Este artículo cumple con los estándares de calidad y etiquetado exigidos en República Dominicana (Ley 358-05 de Protección al Consumidor), con precios transparentes e ITBIS incluido.
            </Text>
            <View style={styles.complianceFoot}>
              <Text style={styles.complianceOwner} numberOfLines={1}>
                {`Responsable: ${storeName}`}
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Terms', { initialTab: 'terms' })}
                activeOpacity={0.75}
              >
                <Text style={styles.complianceLink}>Ver políticas</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 6. Recommended Products (Edge-to-Edge 2-Column Grid) */}
          {related.length > 0 ? (
            <View style={styles.recSection}>
              <View style={styles.recHeaderRow}>
                <Text style={styles.recSectionTitle}>También te puede gustar</Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Tabs', { screen: 'Shopping' })}
                  hitSlop={8}
                >
                  <Text style={styles.recMoreLink}>Ver más</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.recGrid}>
                {related.map((p) => (
                  <View key={p.id} style={styles.recGridItem}>
                    <ProductCard
                      product={p}
                      edgeToEdge={true}
                      onPress={() => navigation.push('Detail', { id: p.id })}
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
        setVariantAction={setVariantAction}
        setVariantModal={setVariantModal}
      />

      <PolicyModal visible={securityModal} onClose={() => setSecurityModal(false)} type="security" />
      <PolicyModal visible={guaranteeModal} onClose={() => setGuaranteeModal(false)} type="guarantee" />

      <VariantModal
        visible={variantModal}
        onClose={() => setVariantModal(false)}
        product={product}
        actionType={variantAction}
        initialSize={selectedSize}
        initialColor={selectedColor}
        onConfirm={(sz, col, qt) => {
          if (sz) setSelectedDimensions((d) => ({ ...d, tallas: sz }));
          setSelectedColor(col);
          addToCart(product.id, sz || 'M', qt || qty, col);
          if (variantAction === 'cart') {
            showToast('Añadido al carrito', 'cart');
          } else {
            navigation.navigate('Checkout');
          }
        }}
      />

      {/* SIZE GUIDE MODAL */}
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

      <ShippingInfoModal
        visible={showShippingModal}
        onClose={() => setShowShippingModal(false)}
        vendorId={product?.vendorId}
      />

      {/* FULL SCREEN IMAGE MODAL */}
      <Modal
        visible={fullScreenIndex !== null}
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
            data={gallery}
            keyExtractor={(_, i) => `fs-${i}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={fullScreenIndex || 0}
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
              style={styles.fsBtnCart}
              onPress={() => {
                setFullScreenIndex(null);
                setTimeout(() => {
                  setVariantAction('cart');
                  setVariantModal(true);
                }, 100);
              }}
            >
              <Text style={styles.fsBtnCartText}>Al carrito</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.fsBtnBuy}
              onPress={() => {
                setFullScreenIndex(null);
                setTimeout(() => {
                  setVariantAction('buy');
                  setVariantModal(true);
                }, 100);
              }}
            >
              <Text style={styles.fsBtnBuyText}>Comprar ahora</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

function getStyles(colors) {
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
    galleryDiscountBadge: {
      position: 'absolute',
      top: 16,
      left: 20,
      borderRadius: 50,
      borderWidth: 1,
      borderColor: colors.primaryDark,
      backgroundColor: 'rgba(255,255,255,0.82)',
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    galleryDiscountText: {
      color: colors.primaryDark,
      fontSize: 11,
      fontWeight: '700',
    },
    galleryHeartBtn: {
      position: 'absolute',
      top: 16,
      right: 20,
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 3,
    },

    mainInfo: {
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: 16,
      gap: 10,
    },
    stitchTopMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    stitchStoreLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flex: 1,
      minWidth: 0,
    },
    stitchStoreName: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
      flexShrink: 1,
    },
    storeBadge: {
      backgroundColor: '#7B5CFA',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      marginLeft: 4,
    },
    storeBadgeText: { color: '#090909', fontSize: 10, fontWeight: '800' },
    stitchRatingGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    stitchRatingCount: {
      fontSize: 12,
      color: colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    productTitle: {
      fontSize: 22,
      lineHeight: 28,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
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
      fontSize: 22,
      lineHeight: 28,
      color: colors.primary,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    priceOld: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textStrike,
      textDecorationLine: 'line-through',
    },
    stitchStockPill: {
      backgroundColor: colors.dangerSoft,
      borderRadius: 50,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    stitchStockPillText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.dangerStrong,
    },

    selectorsBlock: { gap: 12, paddingTop: 4 },
    selectorGroup: { gap: 8 },
    selectorHeaderRow: { flexDirection: 'row', alignItems: 'center' },
    selectorLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
    selectorSelectedValue: { color: colors.primary, fontWeight: '700' },
    colorScroll: { gap: 8, paddingBottom: 2 },
    colorThumbBtn: {
      width: 58,
      height: 58,
      borderRadius: 16,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
    },
    colorThumbBtnActive: {
      borderWidth: 2,
      borderColor: colors.primary,
    },
    colorThumbImg: { width: '100%', height: '100%', resizeMode: 'cover' },
    colorCheckBadge: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      backgroundColor: colors.primary,
      paddingHorizontal: 4,
      paddingVertical: 2,
    },
    sizeHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sizeGuideLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    sizeGuideLinkText: { fontSize: 12, fontWeight: '600', color: colors.primary },
    sizePillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    sizeBtn: {
      minWidth: 58,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 16,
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
    sizeBtnText: { fontSize: 12, fontWeight: '600', color: colors.text },
    sizeBtnTextActive: { color: '#FFFFFF' },
    sizeRecommendation: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    sizeRecommendationText: { fontSize: 12, color: colors.success, fontWeight: '600' },

    stitchQtyShippingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 4,
    },
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.surface,
      borderRadius: 50,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 6,
      paddingVertical: 4,
    },
    stepperBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepperVal: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      paddingHorizontal: 8,
      fontVariant: ['tabular-nums'],
    },
    stitchFastShipRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    stitchFastShipText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: colors.success,
    },

    cardsStack: { gap: 16 },
    stitchTrustCard: {
      marginHorizontal: 20,
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
    },
    stitchCardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    stitchTrustRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      paddingBottom: 10,
    },
    stitchTrustRowLast: {
      borderBottomWidth: 0,
      paddingBottom: 0,
    },
    stitchRowLabel: { fontSize: 12.5, fontWeight: '600', color: colors.text },
    stitchRowDesc: { fontSize: 12, color: colors.textSecondary, lineHeight: 17, marginTop: 2 },

    storeCard: {
      marginHorizontal: 20,
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    storeCardLeft: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    storeAvatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    storeCardNameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    storeCardName: { fontSize: 15, fontWeight: '700', color: colors.text, flexShrink: 1 },
    storeCardMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    storeCardMetaText: { fontSize: 12, color: colors.textMuted, flexShrink: 1 },
    visitStoreBtn: {
      borderRadius: 50,
      borderWidth: 1,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      minHeight: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    visitStoreBtnText: { fontSize: 12, fontWeight: '600', color: colors.primary },

    complianceCard: {
      marginHorizontal: 20,
      backgroundColor: colors.surfaceDim,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 10,
    },
    complianceHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    complianceTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
    complianceTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
    complianceBadge: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 50,
      paddingHorizontal: 10,
      paddingVertical: 3,
    },
    complianceBadgeText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
    complianceCopy: { fontSize: 12, color: colors.textSecondary, lineHeight: 17.5 },
    complianceFoot: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      gap: 10,
    },
    complianceOwner: { fontSize: 11.5, color: colors.textMuted, flex: 1 },
    complianceLink: { fontSize: 12, fontWeight: '600', color: colors.primary },

    recSection: { gap: 10 },
    recHeaderRow: {
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    recSectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    recMoreLink: { fontSize: 12, fontWeight: '600', color: colors.primary },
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
      top: 12,
      right: 16,
      width: 34,
      height: 34,
      backgroundColor: colors.background,
      borderRadius: 17,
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
      backgroundColor: '#111111',
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingTop: 12,
      gap: 8,
    },
    fsBtnCart: {
      flex: 5,
      minHeight: 48,
      borderRadius: 50,
      backgroundColor: '#2C2C2C',
      alignItems: 'center',
      justifyContent: 'center',
    },
    fsBtnCartText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
    fsBtnBuy: {
      flex: 7,
      minHeight: 48,
      borderRadius: 50,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fsBtnBuyText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  });
}

export default DetailScreen;
