import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import ConfirmModal from '../components/ConfirmModal';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';
import { useStore } from '../store/useStore';
import { projectOrderLifecycle } from '../domain/orderLifecycle';
import { getAppAfterSalesService } from '../adapters/firebaseAfterSalesAdapter';

const CANCEL_REASONS = [
  'Cambié de opinión',
  'Error en dirección o variante',
  'Pedido duplicado',
  'Tiempo de entrega',
];

const CancelRequestScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const orders = useStore((s) => s.orders || []);

  const rawOrder =
    route.params?.order && typeof route.params.order === 'object' ? route.params.order : {};
  const liveOrder = useMemo(() => {
    const targetId = sanitizeRouteId(rawOrder.id) || rawOrder.id;
    const found = targetId
      ? orders.find((o) => String(o.id) === String(targetId))
      : null;
    return found || rawOrder;
  }, [orders, rawOrder]);

  const order = useMemo(
    () => ({
      ...liveOrder,
      id: sanitizeRouteId(liveOrder.id) || liveOrder.id,
      title: sanitizeRouteText(liveOrder.title, 120),
      store: sanitizeRouteText(liveOrder.store, 80),
    }),
    [liveOrder]
  );

  const projection = useMemo(() => projectOrderLifecycle(order), [order]);
  const isInTransit = projection.isInTransit;
  const canCancel = projection.canCancel;

  const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalConfig, setModalConfig] = useState(null);

  const handleCancelRequest = async () => {
    if (submitting) return;
    if (!canCancel) {
      setModalConfig({
        title: projection.hasOpenCancellation ? 'Solicitud ya registrada' : 'Pedido no elegible',
        message: projection.hasOpenCancellation
          ? 'Ya existe una solicitud de cancelación en revisión para este pedido.'
          : 'Este pedido ya finalizó o fue cancelado anteriormente.',
        options: [{ text: 'Entendido', style: 'primary', onPress: () => setModalConfig(null) }],
      });
      return;
    }

    const reasonText =
      sanitizeRouteText(customReason, 300) || selectedReason || 'Solicitud del cliente';

    setSubmitting(true);
    try {
      const result = await getAppAfterSalesService().submitCancellation({
        order,
        reason: reasonText,
      });

      if (!result?.ok) {
        setModalConfig({
          title: 'No se pudo procesar',
          message:
            result?.error || 'Ocurrió un inconveniente al registrar tu cancelación. Intenta de nuevo.',
          options: [{ text: 'Cerrar', style: 'primary', onPress: () => setModalConfig(null) }],
        });
        return;
      }

      if (result.mode === 'automatic') {
        setModalConfig({
          title: 'Pedido cancelado',
          message:
            'Tu pedido fue cancelado automáticamente. Si aplica reembolso, será procesado conforme al método de pago utilizado.',
          options: [
            {
              text: 'Volver a pedidos',
              style: 'primary',
              onPress: () => {
                setModalConfig(null);
                navigation.goBack();
              },
            },
          ],
        });
      } else {
        setModalConfig({
          title: 'Solicitud en revisión',
          message:
            'Registramos tu solicitud de cancelación. Nuestro equipo coordinará con la empresa de envío e intentará detener la entrega.',
          options: [
            {
              text: 'Entendido',
              style: 'primary',
              onPress: () => {
                setModalConfig(null);
                navigation.goBack();
              },
            },
          ],
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Solicitud de Cancelación</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
        
        <View style={styles.iconContainer}>
          <Ionicons name="close-circle-outline" size={64} color={colors.dangerStrong} />
          <Text style={styles.mainTitle}>Políticas de cancelación</Text>
        </View>

        <View style={styles.policyCard}>
          <Text style={styles.policyText}>
            • Si el pedido aún no ha sido despachado, la cancelación se aplica de inmediato.
          </Text>
          <Text style={styles.policyText}>
            • Si el pedido ya está "{projection.statusLabel}" en ruta, la cancelación pasa a revisión para intentar detener la entrega con la empresa de envío.
          </Text>
          <Text style={styles.policyText}>
            • Si el paquete se entrega antes de procesarse la cancelación, podrás abrir una devolución dentro de los {projection.returnWindowDays} días posteriores a la entrega.
          </Text>
        </View>

        {!canCancel ? (
          <View style={styles.transitBox}>
            <View style={styles.transitHeader}>
              <Ionicons name="information-circle-outline" size={24} color={colors.warning} />
              <Text style={styles.transitTitle}>
                {projection.hasOpenCancellation
                  ? 'Cancelación en revisión'
                  : `Estado actual: ${projection.statusLabel}`}
              </Text>
            </View>
            <View style={styles.statusDivider} />
            <Text style={styles.transitDesc}>
              {projection.hasOpenCancellation
                ? 'Ya registraste una solicitud de cancelación para este pedido. Te notificaremos en cuanto el equipo de soporte confirme el resultado.'
                : 'Este pedido ya completó su entrega o fue cancelado previamente, por lo que no admite una nueva cancelación.'}
            </Text>
          </View>
        ) : (
          <>
            {isInTransit ? (
              <View style={styles.transitBox}>
                <View style={styles.transitHeader}>
                  <Ionicons name="car-outline" size={24} color={colors.warning} />
                  <Text style={styles.transitTitle}>Verificación: Paquete en ruta</Text>
                </View>
                <View style={styles.statusDivider} />
                <Text style={styles.transitDesc}>
                  El sistema confirma que este paquete{' '}
                  <Text style={{ fontWeight: '700' }}>ya fue despachado</Text> con{' '}
                  {projection.carrierName}.
                </Text>
                <View style={styles.trackingInfoBox}>
                  <Text style={styles.trackingInfoText}>Estado: {projection.statusLabel}</Text>
                  <Text style={styles.trackingInfoText}>Guía: {projection.trackingDisplay}</Text>
                </View>
                <Text style={[styles.transitDesc, { marginTop: 12 }]}>
                  Cancelar ahora requiere coordinación con la empresa de envío para retornar el paquete. ¿Deseas enviar la solicitud?
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.transitBox,
                  { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                ]}
              >
                <View style={styles.transitHeader}>
                  <Ionicons name="time-outline" size={24} color={colors.primary} />
                  <Text style={[styles.transitTitle, { color: colors.primary }]}>
                    Verificación: Antes del despacho
                  </Text>
                </View>
                <View style={[styles.statusDivider, { backgroundColor: colors.primary + '33' }]} />
                <Text style={[styles.transitDesc, { color: colors.primary }]}>
                  El pedido #{projection.shortId} aún se encuentra en{' '}
                  <Text style={{ fontWeight: '700' }}>{projection.statusLabel}</Text>.
                </Text>
                <Text style={[styles.transitDesc, { color: colors.primary, marginTop: 12 }]}>
                  La cancelación se realizará de forma automática al confirmar.
                </Text>
              </View>
            )}

            <View style={styles.reasonCard}>
              <Text style={styles.reasonTitle}>Motivo de cancelación</Text>
              <View style={styles.chipsWrap}>
                {CANCEL_REASONS.map((reason) => {
                  const active = selectedReason === reason;
                  return (
                    <TouchableOpacity
                      key={reason}
                      style={[styles.reasonChip, active && styles.reasonChipActive]}
                      onPress={() => setSelectedReason(reason)}
                      activeOpacity={0.8}
                      disabled={submitting}
                    >
                      <Text style={[styles.reasonChipText, active && styles.reasonChipTextActive]}>
                        {reason}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput
                style={styles.reasonInput}
                value={customReason}
                onChangeText={setCustomReason}
                placeholder="Detalles adicionales (opcional)"
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={300}
                editable={!submitting}
              />
            </View>
          </>
        )}

      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {!canCancel ? (
          <TouchableOpacity
            style={[styles.btn, styles.btnOutline]}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Text style={styles.btnOutlineText}>Volver</Text>
          </TouchableOpacity>
        ) : isInTransit ? (
          <View style={styles.doubleBtnContainer}>
            <TouchableOpacity
              style={[styles.btn, styles.btnOutline]}
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}
              disabled={submitting}
            >
              <Text style={styles.btnOutlineText}>No cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnPrimary, submitting && styles.btnDisabled]}
              onPress={handleCancelRequest}
              activeOpacity={0.8}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.btnPrimaryText}>Solicitar cancelación</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimary, submitting && styles.btnDisabled]}
            onPress={handleCancelRequest}
            activeOpacity={0.8}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.btnPrimaryText}>Confirmar cancelación</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <ConfirmModal
        visible={!!modalConfig}
        title={modalConfig?.title}
        message={modalConfig?.message}
        options={modalConfig?.options || []}
        onClose={() => setModalConfig(null)}
      />
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontWeight: '700', fontSize: 16, color: colors.text },
  content: { padding: 16 },
  iconContainer: {
    alignItems: 'center',
    marginVertical: 24,
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginTop: 12,
  },
  policyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  policyText: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 22,
    marginBottom: 12,
  },
  transitBox: {
    backgroundColor: colors.warningSoft,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  transitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  statusDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  transitTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.warning,
  },
  transitDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  trackingInfoBox: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  trackingInfoText: {
    fontSize: 13,
    color: '#D48806',
    fontWeight: '600',
    marginBottom: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  btn: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: {
    backgroundColor: colors.dangerStrong,
    flex: 1,
  },
  btnPrimaryText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  btnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
    flex: 1,
  },
  btnOutlineText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 16,
  },
  doubleBtnContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  reasonCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 16,
  },
  reasonTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  reasonChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  reasonChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  reasonChipTextActive: {
    color: colors.primary,
  },
  reasonInput: {
    minHeight: 72,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
});

export default CancelRequestScreen;
