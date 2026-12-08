import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/spacing';
import ConfirmModal from '../components/ConfirmModal';
import RefundDecisionModal from '../components/RefundDecisionModal';

const fmtRD = (value) =>
  `RD$ ${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const isDeliveredStatus = (status = '') => {
  const s = String(status).toLowerCase();
  return s === 'delivered' || s === 'entregado' || s === 'completed' || s === 'completado';
};

const isCancelledStatus = (status = '') => {
  const s = String(status).toLowerCase();
  return s === 'cancelled' || s === 'cancelado' || s === 'returned' || s === 'devuelto';
};

const getStatusLabel = (status = '') => {
  const s = String(status).toLowerCase();
  if (isDeliveredStatus(s)) return 'Entregado';
  if (isCancelledStatus(s)) return 'Cancelado';
  if (s === 'pending' || s === 'pendiente' || s === 'processing' || s === 'procesando') {
    return 'Preparando pedido';
  }
  return 'En ruta RD';
};

const OrdersScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();

  const orders = useStore((s) => s.orders);
  const ordersLoading = useStore((s) => s.ordersLoading);
  const hasMoreOrders = useStore((s) => s.hasMoreOrders);
  const hasUnreadNotifications = useStore((s) => s.hasUnreadNotifications);
  const subscribeOrders = useStore((s) => s.subscribeOrders);
  const unsubscribeOrders = useStore((s) => s.unsubscribeOrders);
  const loadMoreOrders = useStore((s) => s.loadMoreOrders);

  const [filter, setFilter] = useState('all');
  const [modalConfig, setModalConfig] = useState(null);
  const [refundOrder, setRefundOrder] = useState(null);

  useEffect(() => {
    subscribeOrders();
    return () => {
      unsubscribeOrders();
    };
  }, [subscribeOrders, unsubscribeOrders]);

  const counts = useMemo(() => {
    let shipping = 0;
    let delivered = 0;
    for (const o of orders) {
      if (isDeliveredStatus(o.status)) delivered += 1;
      else if (!isCancelledStatus(o.status)) shipping += 1;
    }
    return { all: orders.length, shipping, delivered };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (filter === 'all') return orders;
    if (filter === 'delivered') return orders.filter((o) => isDeliveredStatus(o.status));
    return orders.filter(
      (o) => !isDeliveredStatus(o.status) && !isCancelledStatus(o.status)
    );
  }, [orders, filter]);

  const FILTERS = useMemo(
    () => [
      { id: 'all', label: `Todos (${counts.all})` },
      { id: 'shipping', label: `En camino (${counts.shipping})` },
      { id: 'delivered', label: `Entregados (${counts.delivered})` },
    ],
    [counts]
  );

  const openOrderMenu = useCallback(
    (order) => {
      const shortId = String(order.id || '').slice(0, 8).toUpperCase();
      setModalConfig({
        title: `Orden #${shortId}`,
        message: 'Elige una acción para este pedido.',
        options: [
          {
            text: 'Ver detalles del envío',
            style: 'primary',
            onPress: () => {
              setModalConfig(null);
              navigation.navigate('OrderDetail', { order });
            },
          },
          {
            text: 'Devolver o cancelar',
            onPress: () => {
              setModalConfig(null);
              setRefundOrder(order);
            },
          },
          {
            text: 'Ayuda con este pedido',
            onPress: () => {
              setModalConfig(null);
              navigation.navigate('Support', { orderId: order.id });
            },
          },
          {
            text: 'Cerrar',
            style: 'cancel',
            onPress: () => setModalConfig(null),
          },
        ],
      });
    },
    [navigation]
  );

  const renderOrderCard = useCallback(
    ({ item: order }) => {
      const items = Array.isArray(order.items) ? order.items : [];
      const firstItem = items[0] || {};
      const shortId = String(order.id || '').slice(0, 8).toUpperCase() || 'SCH-000';
      const totalVal =
        order.total ??
        order.amount ??
        items.reduce((acc, it) => acc + (Number(it.price) || 0) * (it.quantity || 1), 0);
      const delivered = isDeliveredStatus(order.status);
      const cancelled = isCancelledStatus(order.status);
      const statusLabel = getStatusLabel(order.status);

      if (delivered) {
        return (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('OrderDetail', { order })}
          >
            <View style={styles.deliveredTopRow}>
              <View style={styles.deliveredLeft}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <Text style={styles.orderCode}>{`Orden #${shortId}`}</Text>
              </View>
              <View style={styles.deliveredPill}>
                <Text style={styles.deliveredPillText}>Entregado</Text>
              </View>
            </View>

            <View style={styles.deliveredBody}>
              {firstItem.image ? (
                <Image
                  source={{ uri: firstItem.image }}
                  style={styles.thumb56}
                  alt={firstItem.name || 'Producto entregado'}
                  accessibilityLabel={firstItem.name || 'Producto entregado'}
                />
              ) : (
                <View style={[styles.thumb56, styles.thumbPlaceholder]}>
                  <Ionicons name="cube-outline" size={22} color={colors.textMuted} />
                </View>
              )}

              <View style={styles.deliveredInfo}>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {firstItem.name || `Pedido de ${items.length || 1} artículo(s)`}
                </Text>
                <Text style={styles.itemMeta} numberOfLines={1}>
                  {[
                    firstItem.store || firstItem.vendorName || 'Tienda Schopy',
                    order.date || 'Entregado',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                <Text style={styles.deliveredPrice}>{fmtRD(totalVal)}</Text>
              </View>
            </View>

            <View style={styles.deliveredActions}>
              <TouchableOpacity
                style={styles.outlinePillBtn}
                onPress={() => navigation.navigate('MyReviews', { order })}
                activeOpacity={0.8}
              >
                <Ionicons name="star-outline" size={14} color={colors.text} />
                <Text style={styles.outlinePillText}>Calificar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.softPillBtn}
                onPress={() => navigation.navigate('OrderDetail', { order })}
                activeOpacity={0.8}
              >
                <Text style={styles.softPillText}>Ver detalles</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        );
      }

      const guideCode =
        order.trackingCode || `CE-809-${String(order.id || '000000').slice(0, 6).toUpperCase()}`;
      const carrierName = order.carrier || 'Caribe Express';
      const shippingObj = order.shipping || {};
      const addrLine =
        [
          shippingObj.address || shippingObj.street,
          shippingObj.city || shippingObj.provincia,
        ]
          .filter(Boolean)
          .join(', ') || 'Dirección de entrega en República Dominicana';

      return (
        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('OrderDetail', { order })}
        >
          <View style={styles.activeTopRow}>
            <View style={styles.carrierIconCircle}>
              <Ionicons
                name={cancelled ? 'close-circle-outline' : 'car-outline'}
                size={18}
                color={cancelled ? colors.danger : colors.primary}
              />
            </View>
            <View style={styles.carrierMetaCol}>
              <Text style={styles.carrierLine} numberOfLines={1}>
                {`${carrierName} · ${guideCode}`}
              </Text>
              <Text style={styles.orderMetaLine} numberOfLines={1}>
                {`Orden #${shortId}${order.date ? ` · ${order.date}` : ''}`}
              </Text>
            </View>
            <View style={[styles.statusPill, cancelled && styles.cancelledPill]}>
              <Text style={[styles.statusPillText, cancelled && styles.cancelledPillText]}>
                {statusLabel}
              </Text>
            </View>
          </View>

          {!cancelled && (
            <View style={styles.etaBanner}>
              <Ionicons name="time-outline" size={15} color={colors.success} />
              <Text style={styles.etaText} numberOfLines={1}>
                {order.etaText || 'Entrega estimada en 24–48 horas (RD)'}
              </Text>
            </View>
          )}

          <View style={styles.addressBox}>
            <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
            <Text style={styles.addressBoxText} numberOfLines={1}>
              {addrLine}
            </Text>
          </View>

          <View style={styles.previewRow}>
            <View style={styles.previewThumbs}>
              {items.slice(0, 3).map((it, idx) =>
                it.image ? (
                  <Image
                    key={`${it.id || idx}`}
                    source={{ uri: it.image }}
                    alt={it.name || 'Artículo del pedido'}
                    accessibilityLabel={it.name || 'Artículo del pedido'}
                    style={[styles.miniThumb, idx !== 0 && styles.miniThumbOverlap]}
                  />
                ) : (
                  <View
                    key={`${it.id || idx}`}
                    style={[
                      styles.miniThumb,
                      styles.thumbPlaceholder,
                      idx > 0 && styles.miniThumbOverlap,
                    ]}
                  >
                    <Ionicons name="cube-outline" size={16} color={colors.textMuted} />
                  </View>
                )
              )}
            </View>
            <View style={styles.previewInfo}>
              <Text style={styles.previewTitle} numberOfLines={1}>
                {firstItem.name || 'Artículo Schopy'}
              </Text>
              {items.length > 1 && (
                <Text style={styles.previewMore}>
                  {`+${items.length - 1} ${items.length - 1 === 1 ? 'artículo más' : 'artículos más'}`}
                </Text>
              )}
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('OrderDetail', { order })}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.viewLink}>Ver</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.activeFooter}>
            <View>
              <Text style={styles.totalLabel}>Total pagado</Text>
              <Text style={styles.totalValue}>{fmtRD(totalVal)}</Text>
            </View>

            <View style={styles.footerBtns}>
              <TouchableOpacity
                style={styles.moreBtn}
                onPress={() => openOrderMenu(order)}
                accessibilityLabel="Más opciones del pedido"
                activeOpacity={0.8}
              >
                <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryPillBtn}
                onPress={() => navigation.navigate('OrderDetail', { order })}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryPillText}>Ver detalles</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      );
    },
    [colors, navigation, openOrderMenu, styles]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header limpio sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Mis pedidos</Text>
          <Text style={styles.headerSub}>Seguimiento y compras recientes</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.helpPill}
            onPress={() => navigation.navigate('Support')}
            activeOpacity={0.8}
            accessibilityLabel="Centro de ayuda"
          >
            <Ionicons name="help-circle-outline" size={16} color={colors.primaryDark} />
            <Text style={styles.helpPillText}>Ayuda</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.8}
            accessibilityLabel="Notificaciones"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            {hasUnreadNotifications && <View style={styles.notifDot} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* 3 chips de filtro con conteo real */}
      <View style={styles.chipsRow}>
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setFilter(f.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {ordersLoading && orders.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderOrderCard}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 92 },
          ]}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (hasMoreOrders) loadMoreOrders();
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="cube-outline" size={30} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Sin pedidos en esta vista</Text>
              <Text style={styles.emptySub}>
                Cuando completes una compra verás aquí tu guía de seguimiento y detalles en RD.
              </Text>
              <TouchableOpacity
                style={styles.exploreBtn}
                onPress={() => navigation.navigate('Shopping')}
                activeOpacity={0.85}
              >
                <Text style={styles.exploreBtnText}>Explorar tienda</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <ConfirmModal
        visible={!!modalConfig}
        title={modalConfig?.title}
        message={modalConfig?.message}
        options={modalConfig?.options || []}
        onClose={() => setModalConfig(null)}
      />

      <RefundDecisionModal
        visible={!!refundOrder}
        onClose={() => setRefundOrder(null)}
        onReceived={() => {
          const target = refundOrder;
          setRefundOrder(null);
          navigation.navigate('ReturnRequestScreen', { order: target });
        }}
        onNotReceived={() => {
          const target = refundOrder;
          setRefundOrder(null);
          navigation.navigate('CancelRequestScreen', { order: target });
        }}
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
      paddingTop: 10,
      paddingBottom: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      gap: 12,
    },
    headerLeft: {
      flex: 1,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12.5,
      marginTop: 2,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    helpPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      minHeight: 36,
    },
    helpPillText: {
      color: colors.primaryDark,
      fontSize: 12.5,
      fontWeight: '700',
    },
    notifBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    notifDot: {
      position: 'absolute',
      top: 10,
      right: 11,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
    },
    chipsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 20,
      paddingVertical: 12,
      backgroundColor: colors.background,
    },
    chip: {
      paddingHorizontal: 14,
      minHeight: 34,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipActive: {
      backgroundColor: colors.text,
      borderColor: colors.text,
    },
    chipText: {
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    chipTextActive: {
      color: colors.surface,
      fontWeight: '700',
    },
    centerBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    listContent: {
      paddingHorizontal: 20,
      paddingTop: 4,
      gap: 14,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    },
    activeTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    carrierIconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    carrierMetaCol: {
      flex: 1,
      gap: 2,
    },
    carrierLine: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
    },
    orderMetaLine: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
    statusPill: {
      backgroundColor: colors.primarySoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    statusPillText: {
      color: colors.primaryDark,
      fontSize: 11,
      fontWeight: '700',
    },
    cancelledPill: {
      backgroundColor: colors.dangerSoft,
    },
    cancelledPillText: {
      color: colors.danger,
    },
    etaBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.successSoft,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    etaText: {
      flex: 1,
      color: colors.successStrong,
      fontSize: 12,
      fontWeight: '700',
    },
    addressBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.surfaceDim,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    addressBoxText: {
      flex: 1,
      color: colors.textSecondary,
      fontSize: 12,
    },
    previewRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    previewThumbs: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    miniThumb: {
      width: 44,
      height: 44,
      borderRadius: 10,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    miniThumbOverlap: {
      marginLeft: -10,
    },
    thumbPlaceholder: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    previewInfo: {
      flex: 1,
      gap: 2,
    },
    previewTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    previewMore: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
    viewLink: {
      color: colors.primary,
      fontSize: 12.5,
      fontWeight: '700',
    },
    activeFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 12,
      gap: 12,
    },
    totalLabel: {
      color: colors.textMuted,
      fontSize: 11,
    },
    totalValue: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '800',
    },
    footerBtns: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    moreBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryPillBtn: {
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 16,
      minHeight: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryPillText: {
      color: '#FFFFFF',
      fontSize: 12.5,
      fontWeight: '700',
    },

    deliveredTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    deliveredLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    orderCode: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
    },
    deliveredPill: {
      backgroundColor: colors.successSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    deliveredPillText: {
      color: colors.success,
      fontSize: 11,
      fontWeight: '700',
    },
    deliveredBody: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    thumb56: {
      width: 56,
      height: 56,
      borderRadius: 12,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    deliveredInfo: {
      flex: 1,
      gap: 3,
    },
    itemTitle: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '600',
    },
    itemMeta: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
    deliveredPrice: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '800',
    },
    deliveredActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 8,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 12,
    },
    outlinePillBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      minHeight: 36,
      backgroundColor: colors.surface,
    },
    outlinePillText: {
      color: colors.text,
      fontSize: 12.5,
      fontWeight: '600',
    },
    softPillBtn: {
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 14,
      minHeight: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    softPillText: {
      color: colors.primaryDark,
      fontSize: 12.5,
      fontWeight: '700',
    },

    emptyCard: {
      marginTop: 24,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: spacing.lg,
      alignItems: 'center',
      gap: 10,
    },
    emptyIconCircle: {
      width: 60,
      height: 60,
      borderRadius: 30,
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
    exploreBtn: {
      marginTop: 6,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 22,
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
    },
    exploreBtnText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },
  });

export default OrdersScreen;
