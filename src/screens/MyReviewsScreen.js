import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import RateOrderModal from '../components/RateOrderModal';

const fmtRD = (value) =>
  `RD$ ${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const isDelivered = (status = '') => {
  const s = String(status).toLowerCase();
  return s === 'delivered' || s === 'entregado' || s === 'completed' || s === 'completado';
};

const MyReviewsScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();

  const user = useStore((s) => s.user);
  const products = useStore((s) => s.products || []);
  const orders = useStore((s) => s.orders || []);

  const [tab, setTab] = useState('pendientes');
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState({});
  const [ratingOrder, setRatingOrder] = useState(route?.params?.order || null);

  useEffect(() => {
    if (route?.params?.order) {
      setRatingOrder(route.params.order);
    }
  }, [route?.params?.order]);

  useEffect(() => {
    let active = true;
    const fetchReviews = async () => {
      if (!user?.uid) {
        if (active) setLoading(false);
        return;
      }
      try {
        const q = query(
          collection(db, 'reviews'),
          where('userId', '==', user.uid)
        );
        const snap = await getDocs(q);
        const fetched = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        fetched.sort(
          (a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
        );
        if (active) setReviews(fetched);
      } catch {
        // Sin fallo bloqueante en carga de historial
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchReviews();
    return () => {
      active = false;
    };
  }, [user]);

  const reviewedProductIds = useMemo(
    () => new Set(reviews.map((r) => String(r.productId))),
    [reviews]
  );

  const pendingOrders = useMemo(() => {
    return orders.filter((o) => {
      const items = Array.isArray(o.items) ? o.items : [];
      if (items.length === 0) return false;
      const delivered = isDelivered(o.status);
      const hasUnreviewed = items.some((it) => !reviewedProductIds.has(String(it.id)));
      return delivered && hasUnreviewed;
    });
  }, [orders, reviewedProductIds]);

  const toggleOrderDetail = useCallback((orderId) => {
    setExpandedOrders((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  }, []);

  const handleReviewSubmitted = useCallback((newRev) => {
    setReviews((prev) => [newRev, ...prev]);
  }, []);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Contextual Header sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Volver a mi perfil"
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Mis reseñas
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {`${pendingOrders.length} por calificar · ${reviews.length} publicadas`}
            </Text>
          </View>
        </View>

        <View style={styles.ptsPill}>
          <Ionicons name="star" size={14} color={colors.gold} />
          <Text style={styles.ptsPillText}>+25 pts/tienda</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
        ]}
      >
        {/* 2-Segment Tabs */}
        <View style={styles.tabsBar}>
          <TouchableOpacity
            style={[styles.tabPill, tab === 'pendientes' && styles.tabPillActive]}
            onPress={() => setTab('pendientes')}
            activeOpacity={0.85}
          >
            <Text
              style={[styles.tabText, tab === 'pendientes' && styles.tabTextActive]}
              numberOfLines={1}
            >
              {`Por calificar (${pendingOrders.length})`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabPill, tab === 'publicadas' && styles.tabPillActive]}
            onPress={() => setTab('publicadas')}
            activeOpacity={0.85}
          >
            <Text
              style={[styles.tabText, tab === 'publicadas' && styles.tabTextActive]}
              numberOfLines={1}
            >
              {`Publicadas (${reviews.length})`}
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : tab === 'pendientes' ? (
          pendingOrders.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="star-outline" size={26} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Sin pedidos por calificar</Text>
              <Text style={styles.emptySub}>
                Cuando recibas un pedido entregado podrás calificar cada tienda y artículo aquí.
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => navigation.navigate('Tabs', { screen: 'Orders' })}
                activeOpacity={0.85}
              >
                <Text style={styles.emptyBtnText}>Ver mis pedidos</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.listGap}>
              {pendingOrders.map((order) => {
                const items = Array.isArray(order.items) ? order.items : [];
                const shortId = String(order.id || '').slice(0, 8).toUpperCase();
                const expanded = Boolean(expandedOrders[order.id]);
                const totalVal =
                  order.total ??
                  order.amount ??
                  items.reduce(
                    (acc, it) => acc + (Number(it.price) || 0) * (it.quantity || 1),
                    0
                  );

                return (
                  <View key={order.id} style={styles.orderCard}>
                    <View style={styles.orderTopRow}>
                      <View style={styles.orderTitleCol}>
                        <Text style={styles.orderIdText}>{`Pedido #${shortId}`}</Text>
                        <Text style={styles.orderDateText}>
                          {`${order.date || 'Entregado'} · ${items.length} ${items.length === 1 ? 'artículo' : 'artículos'}`}
                        </Text>
                      </View>
                      <View style={styles.orderPtsPill}>
                        <Text style={styles.orderPtsText}>
                          {`+${items.length * 25} pts`}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.itemsStack}>
                      {items.map((it, idx) => (
                        <View key={`${it.id || idx}`} style={styles.miniItemRow}>
                          {it.image ? (
                            <Image
                              source={{ uri: it.image }}
                              alt={it.name || 'Producto entregado'}
                              accessibilityLabel={it.name || 'Producto entregado'}
                              style={styles.thumb48}
                            />
                          ) : (
                            <View style={styles.thumbFallback}>
                              <Ionicons
                                name="cube-outline"
                                size={20}
                                color={colors.textMuted}
                              />
                            </View>
                          )}
                          <View style={styles.miniItemInfo}>
                            <Text style={styles.storeText} numberOfLines={1}>
                              {it.store || it.vendorName || 'Tienda Schopy'}
                            </Text>
                            <Text style={styles.itemSubText} numberOfLines={1}>
                              {[it.name, it.size ? `Talla ${it.size}` : null]
                                .filter(Boolean)
                                .join(' · ')}
                            </Text>
                          </View>
                          <View style={styles.pendingPill}>
                            <Text style={styles.pendingPillText}>Pendiente</Text>
                          </View>
                        </View>
                      ))}
                    </View>

                    <TouchableOpacity
                      style={styles.detailToggle}
                      onPress={() => toggleOrderDetail(order.id)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.detailToggleText}>
                        Ver detalle del pedido
                      </Text>
                      <Ionicons
                        name={expanded ? 'chevron-up' : 'chevron-down'}
                        size={15}
                        color={colors.primary}
                      />
                    </TouchableOpacity>

                    {expanded && (
                      <View style={styles.detailDrawer}>
                        <Text style={styles.detailLine}>
                          {`• Courier: ${order.carrier || 'Caribe Express'}${order.shipping?.city ? ` (${order.shipping.city})` : ''}`}
                        </Text>
                        <Text style={styles.detailLine}>
                          {`• Total pagado: ${fmtRD(totalVal)}`}
                        </Text>
                      </View>
                    )}

                    <TouchableOpacity
                      style={styles.rateBtn}
                      onPress={() => setRatingOrder(order)}
                      activeOpacity={0.85}
                    >
                      <Ionicons name="star-outline" size={17} color="#FFFFFF" />
                      <Text style={styles.rateBtnText}>Calificar pedido</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )
        ) : reviews.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="chatbox-outline" size={26} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Aún no tienes reseñas publicadas</Text>
            <Text style={styles.emptySub}>
              Tus opiniones sobre productos y tiendas aparecerán aquí una vez enviadas.
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {reviews.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              const productName = product?.name || 'Producto Schopy';
              const dateStr = item.createdAt?.toDate
                ? item.createdAt.toDate().toLocaleDateString('es-DO')
                : '';

              return (
                <View key={item.id} style={styles.publishedCard}>
                  <View style={styles.pubTopRow}>
                    <Text style={styles.pubTitle} numberOfLines={1}>
                      {productName}
                    </Text>
                    <Text style={styles.pubRating}>
                      {`${Number(item.rating || 0).toFixed(1)} ★`}
                    </Text>
                  </View>
                  <Text style={styles.pubComment}>
                    {`"${item.comment || 'Sin comentario'}"`}
                  </Text>
                  {dateStr ? (
                    <Text style={styles.pubDate}>{`Publicada el ${dateStr}`}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <RateOrderModal
        visible={!!ratingOrder}
        order={ratingOrder}
        onClose={() => setRatingOrder(null)}
        onReviewSubmitted={handleReviewSubmitted}
      />
    </SafeAreaView>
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
      paddingBottom: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      gap: 10,
    },
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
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
    headerTextCol: {
      flex: 1,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    ptsPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.warningSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    ptsPillText: {
      color: colors.warning,
      fontSize: 11.5,
      fontWeight: '700',
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 14,
      gap: 14,
    },

    tabsBar: {
      flexDirection: 'row',
      gap: 4,
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 4,
    },
    tabPill: {
      flex: 1,
      minHeight: 36,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 8,
    },
    tabPillActive: {
      backgroundColor: colors.primary,
    },
    tabText: {
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    tabTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    loaderBox: {
      paddingVertical: 48,
      alignItems: 'center',
    },
    listGap: {
      gap: 14,
    },
    orderCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      padding: 16,
      gap: 10,
    },
    orderTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      paddingBottom: 10,
      gap: 8,
    },
    orderTitleCol: {
      flex: 1,
    },
    orderIdText: {
      color: colors.text,
      fontSize: 14.5,
      fontWeight: '700',
    },
    orderDateText: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    orderPtsPill: {
      backgroundColor: colors.primarySoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    orderPtsText: {
      color: colors.primaryDark,
      fontSize: 11,
      fontWeight: '700',
    },

    itemsStack: {
      gap: 8,
    },
    miniItemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surfaceDim,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 10,
    },
    thumb48: {
      width: 48,
      height: 48,
      borderRadius: 10,
      backgroundColor: colors.surface,
    },
    thumbFallback: {
      width: 48,
      height: 48,
      borderRadius: 10,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    miniItemInfo: {
      flex: 1,
      gap: 2,
    },
    storeText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
    },
    itemSubText: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    pendingPill: {
      backgroundColor: colors.warningSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    pendingPillText: {
      color: colors.warning,
      fontSize: 10.5,
      fontWeight: '700',
    },

    detailToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      alignSelf: 'flex-start',
    },
    detailToggleText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '700',
    },
    detailDrawer: {
      backgroundColor: colors.primaryTint,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      padding: 10,
      gap: 4,
    },
    detailLine: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 17,
    },

    rateBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 42,
      marginTop: 2,
    },
    rateBtnText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },

    publishedCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 6,
    },
    pubTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    pubTitle: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    pubRating: {
      color: colors.success,
      fontSize: 12.5,
      fontWeight: '700',
    },
    pubComment: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 18,
    },
    pubDate: {
      color: colors.textMuted,
      fontSize: 11.5,
    },

    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 24,
      alignItems: 'center',
      gap: 10,
    },
    emptyIconCircle: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      textAlign: 'center',
    },
    emptySub: {
      color: colors.textMuted,
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 18,
    },
    emptyBtn: {
      marginTop: 4,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 20,
      minHeight: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
  });

export default MyReviewsScreen;
