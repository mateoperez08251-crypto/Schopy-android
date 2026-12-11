import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Share,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useToast } from '../components/Toast';
import ProductCard from '../components/ProductCard';
import InvoiceModal from '../components/InvoiceModal';
import ReceiptModal from '../components/ReceiptModal';
import ConfirmModal from '../components/ConfirmModal';
import RefundDecisionModal from '../components/RefundDecisionModal';
import { projectOrderLifecycle } from '../domain/orderLifecycle';

const fmtRD = (value) =>
  `RD$ ${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const TIMELINE_STEPS = [
  {
    title: 'Pedido confirmado',
    sub: 'Verificado y asignado en tienda',
  },
  {
    title: 'Empaquetado en almacén',
    sub: 'Listo para recolección en RD',
  },
  {
    title: 'En tránsito con empresa asignada',
    sub: 'En ruta hacia tu provincia',
  },
  {
    title: 'Entregado en destino',
    sub: 'Paquete recibido correctamente',
  },
];

const PAYMENT_LABELS = {
  card: 'Tarjeta de Crédito / Débito',
  transfer: 'Transferencia BHD / Popular',
  toke: 'Pago con Toke',
  azul: 'Azul del Popular',
  cash: 'Pago contra Entrega',
};

const OrderDetailScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const orders = useStore((s) => s.orders);
  const products = useStore((s) => s.products);
  const storeAddress = useStore((s) => s.address);

  const paramOrder = route.params?.order;
  const paramOrderId = route.params?.orderId || paramOrder?.id;

  const order = useMemo(() => {
    const found = paramOrderId
      ? orders.find((o) => String(o.id) === String(paramOrderId))
      : null;
    if (found) return found;
    if (paramOrder) return paramOrder;
    return {
      id: 'SCH-0000',
      status: 'pending',
      date: 'Reciente',
      items: [],
      subtotal: 0,
      discount: 0,
      shippingCost: 0,
      taxes: 0,
      total: 0,
      shipping: storeAddress || {},
    };
  }, [orders, paramOrder, paramOrderId, storeAddress]);

  const [trackingVisible, setTrackingVisible] = useState(false);
  const [invoiceVisible, setInvoiceVisible] = useState(false);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [modalConfig, setModalConfig] = useState(null);
  const [refundModalVisible, setRefundModalVisible] = useState(false);

  const items = useMemo(() => (Array.isArray(order.items) ? order.items : []), [order.items]);
  const projection = useMemo(() => projectOrderLifecycle(order), [order]);
  const shortId = projection.shortId;
  const guideCode = projection.trackingDisplay;
  const carrierName = projection.carrierName;
  const activeStep = projection.stepIndex ?? 0;
  const isCancelled = projection.isCancelled || projection.isRefunded;

  const subtotal = useMemo(() => {
    if (order.subtotal != null) return Number(order.subtotal) || 0;
    return items.reduce((acc, it) => acc + (Number(it.price) || 0) * (it.quantity || 1), 0);
  }, [order.subtotal, items]);

  const discount = Number(order.discount || 0);
  const shippingCost = Number(order.shippingCost ?? order.shippingFee ?? 0);
  const taxes = Number(order.taxes || 0);
  const totalVal = Number(order.total ?? order.amount ?? Math.max(0, subtotal - discount + shippingCost + taxes));

  const shippingObj = order.shipping || storeAddress || {};
  const addressLine =
    [
      shippingObj.address || shippingObj.street,
      shippingObj.sector || shippingObj.neighborhood,
      shippingObj.city || shippingObj.provincia,
    ]
      .filter(Boolean)
      .join(', ') || 'Dirección de entrega en República Dominicana';

  const recipientLine =
    [shippingObj.recipient || shippingObj.fullName, shippingObj.phone]
      .filter(Boolean)
      .join(' · ') || 'Destinatario y teléfono de entrega';

  const recommendedProducts = useMemo(() => {
    const orderItemIds = new Set(items.map((it) => String(it.id)));
    const filtered = products.filter((p) => !orderItemIds.has(String(p.id)));
    return (filtered.length >= 2 ? filtered : products).slice(0, 4);
  }, [products, items]);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({
        message: `Seguimiento Schopy · Orden #${shortId} · Guía ${carrierName}: ${guideCode}`,
      });
    } catch {
      showToast('No se pudo compartir la orden', 'error');
    }
  }, [shortId, carrierName, guideCode, showToast]);

  const handleCopyGuide = useCallback(() => {
    showToast(`Guía ${guideCode} (${carrierName})`, 'info');
    setTrackingVisible(true);
  }, [guideCode, carrierName, showToast]);

  const handleCancelPress = useCallback(() => {
    setModalConfig({
      title: `Cancelar orden #${shortId}`,
      message: '¿Deseas iniciar la cancelación de este pedido?',
      options: [
        {
          text: 'Sí, solicitar cancelación',
          style: 'destructive',
          onPress: () => {
            setModalConfig(null);
            navigation.navigate('CancelRequestScreen', { order });
          },
        },
        {
          text: 'Volver',
          style: 'cancel',
          onPress: () => setModalConfig(null),
        },
      ],
    });
  }, [navigation, order, shortId]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* 0. Header limpio sin logo */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.roundHeaderBtn}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Volver"
          activeOpacity={0.8}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Detalles del envío
          </Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {`Orden #${shortId}${order.date ? ` · ${order.date}` : ''}`}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.sharePillBtn}
          onPress={handleShare}
          activeOpacity={0.8}
          accessibilityLabel="Compartir seguimiento"
        >
          <Ionicons name="share-outline" size={15} color={colors.primaryDark} />
          <Text style={styles.sharePillText}>Compartir</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 16 },
        ]}
      >
        {/* 1. Tracking card + Timeline 4 pasos + Dirección */}
        <View style={styles.sectionCard}>
          <View style={styles.carrierHeaderRow}>
            <View style={styles.carrierLeft}>
              <View style={styles.carrierCircle}>
                <Ionicons
                  name={isCancelled ? 'close-circle-outline' : 'car-outline'}
                  size={18}
                  color={isCancelled ? colors.danger : colors.primary}
                />
              </View>
              <View style={styles.carrierTextCol}>
                <Text style={styles.carrierTitle}>{carrierName}</Text>
                <Text style={styles.carrierSub}>Seguimiento local verificado</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.guidePill}
              onPress={handleCopyGuide}
              activeOpacity={0.8}
              accessibilityLabel={`Guía ${guideCode}`}
            >
              <Text style={styles.guidePillText}>{guideCode}</Text>
              <Ionicons name="copy-outline" size={13} color={colors.primaryDark} />
            </TouchableOpacity>
          </View>

          {!isCancelled && (
            <View style={styles.etaBox}>
              <Ionicons name="time-outline" size={16} color={colors.success} />
              <Text style={styles.etaText}>
                {projection.etaLabel}
              </Text>
            </View>
          )}
          {projection.postSaleBadge ? (
            <View style={[styles.etaBox, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="information-circle-outline" size={16} color={colors.primaryDark} />
              <Text style={[styles.etaText, { color: colors.primaryDark }]}>
                {projection.postSaleBadge}
              </Text>
            </View>
          ) : null}

          <View style={styles.timelineWrap}>
            {TIMELINE_STEPS.map((step, index) => {
              const reached = !isCancelled && index <= activeStep;
              const isLast = index === TIMELINE_STEPS.length - 1;
              return (
                <View key={step.title} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View style={[styles.dot, reached && styles.dotActive]} />
                    {!isLast && (
                      <View
                        style={[
                          styles.line,
                          !isCancelled && index < activeStep && styles.lineActive,
                        ]}
                      />
                    )}
                  </View>
                  <View style={[styles.stepBody, !isLast && styles.stepBodySpaced]}>
                    <Text style={[styles.stepTitle, reached && styles.stepTitleActive]}>
                      {step.title}
                    </Text>
                    <Text style={styles.stepSub}>{step.sub}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.addressBox}>
            <View style={styles.addressHeader}>
              <Ionicons name="location-outline" size={15} color={colors.primary} />
              <Text style={styles.addressTitle}>Dirección de entrega</Text>
            </View>
            <Text style={styles.addressLine}>{addressLine}</Text>
            <Text style={styles.recipientLine}>{recipientLine}</Text>
          </View>
        </View>

        {/* 2. Artículos del pedido */}
        <View style={styles.sectionCard}>
          <Text style={styles.cardHeading}>
            {`Artículos del pedido (${items.length})`}
          </Text>

          {items.length === 0 ? (
            <Text style={styles.emptyItemsText}>
              Sin artículos registrados en esta orden.
            </Text>
          ) : (
            <View style={styles.itemsList}>
              {items.map((it, idx) => {
                const qty = it.quantity || 1;
                const lineTotal = (Number(it.price) || 0) * qty;
                const meta = [
                  it.color || null,
                  it.size || null,
                  `Cant: ${qty}`,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <View
                    key={`${it.id || idx}-${it.size || ''}`}
                    style={[styles.itemCardRow, idx > 0 && styles.itemDivider]}
                  >
                    {it.image ? (
                      <Image
                        source={{ uri: it.image }}
                        style={styles.itemThumb56}
                        alt={it.name || 'Artículo del pedido'}
                        accessibilityLabel={it.name || 'Artículo del pedido'}
                      />
                    ) : (
                      <View style={[styles.itemThumb56, styles.thumbFallback]}>
                        <Ionicons name="cube-outline" size={22} color={colors.textMuted} />
                      </View>
                    )}

                    <View style={styles.itemInfoCol}>
                      <Text style={styles.itemName} numberOfLines={2}>
                        {it.name || 'Artículo Schopy'}
                      </Text>
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        {meta}
                      </Text>
                      <Text style={styles.itemPrice}>{fmtRD(lineTotal)}</Text>
                    </View>

                    <View style={styles.itemBtnCol}>
                      {it.id ? (
                        <TouchableOpacity
                          style={styles.miniSoftBtn}
                          onPress={() => navigation.push('Detail', { id: it.id })}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.miniSoftBtnText}>Ver</Text>
                        </TouchableOpacity>
                      ) : null}
                      {projection.canReturn ? (
                        <TouchableOpacity
                          style={styles.miniOutlineBtn}
                          onPress={() => navigation.navigate('ReturnRequestScreen', { order })}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.miniOutlineBtnText}>Devolver</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* 3. Resumen de pago + Acciones */}
        <View style={styles.sectionCard}>
          <Text style={styles.cardHeading}>Resumen de pago</Text>

          <View style={styles.summaryRows}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryKey}>Subtotal</Text>
              <Text style={styles.summaryVal}>{fmtRD(subtotal)}</Text>
            </View>

            {discount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Cupón / Descuento</Text>
                <Text style={styles.summaryGreen}>{`- ${fmtRD(discount)}`}</Text>
              </View>
            )}

            <View style={styles.summaryRow}>
              <Text style={styles.summaryKey}>Envío</Text>
              <Text style={shippingCost === 0 ? styles.summaryGreen : styles.summaryVal}>
                {shippingCost === 0 ? 'Gratis' : fmtRD(shippingCost)}
              </Text>
            </View>

            {taxes > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>ITBIS</Text>
                <Text style={styles.summaryVal}>{fmtRD(taxes)}</Text>
              </View>
            )}

            <View style={styles.summaryRow}>
              <Text style={styles.summaryKey}>Estado de pago</Text>
              <Text style={styles.summaryVal}>{projection.paymentLabel}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryKey}>Método de pago</Text>
              <Text style={styles.summaryVal}>
                {PAYMENT_LABELS[order.payMethod] || order.payMethod || 'Verificado RD$'}
              </Text>
            </View>
          </View>

          <View style={styles.totalDivider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalKey}>{projection.totalLabel}</Text>
            <Text style={styles.totalAmount}>{fmtRD(totalVal)}</Text>
          </View>

          <View style={styles.actionPillsGrid}>
            {projection.canCancel && (
              <TouchableOpacity
                style={styles.actionPillOutline}
                onPress={handleCancelPress}
                activeOpacity={0.8}
              >
                <Text style={styles.actionPillOutlineText}>Cancelar pedido</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.actionPillSoft}
              onPress={() => setInvoiceVisible(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="document-text-outline" size={14} color={colors.primaryDark} />
              <Text style={styles.actionPillSoftText}>Ver factura</Text>
            </TouchableOpacity>

            {projection.canReturn && (
              <TouchableOpacity
                style={styles.actionPillOutline}
                onPress={() => navigation.navigate('ReturnRequestScreen', { order })}
                activeOpacity={0.8}
              >
                <Text style={styles.actionPillOutlineText}>Devolver</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.actionPillOutline}
              onPress={() => navigation.navigate('Support', { orderId: order.id })}
              activeOpacity={0.8}
            >
              <Ionicons name="help-circle-outline" size={14} color={colors.text} />
              <Text style={styles.actionPillOutlineText}>Ayuda</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 4. Políticas del envío y garantía */}
        <View style={styles.policiesCard}>
          <View style={styles.policiesHeader}>
            <Text style={styles.policiesTitle}>Políticas del envío y garantía</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Terms')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.readMoreLink}>Leer más</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bulletRow}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
            <Text style={styles.bulletText}>
              Protección al comprador: pago retenido hasta confirmar entrega.
            </Text>
          </View>
          <View style={styles.bulletRow}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
            <Text style={styles.bulletText}>
              {`Devoluciones locales en República Dominicana dentro de ${projection.returnWindowDays} días.`}
            </Text>
          </View>
          <View style={styles.bulletRow}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
            <Text style={styles.bulletText}>
              Seguimiento verificado con empresas de envío registradas asignadas automáticamente.
            </Text>
          </View>
        </View>

        {/* 5. Productos interesantes (borde a borde, 2 columnas, gap: 0) */}
        {recommendedProducts.length > 0 && (
          <View style={styles.recoSection}>
            <Text style={styles.recoTitle}>Productos interesantes</Text>
            <View style={styles.edgeGrid}>
              {recommendedProducts.map((p) => (
                <View key={p.id} style={styles.edgeCell}>
                  <ProductCard
                    product={p}
                    edgeToEdge={true}
                    onPress={() => navigation.push('Detail', { id: p.id })}
                  />
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Modales conservados */}
      <Modal
        transparent
        animationType="slide"
        visible={trackingVisible}
        onRequestClose={() => setTrackingVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.trackingModal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{carrierName}</Text>
                <Text style={styles.modalSub}>{`Guía ${guideCode}`}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setTrackingVisible(false)}
                accessibilityLabel="Cerrar seguimiento"
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.timelineWrap}>
              {TIMELINE_STEPS.map((step, index) => {
                const reached = !isCancelled && index <= activeStep;
                const isLast = index === TIMELINE_STEPS.length - 1;
                return (
                  <View key={step.title} style={styles.timelineRow}>
                    <View style={styles.timelineRail}>
                      <View style={[styles.dot, reached && styles.dotActive]} />
                      {!isLast && (
                        <View
                          style={[
                            styles.line,
                            !isCancelled && index < activeStep && styles.lineActive,
                          ]}
                        />
                      )}
                    </View>
                    <View style={[styles.stepBody, !isLast && styles.stepBodySpaced]}>
                      <Text style={[styles.stepTitle, reached && styles.stepTitleActive]}>
                        {step.title}
                      </Text>
                      <Text style={styles.stepSub}>{step.sub}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.closeModalBtn}
              onPress={() => setTrackingVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.closeModalText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <InvoiceModal
        visible={invoiceVisible}
        onClose={() => setInvoiceVisible(false)}
        order={order}
      />

      <ReceiptModal
        visible={receiptVisible}
        onClose={() => setReceiptVisible(false)}
        order={order}
      />

      <ConfirmModal
        visible={!!modalConfig}
        title={modalConfig?.title}
        message={modalConfig?.message}
        options={modalConfig?.options || []}
        onClose={() => setModalConfig(null)}
      />

      <RefundDecisionModal
        visible={refundModalVisible}
        onClose={() => setRefundModalVisible(false)}
        onReceived={() => {
          setRefundModalVisible(false);
          navigation.navigate('ReturnRequestScreen', { order });
        }}
        onNotReceived={() => {
          setRefundModalVisible(false);
          navigation.navigate('CancelRequestScreen', { order });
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
      paddingVertical: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      gap: 12,
    },
    roundHeaderBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerCenter: {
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
    sharePillBtn: {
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
    sharePillText: {
      color: colors.primaryDark,
      fontSize: 12,
      fontWeight: '700',
    },
    scrollContent: {
      paddingTop: 14,
      gap: 14,
    },
    sectionCard: {
      marginHorizontal: 20,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
    },
    carrierHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    carrierLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    carrierCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    carrierTextCol: {
      flex: 1,
    },
    carrierTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    carrierSub: {
      color: colors.textMuted,
      fontSize: 11.5,
      marginTop: 1,
    },
    guidePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    guidePillText: {
      color: colors.primaryDark,
      fontSize: 11.5,
      fontWeight: '700',
    },
    etaBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.successSoft,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    etaText: {
      flex: 1,
      color: colors.successStrong,
      fontSize: 12.5,
      fontWeight: '700',
    },
    timelineWrap: {
      paddingTop: 4,
    },
    timelineRow: {
      flexDirection: 'row',
      gap: 12,
    },
    timelineRail: {
      width: 16,
      alignItems: 'center',
    },
    dot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: colors.borderStrong,
      marginTop: 3,
    },
    dotActive: {
      backgroundColor: colors.primary,
    },
    line: {
      width: 2,
      flex: 1,
      minHeight: 22,
      backgroundColor: colors.border,
      marginVertical: 3,
    },
    lineActive: {
      backgroundColor: colors.primary,
    },
    stepBody: {
      flex: 1,
    },
    stepBodySpaced: {
      paddingBottom: 14,
    },
    stepTitle: {
      color: colors.textMuted,
      fontSize: 13.5,
      fontWeight: '700',
    },
    stepTitleActive: {
      color: colors.text,
    },
    stepSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 2,
    },
    addressBox: {
      backgroundColor: colors.surfaceDim,
      borderRadius: 14,
      padding: 12,
      gap: 4,
    },
    addressHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    addressTitle: {
      color: colors.text,
      fontSize: 12.5,
      fontWeight: '700',
    },
    addressLine: {
      color: colors.textSecondary,
      fontSize: 12.5,
      lineHeight: 18,
    },
    recipientLine: {
      color: colors.textMuted,
      fontSize: 11.5,
    },

    cardHeading: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    emptyItemsText: {
      color: colors.textMuted,
      fontSize: 13,
    },
    itemsList: {
      gap: 12,
    },
    itemCardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    itemDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 12,
    },
    itemThumb56: {
      width: 56,
      height: 56,
      borderRadius: 12,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    thumbFallback: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    itemInfoCol: {
      flex: 1,
      gap: 3,
    },
    itemName: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '600',
    },
    itemMeta: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
    itemPrice: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
    },
    itemBtnCol: {
      gap: 6,
      alignItems: 'flex-end',
    },
    miniSoftBtn: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    miniSoftBtnText: {
      color: colors.primaryDark,
      fontSize: 11.5,
      fontWeight: '700',
    },
    miniOutlineBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    miniOutlineBtnText: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '600',
    },

    summaryRows: {
      gap: 8,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    summaryKey: {
      color: colors.textSecondary,
      fontSize: 13,
    },
    summaryVal: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    summaryGreen: {
      color: colors.success,
      fontSize: 13,
      fontWeight: '700',
    },
    totalDivider: {
      height: 1,
      backgroundColor: colors.borderLight,
    },
    totalRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    totalKey: {
      color: colors.text,
      fontSize: 14.5,
      fontWeight: '700',
    },
    totalAmount: {
      color: colors.primary,
      fontSize: 17,
      fontWeight: '800',
    },
    actionPillsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      paddingTop: 4,
    },
    actionPillOutline: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
      minHeight: 34,
    },
    actionPillOutlineText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '600',
    },
    actionPillSoft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 12,
      minHeight: 34,
    },
    actionPillSoftText: {
      color: colors.primaryDark,
      fontSize: 12,
      fontWeight: '700',
    },

    policiesCard: {
      marginHorizontal: 20,
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 10,
    },
    policiesHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    policiesTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    readMoreLink: {
      color: colors.primary,
      fontSize: 12.5,
      fontWeight: '700',
    },
    bulletRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    bulletText: {
      flex: 1,
      color: colors.textSecondary,
      fontSize: 12.5,
      lineHeight: 18,
    },

    recoSection: {
      marginTop: 6,
    },
    recoTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      paddingHorizontal: 20,
      marginBottom: 10,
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

    modalOverlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      padding: 20,
    },
    trackingModal: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      padding: 20,
      gap: 14,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    modalTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '700',
    },
    modalSub: {
      color: colors.textMuted,
      fontSize: 12.5,
      marginTop: 2,
    },
    closeModalBtn: {
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeModalText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
  });

export default OrderDetailScreen;
