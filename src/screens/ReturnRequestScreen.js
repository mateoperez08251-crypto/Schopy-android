import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';
import { validateMediaAsset } from '../utils/validators';
import { sanitize, logSecurityEvent, SecurityEventType } from '../middleware/security';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';
import { projectOrderLifecycle } from '../domain/orderLifecycle';
import { getAppAfterSalesService } from '../adapters/firebaseAfterSalesAdapter';

const QUICK_REASONS = [
  'Producto dañado',
  'Talla incorrecta',
  'Llegó incompleto',
  'Diferente a fotos',
  'Cambié de opinión',
];

const fmtRD = (value) =>
  `RD$ ${Number(value || 0).toLocaleString('en-US', {
    maximumFractionDigits: 0,
  })}`;

const ReturnRequestScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const orders = useStore((s) => s.orders || []);

  const rawParamOrder =
    route.params?.order && typeof route.params.order === 'object'
      ? route.params.order
      : null;

  const activeOrder = useMemo(() => {
    if (rawParamOrder) {
      const targetId = sanitizeRouteId(rawParamOrder.id) || rawParamOrder.id;
      const live = targetId
        ? orders.find((o) => String(o.id) === String(targetId))
        : null;
      const base = live || rawParamOrder;
      return {
        ...base,
        id: sanitizeRouteId(base.id) || base.id,
        title: sanitizeRouteText(base.title, 120),
      };
    }
    return orders.find((o) => projectOrderLifecycle(o).canReturn) || orders[0] || null;
  }, [rawParamOrder, orders]);

  const lifecycle = useMemo(
    () => projectOrderLifecycle(activeOrder || {}),
    [activeOrder]
  );

  const items = useMemo(() => {
    if (Array.isArray(activeOrder?.items) && activeOrder.items.length > 0) {
      return activeOrder.items;
    }
    if (activeOrder?.title) {
      return [
        {
          id: activeOrder.id || 'item_1',
          name: activeOrder.title,
          quantity: activeOrder.qty || 1,
          price: activeOrder.total || 0,
          image: activeOrder.image || null,
        },
      ];
    }
    return [];
  }, [activeOrder]);

  const [viewMode, setViewMode] = useState('form'); // 'form' | 'success' | 'canceled'
  const [selectedIds, setSelectedIds] = useState(() => {
    const firstKey = String(items[0]?.id || items[0]?.productId || '');
    return firstKey ? { [firstKey]: true } : {};
  });
  const [selectedChip, setSelectedChip] = useState('');
  const [description, setDescription] = useState('');
  const [hasOriginalPack, setHasOriginalPack] = useState(true);
  const [hasTags, setHasTags] = useState(true);
  const [mediaFiles, setMediaFiles] = useState([]); // { id, uri, kind: 'image' | 'video' }
  const [refundMethod, setRefundMethod] = useState('original_payment'); // 'original_payment' | 'store_credit'
  const [pickupMethod, setPickupMethod] = useState('pickup'); // 'pickup' | 'branch'
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [returnRef, setReturnRef] = useState('');
  const [submittedRefund, setSubmittedRefund] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const firstKey = String(items[0]?.id || items[0]?.productId || '');
    if (firstKey && Object.keys(selectedIds).length === 0) {
      setSelectedIds({ [firstKey]: true });
    }
  }, [items, selectedIds]);

  const shortOrderId = lifecycle.shortId;

  const selectedCount = useMemo(
    () =>
      items.filter((it) => {
        const key = String(it?.id || it?.productId || '');
        return key && selectedIds[key];
      }).length,
    [items, selectedIds]
  );

  const estimatedRefund = useMemo(() => {
    if (items.length === 0) return Number(activeOrder?.total || 0);
    return items.reduce((sum, it) => {
      const key = String(it?.id || it?.productId || '');
      if (!key || !selectedIds[key]) return sum;
      const unit = Number(it.price || 0);
      const qty = Number(it.quantity || it.qty || 1);
      return sum + unit * qty;
    }, 0);
  }, [items, selectedIds, activeOrder?.total]);

  const toggleItemSelection = useCallback((id) => {
    const key = String(id);
    setSelectedIds((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handlePickMedia = useCallback(
    async (kind) => {
      if (mediaFiles.length >= 6) {
        showToast('Máximo 6 archivos de evidencia', 'info');
        return;
      }
      try {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            'Permiso denegado',
            'Se requiere acceso a la galería para adjuntar evidencia.'
          );
          return;
        }
        const isVideo = kind === 'video';
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: isVideo
            ? ImagePicker.MediaTypeOptions.Videos
            : ImagePicker.MediaTypeOptions.Images,
          allowsEditing: !isVideo,
          quality: 0.8,
        });
        if (!res.canceled && res.assets?.[0]) {
          const asset = res.assets[0];
          const check = validateMediaAsset(asset, { allowVideo: isVideo });
          if (!check.ok) {
            logSecurityEvent(SecurityEventType.INVALID_UPLOAD, {
              screen: 'ReturnRequest',
              reason: check.error,
            });
            Alert.alert('Archivo no permitido', check.error);
            return;
          }
          setMediaFiles((prev) => [
            ...prev,
            { id: `m_${Date.now()}_${prev.length}`, uri: asset.uri, kind },
          ]);
        }
      } catch {
        showToast('No se pudo abrir la galería', 'error');
      }
    },
    [mediaFiles.length, showToast]
  );

  const handleRemoveMedia = useCallback((id) => {
    setMediaFiles((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    if (!activeOrder?.id || !lifecycle.canReturn) {
      showToast('Este pedido no está disponible para devolución', 'error');
      return;
    }
    if (items.length > 0 && selectedCount === 0) {
      showToast('Selecciona al menos un producto', 'error');
      return;
    }
    const cleanDesc = sanitize(description, 500);
    if (!selectedChip && cleanDesc.length === 0) {
      showToast('Selecciona un motivo o describe el problema', 'error');
      return;
    }

    const selectedItems = items
      .filter((it) => {
        const key = String(it?.id || it?.productId || '');
        return key && selectedIds[key];
      })
      .map((it) => ({
        id: String(it.id || it.productId || ''),
        productId: String(it.productId || it.id || ''),
        quantity: Number(it.quantity || it.qty || 1),
      }));

    setSubmitting(true);
    try {
      const result = await getAppAfterSalesService().submitReturn({
        order: activeOrder,
        selectedItems,
        reason: selectedChip || cleanDesc,
        description: cleanDesc,
        hasOriginalPack,
        hasTags,
        refundMethod,
        pickupMethod,
        mediaFiles,
      });

      if (!result?.ok) {
        showToast(result?.error || 'No se pudo enviar tu solicitud de devolución', 'error');
        return;
      }

      setReturnRef(result.returnId || '');
      if (result.estimatedRefund != null) {
        setSubmittedRefund(result.estimatedRefund);
      }
      setViewMode('success');
      showToast('Devolución registrada correctamente', 'success');
    } finally {
      setSubmitting(false);
    }
  }, [
    submitting,
    activeOrder,
    lifecycle.canReturn,
    items,
    selectedCount,
    selectedIds,
    description,
    selectedChip,
    hasOriginalPack,
    hasTags,
    refundMethod,
    pickupMethod,
    mediaFiles,
    showToast,
  ]);

  const handleConfirmCancelAll = useCallback(() => {
    setCancelModalVisible(false);
    setSelectedChip('');
    setDescription('');
    setMediaFiles([]);
    setViewMode('canceled');
  }, []);

  const handleRestart = useCallback(() => {
    setViewMode('form');
  }, []);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Modal Header limpio sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Cerrar devolución"
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Solicitar devolución
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {`Garantía Schopy · ${lifecycle.returnWindowDays} días sin costo`}
            </Text>
          </View>
        </View>

        <View style={styles.protectedPill}>
          <Ionicons name="shield-checkmark" size={14} color={colors.success} />
          <Text style={styles.protectedText}>Protegido</Text>
        </View>
      </View>

      {viewMode === 'success' ? (
        <ScrollView contentContainerStyle={styles.stateContainer}>
          <View style={styles.stateCard}>
            <View style={styles.successCircle}>
              <Ionicons name="checkmark-circle" size={32} color={colors.success} />
            </View>
            <Text style={styles.stateTitle}>
              {returnRef ? `Devolución registrada #${returnRef}` : 'Devolución registrada'}
            </Text>
            <Text style={styles.stateBody}>
              Recibimos tu descripción y evidencia. Te enviaremos la confirmación y guía de recolección cuando sea revisada.
            </Text>
            <View style={styles.refundSummaryRow}>
              <Text style={styles.refundSummaryKey}>Reembolso estimado</Text>
              <Text style={styles.refundSummaryVal}>
                {fmtRD(submittedRefund ?? estimatedRefund)}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.statePrimaryBtn}
              onPress={() => navigation.navigate('Tabs', { screen: 'Orders' })}
              activeOpacity={0.85}
            >
              <Text style={styles.statePrimaryText}>Ver en Mis pedidos</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : viewMode === 'canceled' ? (
        <ScrollView contentContainerStyle={styles.stateContainer}>
          <View style={styles.stateCard}>
            <View style={styles.cancelCircle}>
              <Ionicons name="close-circle-outline" size={30} color={colors.textMuted} />
            </View>
            <Text style={styles.stateTitle}>Solicitud cancelada</Text>
            <Text style={styles.stateBody}>
              Cancelaste la devolución por completo y descartamos la descripción y archivos cargados.
            </Text>
            <View style={styles.stateBtnsRow}>
              <TouchableOpacity
                style={styles.stateOutlineBtn}
                onPress={handleRestart}
                activeOpacity={0.8}
              >
                <Text style={styles.stateOutlineText}>Iniciar otra vez</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.statePrimaryBtnFlex}
                onPress={() => navigation.goBack()}
                activeOpacity={0.85}
              >
                <Text style={styles.statePrimaryText}>Volver al perfil</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      ) : !activeOrder || !lifecycle.canReturn ? (
        <ScrollView contentContainerStyle={styles.stateContainer}>
          <View style={styles.stateCard}>
            <View style={styles.cancelCircle}>
              <Ionicons name="information-circle-outline" size={30} color={colors.textMuted} />
            </View>
            <Text style={styles.stateTitle}>
              {!activeOrder
                ? 'Sin pedido seleccionado'
                : lifecycle.hasOpenReturn
                ? lifecycle.postSaleBadge || 'Devolución ya registrada'
                : 'Pedido no elegible para devolución'}
            </Text>
            <Text style={styles.stateBody}>
              {!activeOrder
                ? 'Selecciona un pedido entregado desde Mis pedidos para iniciar una devolución.'
                : lifecycle.hasOpenReturn
                ? 'Ya existe una solicitud de devolución activa para este pedido.'
                : !lifecycle.isDelivered
                ? `Solo los pedidos entregados pueden solicitar devolución (estado actual: ${lifecycle.statusLabel}).`
                : !lifecycle.withinReturnWindow
                ? `El plazo de ${lifecycle.returnWindowDays} días desde la entrega ya expiró para este pedido.`
                : 'Este pedido ya fue reembolsado.'}
            </Text>
            <TouchableOpacity
              style={styles.statePrimaryBtn}
              onPress={() => navigation.navigate('Tabs', { screen: 'Orders' })}
              activeOpacity={0.85}
            >
              <Text style={styles.statePrimaryText}>Ver en Mis pedidos</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.content,
              { paddingBottom: Math.max(insets.bottom, 16) + 96 },
            ]}
          >
            {/* Paso 1: Productos a devolver */}
            <View style={styles.card}>
              <View style={styles.stepHeaderRow}>
                <View style={styles.stepTitleCol}>
                  <Text style={styles.stepOverline}>
                    {activeOrder ? `Paso 1 · Pedido #${shortOrderId}` : 'Paso 1 · Selección'}
                  </Text>
                  <Text style={styles.stepTitle}>Productos a devolver</Text>
                </View>
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>
                    {`${selectedCount} seleccionado${selectedCount === 1 ? '' : 's'}`}
                  </Text>
                </View>
              </View>

              {items.length === 0 ? (
                <Text style={styles.emptyItemsHint}>
                  No hay artículos cargados. Selecciona un pedido desde Mis pedidos o describe tu caso abajo.
                </Text>
              ) : (
                items.map((it) => {
                  const key = String(it?.id || it?.productId || '');
                  const checked = Boolean(key && selectedIds[key]);
                  const imgUri = it.image || it.imageUrl;
                  const meta = [
                    it.store || it.vendorName,
                    it.size ? `Talla ${it.size}` : null,
                    it.color,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <TouchableOpacity
                      key={key || String(it.name || it.title)}
                      style={[styles.itemSelectRow, checked && styles.itemSelectRowActive]}
                      onPress={() => key && toggleItemSelection(key)}
                      activeOpacity={0.85}
                    >
                      <Ionicons
                        name={checked ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={checked ? colors.primary : colors.textMuted}
                      />
                      {imgUri ? (
                        <Image
                          source={{ uri: imgUri }}
                          alt={it.name || 'Producto a devolver'}
                          accessibilityLabel={it.name || 'Producto a devolver'}
                          style={styles.thumb56}
                        />
                      ) : (
                        <View style={styles.thumbFallback}>
                          <Ionicons name="cube-outline" size={22} color={colors.textMuted} />
                        </View>
                      )}
                      <View style={styles.itemTextCol}>
                        <Text style={styles.itemName} numberOfLines={1}>
                          {it.name || 'Producto Schopy'}
                        </Text>
                        {meta ? (
                          <Text style={styles.itemMeta} numberOfLines={1}>
                            {meta}
                          </Text>
                        ) : null}
                        <Text style={styles.itemPrice}>
                          {fmtRD((Number(it.price) || 0) * (it.quantity || it.qty || 1))}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>

            {/* Paso 2: Motivo y descripción */}
            <View style={styles.card}>
              <View style={styles.stepTitleCol}>
                <Text style={styles.stepOverline}>Paso 2 · Motivo y detalle</Text>
                <Text style={styles.stepTitle}>Cuéntanos qué ocurrió</Text>
              </View>

              <View style={styles.chipsWrap}>
                {QUICK_REASONS.map((chip) => {
                  const active = selectedChip === chip;
                  return (
                    <TouchableOpacity
                      key={chip}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() =>
                        setSelectedChip((prev) => (prev === chip ? '' : chip))
                      }
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {chip}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.descHeader}>
                <Text style={styles.fieldLabel}>Descripción completa del problema</Text>
                <Text style={styles.charCounter}>{`${description.length} / 500`}</Text>
              </View>

              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Describe el defecto, pieza faltante o diferencia con lo que pediste..."
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={500}
                textAlignVertical="top"
                style={styles.descInput}
              />

              <View style={styles.conditionsRow}>
                <TouchableOpacity
                  style={styles.condTile}
                  onPress={() => setHasOriginalPack((v) => !v)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={hasOriginalPack ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={hasOriginalPack ? colors.primary : colors.textMuted}
                  />
                  <Text style={styles.condText}>Empaque original</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.condTile}
                  onPress={() => setHasTags((v) => !v)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={hasTags ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={hasTags ? colors.primary : colors.textMuted}
                  />
                  <Text style={styles.condText}>Con etiquetas</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Paso 3: Evidencia */}
            <View style={styles.card}>
              <View style={styles.stepHeaderRow}>
                <View style={styles.stepTitleCol}>
                  <Text style={styles.stepOverline}>Paso 3 · Evidencia</Text>
                  <Text style={styles.stepTitle}>Adjunta fotos y videos</Text>
                </View>
                <Text style={styles.mediaCount}>
                  {`${mediaFiles.length} / 6 archivos`}
                </Text>
              </View>

              <Text style={styles.evidenceSub}>
                Sube fotos claras del daño o etiqueta para acelerar la aprobación.
              </Text>

              <View style={styles.uploadRow}>
                <TouchableOpacity
                  style={styles.uploadPhotoTile}
                  onPress={() => handlePickMedia('image')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera-outline" size={22} color={colors.primary} />
                  <Text style={styles.uploadPhotoText}>Agregar fotos</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.uploadVideoTile}
                  onPress={() => handlePickMedia('video')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="videocam-outline" size={22} color={colors.text} />
                  <Text style={styles.uploadVideoText}>Agregar video</Text>
                </TouchableOpacity>
              </View>

              {mediaFiles.length > 0 && (
                <View style={styles.mediaGrid}>
                  {mediaFiles.map((m) => (
                    <View key={m.id} style={styles.mediaItem}>
                      <Image
                        source={{ uri: m.uri }}
                        alt={`Evidencia de devolución (${m.kind})`}
                        accessibilityLabel={`Evidencia de devolución (${m.kind})`}
                        style={styles.mediaThumb}
                      />
                      <View style={styles.mediaKindBadge}>
                        <Text style={styles.mediaKindText}>
                          {m.kind === 'video' ? 'Video' : 'Foto'}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.mediaRemoveBtn}
                        onPress={() => handleRemoveMedia(m.id)}
                        accessibilityLabel="Eliminar archivo"
                      >
                        <Ionicons name="close" size={13} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Paso 4: Reembolso y entrega */}
            <View style={styles.card}>
              <View style={styles.stepTitleCol}>
                <Text style={styles.stepOverline}>Paso 4 · Reembolso y entrega</Text>
                <Text style={styles.stepTitle}>¿Cómo deseas recibir tu dinero?</Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.radioRow,
                  refundMethod === 'original_payment' && styles.radioRowActive,
                ]}
                onPress={() => setRefundMethod('original_payment')}
                activeOpacity={0.85}
                disabled={submitting}
              >
                <Ionicons
                  name={
                    refundMethod === 'original_payment'
                      ? 'radio-button-on'
                      : 'radio-button-off'
                  }
                  size={20}
                  color={
                    refundMethod === 'original_payment' ? colors.primary : colors.textMuted
                  }
                />
                <View style={styles.radioInfo}>
                  <Text style={styles.radioTitle}>Método de pago original</Text>
                  <Text style={styles.radioSub}>
                    Reembolso al método utilizado en tu compra al confirmar recepción.
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.radioRow,
                  refundMethod === 'store_credit' && styles.radioRowActive,
                ]}
                onPress={() => setRefundMethod('store_credit')}
                activeOpacity={0.85}
                disabled={submitting}
              >
                <Ionicons
                  name={
                    refundMethod === 'store_credit'
                      ? 'radio-button-on'
                      : 'radio-button-off'
                  }
                  size={20}
                  color={
                    refundMethod === 'store_credit' ? colors.primary : colors.textMuted
                  }
                />
                <View style={styles.radioInfo}>
                  <Text style={styles.radioTitle}>Crédito en tienda Schopy</Text>
                  <Text style={styles.radioSub}>
                    Saldo disponible en tu cuenta al validar la devolución.
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={styles.pickupBlock}>
                <Text style={styles.fieldLabel}>Entrega del paquete</Text>

                <TouchableOpacity
                  style={[
                    styles.pickupRow,
                    pickupMethod === 'pickup' && styles.radioRowActive,
                  ]}
                  onPress={() => setPickupMethod('pickup')}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name={pickupMethod === 'pickup' ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={pickupMethod === 'pickup' ? colors.primary : colors.textMuted}
                  />
                  <View style={styles.radioInfo}>
                    <Text style={styles.radioTitle}>Recogida a domicilio</Text>
                    <Text style={styles.radioSub}>Coordinación a domicilio en RD</Text>
                  </View>
                  <Text style={styles.freeTag}>Gratis</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.pickupRow,
                    pickupMethod === 'branch' && styles.radioRowActive,
                  ]}
                  onPress={() => setPickupMethod('branch')}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name={pickupMethod === 'branch' ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={pickupMethod === 'branch' ? colors.primary : colors.textMuted}
                  />
                  <View style={styles.radioInfo}>
                    <Text style={styles.radioTitle}>
                      Sucursal asignada / Punto Schopy
                    </Text>
                    <Text style={styles.radioSub}>Lleva el paquete con tu código QR</Text>
                  </View>
                  <Text style={styles.freeTag}>Gratis</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          {/* Sticky Bottom Action Bar */}
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}
          >
            <View>
              <Text style={styles.footerLabel}>Reembolso</Text>
              <Text style={styles.footerAmount}>{fmtRD(estimatedRefund)}</Text>
            </View>

            <View style={styles.footerBtns}>
              <TouchableOpacity
                style={styles.cancelFooterBtn}
                onPress={() => setCancelModalVisible(true)}
                activeOpacity={0.8}
                disabled={submitting}
              >
                <Text style={styles.cancelFooterText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitFooterBtn, submitting && { opacity: 0.65 }]}
                onPress={handleSubmit}
                activeOpacity={0.85}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.submitFooterText}>Enviar solicitud</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {/* Cancel Completely Warning Dialog */}
      <Modal
        transparent
        animationType="fade"
        visible={cancelModalVisible}
        onRequestClose={() => setCancelModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.warnCircle}>
              <Ionicons name="warning-outline" size={28} color={colors.danger} />
            </View>
            <Text style={styles.modalTitle}>¿Cancelar devolución por completo?</Text>
            <Text style={styles.modalBody}>
              Si cancelas ahora, se perderán el motivo seleccionado, la descripción del problema y los archivos adjuntos.
            </Text>
            <TouchableOpacity
              style={styles.modalDangerBtn}
              onPress={handleConfirmCancelAll}
              activeOpacity={0.85}
            >
              <Text style={styles.modalDangerText}>Sí, cancelar completamente</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalKeepBtn}
              onPress={() => setCancelModalVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalKeepText}>Seguir editando</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      gap: 10,
    },
    headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    closeBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: { flex: 1 },
    headerTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
    headerSub: { color: colors.textMuted, fontSize: 12, marginTop: 1 },
    protectedPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.successSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    protectedText: { color: colors.success, fontSize: 11, fontWeight: '700' },

    content: { paddingHorizontal: 20, paddingTop: 16, gap: 14 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
    },
    stepHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    stepTitleCol: { flex: 1, gap: 2 },
    stepOverline: { color: colors.primary, fontSize: 11, fontWeight: '700' },
    stepTitle: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
    countBadge: {
      backgroundColor: colors.primarySoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    countBadgeText: { color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
    emptyItemsHint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },

    itemSelectRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    itemSelectRowActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryTint,
    },
    thumb56: {
      width: 56,
      height: 56,
      borderRadius: 10,
      backgroundColor: colors.surfaceDim,
    },
    thumbFallback: {
      width: 56,
      height: 56,
      borderRadius: 10,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    itemTextCol: { flex: 1, gap: 2 },
    itemName: { color: colors.text, fontSize: 13.5, fontWeight: '700' },
    itemMeta: { color: colors.textMuted, fontSize: 12 },
    itemPrice: { color: colors.text, fontSize: 14, fontWeight: '800' },

    chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: {
      paddingHorizontal: 11,
      minHeight: 32,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { color: colors.textSecondary, fontSize: 11.5, fontWeight: '600' },
    chipTextActive: { color: '#FFFFFF', fontWeight: '700' },

    descHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 4,
    },
    fieldLabel: { color: colors.text, fontSize: 12.5, fontWeight: '700' },
    charCounter: { color: colors.textMuted, fontSize: 11 },
    descInput: {
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      minHeight: 84,
      color: colors.text,
      fontSize: 13.5,
    },
    conditionsRow: {
      flexDirection: 'row',
      gap: 8,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 10,
    },
    condTile: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: radius.sm,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    condText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },

    mediaCount: { color: colors.textMuted, fontSize: 11.5, fontWeight: '600' },
    evidenceSub: { color: colors.textSecondary, fontSize: 12.5, lineHeight: 18 },
    uploadRow: { flexDirection: 'row', gap: 10 },
    uploadPhotoTile: {
      flex: 1,
      minHeight: 72,
      borderRadius: radius.md,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.primary,
      backgroundColor: colors.primaryTint,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    uploadPhotoText: { color: colors.primary, fontSize: 12.5, fontWeight: '700' },
    uploadVideoTile: {
      flex: 1,
      minHeight: 72,
      borderRadius: radius.md,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.borderStrong,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    uploadVideoText: { color: colors.text, fontSize: 12.5, fontWeight: '700' },
    mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    mediaItem: {
      width: '31%',
      aspectRatio: 1,
      borderRadius: radius.sm,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
      position: 'relative',
    },
    mediaThumb: { width: '100%', height: '100%' },
    mediaKindBadge: {
      position: 'absolute',
      bottom: 4,
      left: 4,
      backgroundColor: 'rgba(24,24,27,0.8)',
      borderRadius: radius.pill,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    mediaKindText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
    mediaRemoveBtn: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: 'rgba(24,24,27,0.8)',
      alignItems: 'center',
      justifyContent: 'center',
    },

    radioRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    radioRowActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryTint,
    },
    radioInfo: { flex: 1, gap: 2 },
    radioTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
    radioTitle: { color: colors.text, fontSize: 13, fontWeight: '700' },
    bonusPill: {
      backgroundColor: colors.successSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    bonusPillText: { color: colors.success, fontSize: 10.5, fontWeight: '700' },
    radioSub: { color: colors.textMuted, fontSize: 12 },
    pickupBlock: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 10,
      gap: 8,
    },
    pickupRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceDim,
    },
    freeTag: { color: colors.success, fontSize: 11.5, fontWeight: '700' },

    footer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingHorizontal: 20,
      paddingTop: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    footerLabel: { color: colors.textMuted, fontSize: 11 },
    footerAmount: { color: colors.text, fontSize: 16, fontWeight: '800' },
    footerBtns: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
    cancelFooterBtn: {
      minHeight: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.dangerSoft,
      borderWidth: 1,
      borderColor: colors.borderLight,
      paddingHorizontal: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelFooterText: { color: colors.dangerStrong, fontSize: 13, fontWeight: '700' },
    submitFooterBtn: {
      flex: 1,
      minHeight: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      paddingHorizontal: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    submitFooterText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

    stateContainer: { padding: 20, paddingTop: 28 },
    stateCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 24,
      alignItems: 'center',
      gap: 12,
    },
    successCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.successSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stateTitle: { color: colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
    stateBody: { color: colors.textSecondary, fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
    refundSummaryRow: {
      width: '100%',
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    refundSummaryKey: { color: colors.textMuted, fontSize: 13 },
    refundSummaryVal: { color: colors.success, fontSize: 15, fontWeight: '800' },
    statePrimaryBtn: {
      width: '100%',
      minHeight: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statePrimaryBtnFlex: {
      flex: 1,
      minHeight: 42,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statePrimaryText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
    stateBtnsRow: { width: '100%', flexDirection: 'row', gap: 10 },
    stateOutlineBtn: {
      flex: 1,
      minHeight: 42,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stateOutlineText: { color: colors.text, fontSize: 13.5, fontWeight: '700' },

    modalOverlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      padding: 20,
    },
    modalCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 22,
      alignItems: 'center',
      gap: 10,
    },
    warnCircle: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.dangerSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalTitle: { color: colors.text, fontSize: 17, fontWeight: '700', textAlign: 'center' },
    modalBody: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 19 },
    modalDangerBtn: {
      width: '100%',
      minHeight: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    modalDangerText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
    modalKeepBtn: {
      width: '100%',
      minHeight: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalKeepText: { color: colors.text, fontSize: 13.5, fontWeight: '700' },
  });

export default ReturnRequestScreen;
