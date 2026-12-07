import React, { useRef, useState, useEffect } from 'react';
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
  PanResponder,
  Share,
  Modal,
  Easing,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';
import VariantModal from '../components/VariantModal';
import ShippingInfoModal from '../components/ShippingInfoModal';

import PolicyModal from '../components/PolicyModal';
import ProductSpecs from '../components/product-detail/ProductSpecs';
import ProductReviews from '../components/product-detail/ProductReviews';
import ProductBottomBar from '../components/product-detail/ProductBottomBar';
import ProductGallery from '../components/product-detail/ProductGallery';
const Haptics = { impactAsync: () => {}, selectionAsync: () => {}, notificationAsync: () => {}, ImpactFeedbackStyle: {}, NotificationFeedbackType: {} };
import { useTheme } from '../theme/ThemeProvider';
import { supabase } from '../config/supabaseConfig';
import { isValidResourceId } from '../utils/validators';
import { sanitizeRouteId } from '../utils/safeLinking';

const DIM_LABELS = {
  tallas: 'Talla', rodada: 'Rodada', material: 'Material', tamanio: 'Tamaño',
  storage: 'Almacenamiento', ram: 'RAM', voltaje: 'Voltaje', compatibilidad: 'Compatibilidad',
  edad: 'Edad recomendada', tipo_mascota: 'Tipo de mascota', tipo: 'Tipo',
  habitacion: 'Habitación / Área', estilo_deco: 'Estilo', piezas: 'Piezas', piezas_dim: 'Piezas',
};
const SIZE_GUIDE_ROWS = [
  { val: 'XS', dom: 'XP (Extrapequeño)', us: 'XS (0-2)', eu: '30-32' },
  { val: 'S',  dom: 'P (Pequeño)',        us: 'S (4-6)',  eu: '34-36' },
  { val: 'M',  dom: 'M (Mediano)',         us: 'M (8-10)', eu: '38-40' },
  { val: 'L',  dom: 'G (Grande)',          us: 'L (12-14)', eu: '42-44' },
  { val: 'XL', dom: 'XG (Extragrande)',    us: 'XL (16-18)', eu: '46-48' },
  { val: 'XXL', dom: 'XXG',               us: 'XXL (20+)', eu: '50-52' },
];


const DetailScreen = ({ route, navigation }) => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const id = sanitizeRouteId(route.params?.id);
  const product = useStore((s) => s.products.find((p) => p.id === id));
  const products = useStore((s) => s.products);
  const addToCart = useStore((s) => s.addToCart);
  const followedStores = useStore((s) => s.followedStores);
  const toggleFollowStore = useStore((s) => s.toggleFollowStore);
  const showToast = useToast();

  const [qty, setQty] = useState(1);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedDimensions, setSelectedDimensions] = useState({});
  const selectedSize = selectedDimensions.tallas || null;
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [activeTab, setActiveTab] = useState('Descripción general');
  const [securityModal, setSecurityModal] = useState(false);
  const [guaranteeModal, setGuaranteeModal] = useState(false);
  const [variantModal, setVariantModal] = useState(false);
  const [variantAction, setVariantAction] = useState('cart');
  const [isFavorite, setIsFavorite] = useState(false);
  const [layouts, setLayouts] = useState({});
  const [fullScreenIndex, setFullScreenIndex] = useState(null);
  const [selectedReviewFilter, setSelectedReviewFilter] = useState('Recomendado');
  const [showShippingModal, setShowShippingModal] = useState(false);

  const [showAllDetails, setShowAllDetails] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const isFollowing = followedStores?.some(store => typeof store === 'string' ? store === product?.vendorId : store.id === product?.vendorId) || false;
  const userProfile = useStore((s) => s.userProfile);
  const getRecommendations = useStore((s) => s.getRecommendations);
  const [vendorData, setVendorData] = useState(null);

  // Load vendor to get isTopStore and store name (solo campos públicos no sensibles)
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

  const scrollRef = useRef(null);

  const getEstimatedDate = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  };
  
  // Animation for adding to cart
  const ballPosition = useRef(new Animated.ValueXY({ x: width / 2, y: 0 })).current; // y will be set dynamically
  const ballOpacity = useRef(new Animated.Value(0)).current;
  const ballScale = useRef(new Animated.Value(1)).current;
  const cartScale = useRef(new Animated.Value(1)).current;
  const heartScale = useRef(new Animated.Value(1)).current;
  const priceScale = useRef(new Animated.Value(1)).current;

  // Confetti particles
  const confettiAnims = useRef(
    [...Array(6)].map(() => ({
      pos: new Animated.ValueXY(),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0),
    }))
  ).current;
  
  const { height } = useWindowDimensions();

  const scrollToSection = (tab) => {
    setActiveTab(tab);
    if (tab === 'Descripción general') scrollRef.current?.scrollTo({ y: 0, animated: true });
    if (tab === 'Reseñas' && layouts['reviews']) scrollRef.current?.scrollTo({ y: layouts['reviews'] - 50, animated: true });
    if (tab === 'Recomendado' && layouts['related']) scrollRef.current?.scrollTo({ y: layouts['related'] - 50, animated: true });
  };

  const handleScroll = (e) => {
    const y = e.nativeEvent.contentOffset.y;
    if (layouts['related'] && y >= layouts['related'] - 100) {
      if (activeTab !== 'Recomendado') setActiveTab('Recomendado');
    } else if (layouts['reviews'] && y >= layouts['reviews'] - 100) {
      if (activeTab !== 'Reseñas') setActiveTab('Reseñas');
    } else {
      if (activeTab !== 'Descripción general') setActiveTab('Descripción general');
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `¡Mira este increíble producto en Schopy! ${product.name} a solo RD$${product.price.toFixed(2)}. ¡Cómpralo ahora!`,
      });
    } catch (error) {
      console.log('Error sharing', error);
    }
  };

  const triggerCartAnimation = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // start from center
    ballPosition.setValue({ x: width / 2 - 15, y: height / 2 });
    ballOpacity.setValue(1);
    ballScale.setValue(1);

    const destX = width - 52 + (pan.x._value || 0);
    const destY = height - 120 - Math.max(insets.bottom, 12) + (pan.y._value || 0);

    // Make an arc by moving X linearly and Y with acceleration
    Animated.parallel([
      Animated.timing(ballPosition.x, {
        toValue: destX,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(ballPosition.y, {
        toValue: destY,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(ballScale, {
        toValue: 0.1,
        duration: 280,
        useNativeDriver: false,
      }),
      Animated.timing(ballOpacity, {
        toValue: 0,
        duration: 80,
        delay: 220,
        useNativeDriver: false,
      })
    ]).start(() => {
      // Bounce the cart
      Animated.sequence([
        Animated.spring(cartScale, {
          toValue: 1.3,
          useNativeDriver: false,
          speed: 25,
          bounciness: 12
        }),
        Animated.spring(cartScale, {
          toValue: 1,
          useNativeDriver: false,
          speed: 25,
          bounciness: 8
        })
      ]).start();

      // Explode Confetti
      const confettiAnimations = confettiAnims.map((anim, i) => {
        anim.pos.setValue({ x: destX + 15, y: destY + 15 });
        anim.opacity.setValue(1);
        anim.scale.setValue(Math.random() * 0.5 + 0.5);

        const angle = (i / 6) * Math.PI * 2;
        const radius = 50 + Math.random() * 30;
        const toX = destX + 15 + Math.cos(angle) * radius;
        const toY = destY + 15 + Math.sin(angle) * radius - 30;

        return Animated.parallel([
          Animated.timing(anim.pos, {
            toValue: { x: toX, y: toY },
            duration: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }),
          Animated.timing(anim.opacity, {
            toValue: 0,
            duration: 400,
            delay: 100,
            useNativeDriver: false,
          }),
          Animated.timing(anim.scale, {
            toValue: 0,
            duration: 400,
            delay: 100,
            useNativeDriver: false,
          })
        ]);
      });
      Animated.parallel(confettiAnimations).start();
    });
  };

  const cartCount = useStore((s) => s.getCartCount());

  const pan = useRef(new Animated.ValueXY()).current;
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
      onPanResponderGrant: () => { pan.setOffset({ x: pan.x._value, y: pan.y._value }); pan.setValue({ x: 0, y: 0 }); },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderRelease: () => { 
        pan.flattenOffset();
        
        const currentX = pan.x._value;
        const currentY = pan.y._value;

        const minX = -width + 74;
        const maxX = 0;
        const minY = -height + 130 + Math.max(insets.bottom, 12) + insets.top;
        const maxY = 0;

        let targetX = currentX;
        let targetY = currentY;

        if (currentX < minX) targetX = minX;
        if (currentX > maxX) targetX = maxX;
        if (currentY < minY) targetY = minY;
        if (currentY > maxY) targetY = maxY;

        if (targetX !== currentX || targetY !== currentY) {
          Animated.spring(pan, {
            toValue: { x: targetX, y: targetY },
            useNativeDriver: false,
            bounciness: 6
          }).start();
        }
      },
    })
  ).current;

  if (!product) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={{ textAlign: 'center', marginTop: 40, color: colors.textMuted }}>Producto no encontrado.</Text>
      </SafeAreaView>
    );
  }

  const cover = product.imageUrl || product.image;
  const gallery = product.images || [cover, cover, cover, cover];
  const avgRating = product.rating != null && !isNaN(product.rating) ? product.rating : 0;
  const reviewsCount = product.reviews ?? 0;
  const salesCount = product.sold ?? 0;
  const related = getRecommendations().slice(0, 8);

  const selectedColorData = product.colores?.find(c => c.id === selectedColor);
  const currentPrice = selectedColorData?.price || product.price;
  const rawOriginal = selectedColorData?.originalPrice || product.originalPrice || null;
  const originalPrice = rawOriginal && Number(rawOriginal) > Number(currentPrice) ? Number(rawOriginal) : null;
  
  const discountPercent = originalPrice && originalPrice > currentPrice
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  // Trigger price animation when selection changes
  useEffect(() => {
    Animated.sequence([
      Animated.timing(priceScale, { toValue: 1.15, duration: 100, useNativeDriver: true }),
      Animated.spring(priceScale, { toValue: 1, friction: 4, useNativeDriver: true })
    ]).start();
  }, [currentPrice]);

  const recommendedSize = userProfile?.sizes?.top || 'M';

  return (
    <View style={styles.safe}>
      {/* HEADER */}
      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerIcon} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={26} color={colors.text} />
          </TouchableOpacity>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.headerTabs}>
            {['Descripción general', 'Reseñas', 'Recomendado'].map(tab => (
              <TouchableOpacity key={tab} onPress={() => scrollToSection(tab)} style={styles.tabItem}>
                <Text style={[styles.headerTab, activeTab === tab && styles.headerTabActive]}>{tab}</Text>
                {activeTab === tab && <View style={styles.headerTabLine} />}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={styles.headerIconSm}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                showToast('Añadido a favoritos', 'heart');
              }}
            >
              <Ionicons name="heart-outline" size={24} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIconSm} onPress={() => {
              Haptics.selectionAsync();
              handleShare();
            }}>
              <Ionicons name="share-outline" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 120 + Math.max(insets.bottom, 12) }}
        showsVerticalScrollIndicator={false}
      >
        {/* GALLERY */}
        <ProductGallery images={gallery} width={width} setFullScreenIndex={setFullScreenIndex} />

        {/* OFERTAS DURAS BANNER (AURORA UI) */}
        <LinearGradient
          colors={['#ff0080', '#7928ca', '#0070f3']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.megaBanner, { borderRadius: 12, marginHorizontal: 12, marginTop: 12, height: 'auto', paddingVertical: 12, shadowColor: '#ff0080', shadowOffset: {width: 0, height: 6}, shadowOpacity: 0.4, shadowRadius: 10, elevation: 8 }]}
        >
          <View style={[styles.megaBannerLeft, { backgroundColor: 'transparent', paddingHorizontal: 16 }]}>
            <Text style={[styles.megaTextDark, { color: '#fff', fontSize: 18, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: {width:1,height:1}, textShadowRadius:3 }]}>OFERTAS</Text>
            <Text style={[styles.megaTextLight, { color: '#FFDC00', fontSize: 18, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: {width:1,height:1}, textShadowRadius:3 }]}>DURAS</Text>
          </View>
          <View style={styles.megaBannerRight}>
            <Text style={[styles.megaBannerRightText, { color: '#fff', fontSize: 13, textShadowColor: 'rgba(0,0,0,0.2)', textShadowOffset: {width:1,height:1}, textShadowRadius:2 }]} numberOfLines={2}>
              Precios válidos mientras dure el stock
            </Text>
          </View>
        </LinearGradient>

        <View style={styles.container}>
          {/* TAGS */}
          <View style={styles.tagsRow}>
            <View style={styles.tagGreen}><Text style={styles.tagGreenText}>Todo está en tu país</Text></View>
            <View style={styles.tagGreenOutline}><Ionicons name="cube" size={10} color={colors.success} /><Text style={styles.tagGreenOutlineText}> Almacén local</Text></View>
          </View>

          {/* TITLE */}
          <Text style={styles.productTitle}>
            {product.name}{product.description ? ` - ${product.description}` : ''}
          </Text>

          {/* STATS */}
           <View style={styles.statsRow}>
            <Text style={styles.statText}>{salesCount} ventas</Text>
            <Text style={styles.statDivider}>|</Text>
            <TouchableOpacity onPress={() => navigation.navigate('StoreProfile', { sellerId: product.vendorId || 'default', sellerName: vendorData?.store_name || 'Tienda Asociada' })} style={{flexDirection:'row', alignItems:'center'}}>
              <Text style={styles.statText}>Vendido por</Text>
              {!!vendorData?.isTopStore && (
                <View style={styles.storeBadge}>
                  <Ionicons name="flame" size={10} color="#fff" />
                  <Text style={styles.storeBadgeText}>Tienda Dura</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.sellerActionsRow}>
            <TouchableOpacity
              style={styles.sellerActionBtn}
              onPress={() => navigation.navigate('VendorChat', {
                vendorId: product.vendorId || 'default',
                vendorName: vendorData?.store_name || 'Tienda',
                productName: product.name,
              })}
            >
              <Ionicons name="chatbubble-outline" size={14} color={colors.textMuted} />
              <Text style={styles.sellerActionText}>Contactar vendedor</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.sellerActionBtn}
              onPress={() => setShowReportModal(true)}
            >
              <Ionicons name="alert-circle-outline" size={14} color="#D32F2F" />
              <Text style={[styles.sellerActionText, {color: '#D32F2F'}]}>Reportar vendedor</Text>
            </TouchableOpacity>
          </View>

          {/* PRICING */}
          <Animated.View style={[styles.pricingRow, { transform: [{ scale: priceScale }] }]}>
            <View>
              <Text style={styles.priceOld}>RD${originalPrice.toFixed(2)}</Text>
              <Text style={styles.priceCurrent}>RD${currentPrice.toFixed(2)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              {discountPercent > 0 && (
                <View style={styles.discountTag}>
                  <Text style={styles.discountTagText}>{discountPercent}% DE DESCUENTO</Text>
                </View>
              )}
              {selectedColorData?.price && (
                <View style={styles.priceVariantBadge}>
                  <Ionicons name="pricetag-outline" size={10} color="#fff" />
                  <Text style={styles.priceVariantBadgeText}>Precio de modelo</Text>
                </View>
              )}
            </View>
          </Animated.View>

          {product.stock != null && product.stock <= 10 && (
          <View style={styles.urgencyRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.almostSoldOut}>Solo quedan {product.stock} unidades</Text>
              <View style={{ height: 4, backgroundColor: '#ffe0c0', borderRadius: 2, marginTop: 4, overflow: 'hidden' }}>
                <View style={{ width: `${Math.min(100, (product.stock / 10) * 100)}%`, height: '100%', backgroundColor: '#fb7701', borderRadius: 2 }} />
              </View>
            </View>
          </View>
          )}

          {/* INLINE COLOR + SIZE SELECTORS — dinámicos desde Firestore */}
          {(product.colores?.length > 0 || Object.keys(product.dimensiones || {}).some(k => product.dimensiones[k]?.length > 0)) && (
            <View style={{ marginTop: 10 }}>
              {/* Colores / Modelos — estilo Temu */}
              {product.colores?.length > 0 && (
                <>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={[styles.selectorLabel, { marginBottom: 0 }]}>Color / Modelo</Text>
                    {!!selectedColor && (
                      <View style={{ borderWidth: 1.5, borderColor: '#000', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3, marginLeft: 8 }}>
                        <Text style={{ fontSize: 14, color: '#1A1A1A', fontWeight: '800' }}>
                          {product.colores.find(c => c.id === selectedColor)?.nombre}
                        </Text>
                      </View>
                    )}
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4, paddingHorizontal: 1 }}>
                    {product.colores.map((c) => {
                      const selected = selectedColor === c.id;
                      const thumb = c.images?.[0]?.url || c.imageUrl || null;
                      return (
                        <TouchableOpacity
                          key={c.id}
                          onPress={() => setSelectedColor(c.id)}
                          activeOpacity={0.85}
                          style={{
                            width: 64,
                            height: 64,
                            borderRadius: 12,
                            overflow: 'hidden',
                            borderWidth: selected ? 2 : 1,
                            borderColor: selected ? '#fb7701' : '#e0e0e0',
                            backgroundColor: c.hex || '#eee',
                          }}
                        >
                          {thumb
                            ? (
                              <Image
                                source={{ uri: thumb }}
                                style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                                accessible={true}
                                accessibilityRole="image"
                                accessibilityLabel={`Color ${c.nombre || 'modelo disponible'}`}
                                alt={`Color ${c.nombre || 'modelo disponible'}`}
                              />
                            )
                            : null}
                          {selected && (
                            <View style={{ position: 'absolute', bottom: 0, right: 0, backgroundColor: '#fb7701', paddingHorizontal: 4, paddingVertical: 2 }}>
                              <Ionicons name="checkmark" size={10} color="#fff" />
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </>
              )}

              {/* Grupos de dimensiones */}
              {Object.entries(product.dimensiones || {}).map(([key, values]) => {
                if (!values?.length) return null;
                if (key === 'habitacion' || key === 'material' || key === 'estilo_deco') return null;
                const label = DIM_LABELS[key] || key;
                const selVal = selectedDimensions[key];
                return (
                  <View key={key}>
                    <View style={styles.sizeHeaderRow}>
                      <Text style={styles.selectorLabel}>{label}</Text>
                      {key === 'tallas' && (
                        <TouchableOpacity onPress={() => setShowSizeGuide(true)} style={styles.sizeGuideLink}>
                          <Ionicons name="information-circle-outline" size={13} color={colors.textMuted} />
                          <Text style={styles.sizeGuideLinkText}>Guía de tallas</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <View style={styles.sizePillRow}>
                      {values.map(val => (
                        <TouchableOpacity
                          key={val}
                          style={[styles.sizePill, selVal === val && styles.sizePillActive]}
                          onPress={() => setSelectedDimensions(d => ({ ...d, [key]: d[key] === val ? null : val }))}
                        >
                          <Text style={[styles.sizePillText, selVal === val && styles.sizePillTextActive]}>{val}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                );
              })}

              {/* Recomendación de talla si aplica */}
              {product.dimensiones?.tallas?.length > 0 && !!recommendedSize && (
                <View style={[styles.sizeRecommendation, { marginTop: 6 }]}>
                  <Ionicons name="body-outline" size={12} color={colors.success} />
                  <Text style={styles.sizeRecommendationText}>Recomendamos talla {recommendedSize} según tu perfil</Text>
                </View>
              )}
            </View>
          )}

          {/* QUANTITY */}
          <View style={[styles.selectionBox, { marginTop: 10, alignSelf: 'flex-start' }]}>
            <Text style={styles.selectionTitle}>Cantidad</Text>
            <View style={styles.stepper}>
              <TouchableOpacity onPress={() => setQty(Math.max(1, qty-1))} style={styles.stepperBtn}><Ionicons name="remove" size={18} color="#000"/></TouchableOpacity>
              <Text style={styles.stepperVal}>{qty}</Text>
              <TouchableOpacity onPress={() => setQty(qty+1)} style={styles.stepperBtn}><Ionicons name="add" size={18} color="#000"/></TouchableOpacity>
            </View>
          </View>

          <View style={styles.deliveryInfo}>
            <Ionicons name="time-outline" size={16} color="#fb7701" />
            <Text style={styles.deliveryText}>
              <Text style={{color:'#fb7701', fontWeight: '700'}}>Llega gratis</Text> entre el <Text style={{fontWeight: '700'}}>{getEstimatedDate(11)}</Text> y el <Text style={{fontWeight: '700'}}>{getEstimatedDate(14)}</Text>
            </Text>
            <Ionicons name="help-circle-outline" size={14} color={colors.textMuted} />
          </View>
        </View>

        <View style={styles.divider} />

        {/* STORE RANK (solo si existe ranking real en backend) */}
        {!!product.storeRank && (
          <TouchableOpacity
            style={styles.storeRankItem}
            onPress={() => navigation.navigate('StoreProfile', { sellerId: product.vendorId || 'default', sellerName: vendorData?.store_name || 'Tienda Asociada' })}
          >
            <View style={styles.storeRankBadge}>
              <Ionicons name="trophy" size={12} color="#fff" />
              <Text style={styles.storeRankBadgeText}>#{product.storeRank} Más vendidos</Text>
            </View>
            <Text style={styles.storeRankText}>de esta tienda</Text>
            <View style={{flex:1}} />
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}

        {/* STORE BANNER */}
        <TouchableOpacity
          style={styles.storeBanner}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('StoreProfile', { sellerId: product.vendorId || 'default', sellerName: vendorData?.store_name || 'Tienda Asociada' })}
        >
          <View style={styles.storeBannerAvatar}>
            <Ionicons name="storefront" size={24} color={colors.primary} />
            {vendorData?.verified && (
              <View style={styles.storeBannerVerified}>
                <Ionicons name="checkmark-circle" size={13} color="#0056B3" />
              </View>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.storeBannerName} numberOfLines={1}>{vendorData?.store_name || 'Tienda Asociada'}</Text>
              {vendorData?.is_top_store && (
                <View style={styles.storeBannerStarBadge}>
                  <Ionicons name="star" size={9} color="#fff" />
                  <Text style={styles.storeBannerStarText}>Destacada</Text>
                </View>
              )}
            </View>
            <Text style={styles.storeBannerFollowers}>4.2K seguidores  ·  98% positivas</Text>
          </View>
          <TouchableOpacity
            style={[styles.followBtn, isFollowing && { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' }]}
            onPress={(e) => {
              e.stopPropagation();
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleFollowStore({ id: product?.vendorId || 'default', name: vendorData?.store_name || 'Tienda Asociada' });
              showToast(isFollowing ? 'Dejaste de seguir la tienda' : '¡Tienda seguida!', 'heart');
            }}
          >
            <Text style={[styles.followBtnText, isFollowing && { color: '#6B7280' }]}>
              {isFollowing ? 'Dejar de seguir' : '+ Seguir'}
            </Text>
          </TouchableOpacity>
        </TouchableOpacity>

        <View style={styles.dividerHuge} />

        <View style={styles.sectionPadded}>
          <TouchableOpacity style={styles.sectionHeaderRow} onPress={() => setShowShippingModal(true)}>
            <Ionicons name="bus" size={20} color={colors.success} />
            <Text style={styles.sectionHeaderTitle}>Envíos de este vendedor</Text>
            <View style={{flex:1}} />
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
          
          <View style={styles.shippingRow}>
            <Ionicons name="card-outline" size={18} color={colors.text} />
            <Text style={styles.shippingText}>Estándar: RD$150.00 o <Text style={{color:colors.success, fontWeight:'bold'}}>GRATIS</Text> (si pides RD$1,500+ a este vendedor)</Text>
          </View>

          <View style={styles.shippingRow}>
            <View style={styles.freeBadge}><Text style={styles.freeBadgeText}>FREE</Text></View>
            <Text style={styles.shippingText}>Sin cargo de importación porque todo está en tu país y sin cargo extra por aduanas.</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* TRUST & SHIPPING RD CARD (Stitch) */}
        <View style={styles.sectionPadded}>
          <View style={styles.stitchTrustCard}>
            <Text style={styles.stitchCardTitle}>Envío, devoluciones y seguridad</Text>

            <TouchableOpacity style={styles.stitchTrustRow} onPress={() => setShowShippingModal(true)} activeOpacity={0.75}>
              <Ionicons name="car-outline" size={20} color={colors.success} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.stitchRowLabel, { color: colors.success }]}>Envío gratis disponible</Text>
                <Text style={styles.stitchRowDesc}>Gratis desde RD$ 1,500 en Santo Domingo y Santiago. Resto del país RD$ 195.</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.stitchTrustRow}>
              <Ionicons name="cube-outline" size={20} color={colors.primary} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.stitchRowLabel}>Empresas de envío en RD</Text>
                <Text style={styles.stitchRowDesc}>Caribe Express, Vimenpaq y Metro Pac · Entrega en 24 a 48 horas.</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.stitchTrustRow} onPress={() => setGuaranteeModal(true)} activeOpacity={0.75}>
              <Ionicons name="return-down-back-outline" size={20} color={colors.text} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.stitchRowLabel}>Política de devoluciones · Garantía Schopy RD</Text>
                <Text style={styles.stitchRowDesc}>30 días para cambios de talla o devolución sin costo adicional.</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.stitchTrustRow, { borderBottomWidth: 0, paddingBottom: 0 }]} onPress={() => setSecurityModal(true)} activeOpacity={0.75}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.success} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.stitchRowLabel}>Seguridad y privacidad</Text>
                <Text style={styles.stitchRowDesc}>Pago protegido y datos cifrados. Tu dinero se libera al recibir el pedido.</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* COMPLIANCE DECLARATION (LEY 358-05 RD) */}
        <View style={styles.sectionPadded}>
          <View style={styles.complianceCard}>
            <View style={styles.complianceHead}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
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
                {`Responsable: ${vendorData?.store_name || product.vendorName || 'Tienda verificada Schopy'}`}
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Policies')} activeOpacity={0.75}>
                <Text style={styles.complianceLink}>Ver políticas</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.dividerHuge} />

        {/* REVIEWS */}
        <View onLayout={(e) => { const y = e.nativeEvent.layout.y; setLayouts(prev => ({ ...prev, reviews: y })); }}>
          <ProductReviews product={product} />
        </View>

        <View style={styles.dividerHuge} />

        {/* DETAILS SECTION */}
        <ProductSpecs 
          product={product} 
          showAllDetails={showAllDetails} 
          setShowAllDetails={setShowAllDetails} 
        />

        <View style={styles.dividerHuge} />

        {/* RECOMMENDED PRODUCTS */}
        <View style={styles.sectionPadded} onLayout={(e) => { const y = e.nativeEvent.layout.y; setLayouts(prev => ({ ...prev, related: y })); }}>
          <Text style={[styles.sectionHeaderTitle, {fontSize:16, marginBottom:12}]}>También te puede gustar</Text>
          <View style={{flexDirection:'row', flexWrap:'wrap', gap:8}}>
            {related.map((p) => (
              <TouchableOpacity key={p.id} style={styles.recCard} activeOpacity={0.9} onPress={() => navigation.push('Detail', { id: p.id })}>
                {(p.imageUrl || p.image) ? (
                  <Image
                    source={{ uri: p.imageUrl || p.image }}
                    style={styles.recImg}
                    accessible={true}
                    accessibilityRole="image"
                    accessibilityLabel={p.name || 'Producto recomendado'}
                    alt={p.name || 'Producto recomendado'}
                  />
                ) : (
                  <View style={[styles.recImg, { backgroundColor: '#eee' }]} />
                )}
                <View style={{padding:6}}>
                  <Text style={styles.recName} numberOfLines={2}>{p.name}</Text>
                  <View style={{flexDirection:'row', alignItems:'center', gap:4, marginTop:2}}>
                    <View style={{flexDirection:'row'}}>{[1,2,3,4,5].map(i => <Ionicons key={i} name="star" size={9} color={i<=Math.round(p.rating||4)?'#FFB800':'#ddd'} />)}</View>
                    <Text style={{fontSize:9, color:colors.textMuted}}>{p.sold || 0} ventas</Text>
                  </View>
                  <Text style={styles.recPrice}>RD${p.price.toFixed(2)}</Text>
                  {!!p.isTopStore && (
                    <View style={styles.recStoreBadge}>
                      <Ionicons name="flame" size={8} color="#fff" />
                      <Text style={{color:'#fff',fontSize:8,fontWeight:'800',marginLeft:2}}>Tienda Dura</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

      </ScrollView>

      <ProductBottomBar
        insets={insets}
        currentPrice={currentPrice}
        setVariantAction={setVariantAction}
        setVariantModal={setVariantModal}
        showToast={showToast}
        onChatPress={() => {
          navigation.navigate('VendorChat', {
            vendorId: product?.vendorId,
            vendorName: product?.vendorName || 'Vendedor',
            productId: product?.id,
            productName: product?.name || 'Producto'
          });
        }}
      />
      
      <Animated.View {...panResponder.panHandlers} style={[styles.floatingCart, { bottom: 80 + Math.max(insets.bottom, 12), transform: [...pan.getTranslateTransform(), {scale: cartScale}] }]}>
        <TouchableOpacity 
          onPress={() => navigation.navigate('Tabs', { screen: 'Cart' })} 
          activeOpacity={0.85} 
          style={{alignItems:'center', justifyContent:'center', width:50, height:50}}
        >
          <View style={styles.floatingCartBadge}><Text style={styles.floatingCartBadgeText}>{cartCount}</Text></View>
          <Ionicons name="cart-outline" size={26} color={colors.success} />
        </TouchableOpacity>
      </Animated.View>

      <PolicyModal visible={securityModal} onClose={() => setSecurityModal(false)} type="security" />
      <PolicyModal visible={guaranteeModal} onClose={() => setGuaranteeModal(false)} type="guarantee" />
      
      <VariantModal
        visible={variantModal}
        onClose={() => setVariantModal(false)}
        product={product}
        actionType={variantAction}
        initialSize={selectedSize}
        initialColor={selectedColor}
        onConfirm={(sz, col, qt, upsell) => {
          if (sz) setSelectedDimensions(d => ({ ...d, tallas: sz }));
          setSelectedColor(col);
          addToCart(product.id, sz, qt, col);
          if (variantAction === 'cart') {
            triggerCartAnimation();
            showToast('Añadido con éxito', 'cart');
          } else {
            navigation.navigate('Checkout');
          }
        }}
      />

      {/* SIZE GUIDE MODAL */}
      <Modal visible={showSizeGuide} animationType="slide" transparent onRequestClose={() => setShowSizeGuide(false)}>
        <View style={styles.sgOverlay}>
          <TouchableOpacity style={styles.sgBackdrop} activeOpacity={1} onPress={() => setShowSizeGuide(false)} />
          <View style={[styles.sgSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.sgHandleWrap}><View style={styles.sgHandleBar} /></View>
            <TouchableOpacity onPress={() => setShowSizeGuide(false)} style={styles.sgClose}>
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
            <View style={{ padding: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 4 }}>Guía de Tallas</Text>
              <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 16 }}>Toca una talla para seleccionarla</Text>
              <View style={{ flexDirection: 'row', backgroundColor: colors.background, padding: 12, borderRadius: 8, marginBottom: 4 }}>
                <Text style={{ flex: 1.2, fontWeight: '800', fontSize: 12, color: colors.text }}>Rep. Dom.</Text>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 12, color: colors.text }}>US</Text>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 12, color: colors.text }}>Europa</Text>
                <View style={{ width: 24 }} />
              </View>
              {SIZE_GUIDE_ROWS.map((row) => (
                <TouchableOpacity
                  key={row.val}
                  style={[
                    { flexDirection: 'row', padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border, alignItems: 'center', borderRadius: 6 },
                    selectedSize === row.val && { backgroundColor: '#fff7f0' },
                  ]}
                  onPress={() => { setSelectedDimensions(d => ({ ...d, tallas: row.val })); setShowSizeGuide(false); }}
                >
                  <Text style={{ flex: 1.2, fontSize: 13, fontWeight: selectedSize === row.val ? '800' : '500', color: selectedSize === row.val ? '#fb7701' : colors.text }}>{row.dom}</Text>
                  <Text style={{ flex: 1, fontSize: 13, color: colors.textMuted }}>{row.us}</Text>
                  <Text style={{ flex: 1, fontSize: 13, color: colors.textMuted }}>{row.eu}</Text>
                  {selectedSize === row.val
                    ? <Ionicons name="checkmark-circle" size={18} color="#fb7701" />
                    : <View style={{ width: 18 }} />
                  }
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
      <ShippingInfoModal visible={showShippingModal} onClose={() => setShowShippingModal(false)} vendorId={product?.vendorId} />
      <Modal visible={showReportModal} transparent animationType="fade">
        <View style={styles.reportModalOverlay}>
          <View style={styles.reportModalBox}>
            <Text style={styles.reportModalTitle}>Reportar Vendedor</Text>
            <Text style={styles.reportModalSub}>¿Por qué quieres reportar a esta tienda?</Text>
            
            {['Información falsa', 'Producto no original', 'Mala comunicación', 'Estafa o fraude', 'Otro'].map((reason) => (
              <TouchableOpacity 
                key={reason} 
                style={styles.reasonBtn}
                onPress={() => {
                  showToast('Reporte recibido. Investigaremos de inmediato.', 'shield-checkmark');
                  setShowReportModal(false);
                }}
              >
                <Text style={styles.reasonText}>{reason}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.border} />
              </TouchableOpacity>
            ))}

            <TouchableOpacity style={styles.cancelReportBtn} onPress={() => setShowReportModal(false)}>
              <Text style={styles.cancelReportText}>CANCELAR</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* FLYING ORANGE BALL ANIMATION */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: colors.primary,
          top: 0, left: 0,
          opacity: ballOpacity,
          transform: [
            ...ballPosition.getTranslateTransform(),
            { scale: ballScale }
          ],
          zIndex: 9999,
          shadowColor: colors.primary,
          shadowOpacity: 0.8,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 0 }
        }}
      />

      {/* CONFETTI */}
      {confettiAnims.map((anim, i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0, left: 0,
            width: 8, height: 8,
            borderRadius: 4,
            backgroundColor: i % 2 === 0 ? colors.primary : '#FFDC00', // mixture of orange and yellow
            opacity: anim.opacity,
            transform: [
              ...anim.pos.getTranslateTransform(),
              { scale: anim.scale }
            ],
            zIndex: 9998,
          }}
        />
      ))}

      {/* FULL SCREEN IMAGE MODAL */}
      <Modal 
        visible={fullScreenIndex !== null} 
        transparent={true} 
        animationType="fade" 
        onRequestClose={() => setFullScreenIndex(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center' }}>
          <TouchableOpacity 
            style={{ position: 'absolute', top: Math.max(insets.top, 20), right: 20, zIndex: 10, padding: 8 }} 
            onPress={() => setFullScreenIndex(null)}
          >
            <Ionicons name="close" size={32} color="#fff" />
          </TouchableOpacity>
          <FlatList
            data={gallery}
            keyExtractor={(_, i) => `fs-${i}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={fullScreenIndex}
            getItemLayout={(data, index) => ({ length: width, offset: width * index, index })}
            renderItem={({ item, index }) => (
              <View style={{ width, flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 60 }}>
                <View style={{ position: 'absolute', top: Math.max(insets.top, 24), left: 20, zIndex: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}>
                  <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600', letterSpacing: 0.5 }}>Color: {['Negro', 'Blanco', 'Rojo', 'Azul'][index % 4]}</Text>
                </View>
                <Image
                  source={{ uri: item }}
                  style={{ width: '100%', height: '70%', resizeMode: 'contain' }}
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel={`Imagen ${index + 1} de ${product.name}`}
                  alt={`Imagen ${index + 1} de ${product.name}`}
                />
              </View>
            )}
          />

          <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: '#111', borderTopWidth: 0 }]}>
            <TouchableOpacity 
              style={[styles.btnAddCart, { backgroundColor: '#333' }]}
              onPress={() => {
                setFullScreenIndex(null);
                setTimeout(() => {
                  setVariantAction('cart');
                  setVariantModal(true);
                }, 100);
              }}
            >
              <Text style={[styles.btnAddCartText, {color: '#fff'}]}>Añadir al carrito</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.btnBuyNow}
              onPress={() => {
                setFullScreenIndex(null);
                setTimeout(() => {
                  setVariantAction('buy');
                  setVariantModal(true);
                }, 100);
              }}
            >
              <View style={styles.btnBuyNowInner}>
                <Ionicons name="pricetag" size={16} color="#FFDC00" style={{ transform: [{rotate: '90deg'}], marginRight: 6 }} />
                <Text style={styles.btnBuyNowText}>¡Compra ya! ¡Casi{'\n'}agotado!</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
};

function getStyles(colors) { return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  headerSafe: { backgroundColor: colors.surface, zIndex: 10, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    paddingHorizontal: 8,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconSm: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  headerTabs: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  tabItem: { position: 'relative', height: 50, justifyContent: 'center' },
  headerTab: {
    fontSize: 14.5,
    color: colors.textMuted,
    marginHorizontal: 8,
    fontWeight: '500',
  },
  headerTabActive: {
    color: colors.text,
    fontWeight: '700',
  },
  headerTabLine: {
    position: 'absolute',
    bottom: 0,
    left: 8,
    right: 8,
    height: 3,
    backgroundColor: colors.primary,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  headerActions: {
    flexDirection: 'row',
    marginLeft: 'auto',
  },
  gallery: { position: 'relative' },
  galleryCounter: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  galleryCounterText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  megaBanner: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    height: 40,
  },
  megaBannerLeft: {
    backgroundColor: '#FFDC00',
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    zIndex: 2,
  },
  megaTextDark: { color: '#D90000', fontWeight: '900', fontSize: 13, lineHeight: 13 },
  megaTextLight: { color: '#D90000', fontWeight: '900', fontSize: 13, lineHeight: 13 },
  megaBannerRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 8,
    marginLeft: -10,
    zIndex: 1,
  },
  megaBannerRightText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    marginRight: 6,
  },
  timerBox: { backgroundColor: '#fff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  timerText: { color: colors.primary, fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  container: { padding: 12 },
  tagsRow: { flexDirection: 'row', gap: 6, marginBottom: 8, alignItems: 'center' },
  tagGreen: { backgroundColor: colors.success, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 3 },
  tagGreenText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  tagGreenOutline: { flexDirection: 'row', alignItems: 'center', borderColor: colors.success, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 3 },
  tagGreenOutlineText: { color: colors.success, fontSize: 10, fontWeight: '800', marginLeft: 2 },
  productTitle: { fontSize: 16, color: colors.text, lineHeight: 22, fontWeight: '700' },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, flexWrap: 'wrap' },
  statText: { fontSize: 11, color: colors.textMuted },
  statDivider: { color: colors.border, marginHorizontal: 6 },
  storeBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#6C40B5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 6, marginRight: 2 },
  storeBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700', marginLeft: 4 },
  sellerActionsRow: { flexDirection: 'row', gap: 12, marginTop: 8, marginBottom: 4 },
  sellerActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  sellerActionText: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  ratingText: { fontSize: 12, color: colors.primary, fontWeight: '800', marginRight: 4 },
  stars: { flexDirection: 'row' },
  pricingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 12, backgroundColor: colors.surface, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.borderLight, shadowColor: colors.shadow, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  priceOld: { fontSize: 13, color: colors.textStrike, textDecorationLine: 'line-through', fontWeight: '400', marginBottom: -2 },
  priceCurrent: { fontSize: 24, color: colors.primary, fontWeight: '800' },
  discountTag: { alignSelf: 'flex-start', backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 50, marginBottom: 4 },
  discountTagText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  priceVariantBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#008CFF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start', gap: 4 },
  priceVariantBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  topSelectionBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginTop: 12, justifyContent: 'space-between' },
  topSelectionText: { fontSize: 13, color: colors.text, fontWeight: '700' },
  sizeRecommendation: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 },
  sizeRecommendationText: { fontSize: 11, color: colors.success, fontWeight: '600' },
  variantContainer: { marginBottom: 4 },
  urgencyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 },
  almostSoldOut: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  payTodayBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primarySoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: colors.primaryEdge },
  payTodayText: { color: colors.primary, fontSize: 11, fontWeight: '700', marginRight: 4 },
  klarnaLogo: { backgroundColor: '#FFA8D6', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 2 },
  discountBanner: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 8, marginTop: 12 },
  discountBannerText: { fontSize: 12, color: colors.text, flex: 1 },
  venmoLogo: { backgroundColor: '#008CFF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  selectionBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 8, alignSelf: 'flex-start', gap: 16 },
  selectionTitle: { fontSize: 12, fontWeight: '700', color: colors.text },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, alignSelf: 'flex-start', borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  stepperBtn: { paddingHorizontal: 12, paddingVertical: 4 },
  stepperVal: { fontSize: 14, fontWeight: '600', paddingHorizontal: 12 },
  buyNowBtn: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  buyNowText: { color: '#fff', fontSize: 11, fontWeight: '800', textAlign: 'center' },
  deliveryInfo: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 6 },
  deliveryText: { fontSize: 11, color: colors.textMuted, flex: 1 },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: 12 },
  dividerHuge: { height: 8, backgroundColor: colors.background },
  storeRankItem: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  storeRankBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.success, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginRight: 8 },
  storeRankBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800', marginLeft: 4 },
  storeRankText: { fontSize: 13, color: colors.text },
  sectionPadded: { padding: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeaderTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
  shippingRow: { flexDirection: 'row', marginTop: 12, gap: 8, paddingRight: 12 },
  shippingText: { fontSize: 12, color: colors.text, lineHeight: 18, flex: 1 },
  freeBadge: { backgroundColor: '#E8F5E9', borderColor: colors.success, borderWidth: 1, paddingHorizontal: 4, borderRadius: 2, height: 16, justifyContent: 'center', marginTop: 2 },
  freeBadgeText: { color: colors.success, fontSize: 9, fontWeight: '900' },
  guaranteeLink: { fontSize: 12, color: colors.textMuted },
  guaranteeTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  guaranteeTag: { backgroundColor: colors.success, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  guaranteeTagText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  reviewsHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reviewsScore: { fontSize: 24, fontWeight: '800', color: colors.primary },
  starsLarge: { flexDirection: 'row' },
  reviewsCount: { fontSize: 13, color: colors.textMuted },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', padding: 8, borderRadius: 4, marginTop: 12, gap: 6 },
  verifiedIcon: { backgroundColor: colors.success, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  verifiedText: { fontSize: 11, color: colors.success, flex: 1, fontWeight: '600' },
  reviewFilters: { flexDirection: 'row', marginTop: 12, marginBottom: 16 },
  reviewFilter: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  reviewFilterActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  reviewFilterText: { fontSize: 11, color: colors.text },
  reviewFilterTextActive: { fontSize: 11, color: colors.primary, fontWeight: '800' },
  reviewItem: { marginBottom: 20 },
  reviewUserRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surfaceDim, alignItems: 'center', justifyContent: 'center' },
  reviewUserName: { fontSize: 12, fontWeight: '700', color: colors.text },
  reviewStars: { flexDirection: 'row', marginTop: 6 },
  reviewVariant: { fontSize: 11, color: colors.textMuted, marginTop: 6 },
  reviewText: { fontSize: 12, color: colors.text, lineHeight: 18, marginTop: 6 },
  specsContainer: { marginTop: 20 },
  specCategory: { marginBottom: 20 },
  specCategoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight, paddingBottom: 8 },
  specCategoryTitle: { fontSize: 13, fontWeight: '800', color: colors.text, textTransform: 'uppercase', letterSpacing: 0.5 },
  specItem: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 4 },
  specLabel: { fontSize: 13, color: colors.textMuted },
  specValue: { fontSize: 13, color: colors.text, fontWeight: '600', maxWidth: '65%', textAlign: 'right' },
  expandBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primarySoft, paddingVertical: 12, borderRadius: 12, marginTop: 10 },
  expandBtnText: { color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  viewAllRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  viewAllText: { fontSize: 13, color: colors.textMuted, flex: 1 },
  bottomBar: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff',
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  btnAddCart: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#fb7701',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
  },
  btnAddCartText: { color: '#fb7701', fontWeight: '800', fontSize: 14 },
  btnBuyNow: {
    flex: 1.2,
    backgroundColor: '#fb7701',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
  },
  btnBuyNowInner: { flexDirection: 'row', alignItems: 'center' },
  btnBuyNowText: { color: '#fff', fontWeight: '800', fontSize: 13, textAlign: 'center', lineHeight: 15 },
  floatingCart: {
    position: 'absolute',
    right: 12,
    backgroundColor: '#fff',
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    zIndex: 99,
  },
  floatingCartBadge: {
    position: 'absolute',
    top: -4, right: -4,
    backgroundColor: colors.primary,
    width: 18, height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#fff',
    zIndex: 2,
  },
  floatingCartBadgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  floatingCartTag: {
    position: 'absolute',
    bottom: -12,
    backgroundColor: colors.success,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    width: 70,
  },
  floatingCartTagText: { color: '#fff', fontSize: 7, fontWeight: '900', textAlign: 'center', lineHeight: 8 },
  recCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  recImg: { width: '100%', aspectRatio: 1, backgroundColor: colors.surfaceDim },
  recName: { fontSize: 12, color: colors.text, fontWeight: '600', minHeight: 30 },
  recPrice: { fontSize: 14, color: colors.primary, fontWeight: '800', marginTop: 2 },
  recStoreBadge: { flexDirection:'row', alignItems:'center', backgroundColor:'#6C40B5', paddingHorizontal:5, paddingVertical:2, borderRadius:3, alignSelf:'flex-start', marginTop:4 },

  stitchTrustCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 16,
    gap: 12,
    shadowColor: colors.shadow,
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  stitchCardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  stitchTrustRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingBottom: 10,
  },
  stitchRowLabel: { fontSize: 12.5, fontWeight: '700', color: colors.text },
  stitchRowDesc: { fontSize: 12, color: colors.textSecondary, lineHeight: 17, marginTop: 2 },
  complianceCard: {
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
  complianceTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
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
  complianceLink: { fontSize: 12, fontWeight: '700', color: colors.primary },

  // STORE BANNER
  storeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    padding: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  storeBannerAvatar: {
    width: 44, height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primaryEdge,
    position: 'relative',
  },
  storeBannerVerified: {
    position: 'absolute',
    bottom: -2, right: -2,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  storeBannerName: { fontSize: 13, fontWeight: '800', color: colors.text, maxWidth: 160 },
  storeBannerStarBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#6C40B5',
    paddingHorizontal: 5, paddingVertical: 2,
    borderRadius: 4,
  },
  storeBannerStarText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  storeBannerFollowers: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  followBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 50,
  },
  followBtnText: { color: '#fff', fontSize: 11, fontWeight: '800' },

  // INLINE SELECTORS
  inlineSelectors: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginTop: 10,
  },
  selectorLabel: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 8 },
  colorPickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16, flexWrap: 'wrap' },
  colorCircleWrap: { width: 36, height: 36, borderRadius: 18, padding: 2, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  colorCircleWrapActive: { borderColor: colors.primary },
  colorCircle: { width: 28, height: 28, borderRadius: 14 },
  colorCheck: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  selectedColorLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600', marginLeft: 4 },
  sizeHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sizeGuideLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sizeGuideLinkText: { fontSize: 11, color: colors.textMuted, textDecorationLine: 'underline' },
  sizePillRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  sizePill: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    position: 'relative',
  },
  sizePillActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  sizePillRecommended: { borderColor: colors.success },
  sizePillText: { fontSize: 12, fontWeight: '600', color: colors.text },
  sizePillTextActive: { color: colors.primary, fontWeight: '700' },
  recommendedDot: {
    position: 'absolute', top: 3, right: 3,
    width: 5, height: 5, borderRadius: 2.5,
    backgroundColor: colors.success,
  },

  // SIZE GUIDE MODAL
  sgOverlay: { flex: 1, justifyContent: 'flex-end' },
  sgBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  sgSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  sgHandleWrap: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  sgHandleBar: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border },
  sgClose: {
    position: 'absolute', top: 12, right: 16,
    width: 32, height: 32,
    backgroundColor: colors.background,
    borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    zIndex: 10,
  },

  // REPORT MODAL
  reportModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  reportModalBox: { backgroundColor: '#fff', width: '100%', borderRadius: 16, padding: 20 },
  reportModalTitle: { fontSize: 18, fontWeight: '900', color: colors.text, marginBottom: 8 },
  reportModalSub: { fontSize: 14, color: colors.textMuted, marginBottom: 20 },
  reasonBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  reasonText: { fontSize: 14, color: colors.text, fontWeight: '500' },
  cancelReportBtn: { marginTop: 20, alignItems: 'center', paddingVertical: 12 },
  cancelReportText: { fontSize: 13, fontWeight: '800', color: colors.textMuted, letterSpacing: 1 },
}); }

export default DetailScreen;
