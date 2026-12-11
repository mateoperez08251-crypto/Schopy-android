import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { db } from '../config/firebaseConfig';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { useTheme } from '../theme/ThemeProvider';
import { loadClientShippingConfig } from '../domain/orderPricing';

const ShippingInfoModal = ({ visible, onClose, vendorId }) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const accentText = colors.primaryAccent || colors.primary;
  const [deliveryBreakdown, setDeliveryBreakdown] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [shippingCfg, setShippingCfg] = useState({
    shippingZones: [],
    shippingCompanies: [],
    globalSettings: null,
  });

  useEffect(() => {
    if (!visible) return undefined;
    let cancelled = false;
    loadClientShippingConfig(db).then((cfg) => {
      if (!cancelled && cfg) setShippingCfg(cfg);
    });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const activeZones = shippingCfg.shippingZones.filter((z) => z && z.active !== false);
  const globalFree = Number(shippingCfg.globalSettings?.freeShippingThreshold || 0);
  const globalFee = Number(shippingCfg.globalSettings?.baseShippingFee || 0);

  const calculateDeliveryStats = useCallback(async () => {
    setLoadingStats(true);
    setDeliveryBreakdown(null);
    try {
      const q = query(
        collection(db, 'orders'),
        where('vendorIds', 'array-contains', vendorId),
        where('status', '==', 'delivered'),
        limit(50)
      );

      const snap = await getDocs(q);
      if (snap.empty) {
        setLoadingStats(false);
        return;
      }

      let total = 0;
      let in1 = 0;
      let in2to3 = 0;
      let in4Plus = 0;

      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.createdAt?.toDate && data.deliveredAt?.toDate) {
          const created = data.createdAt.toDate();
          const delivered = data.deliveredAt.toDate();
          const diffDays = Math.max(
            0,
            Math.ceil((delivered - created) / (1000 * 60 * 60 * 24))
          );
          total += 1;
          if (diffDays <= 1) in1 += 1;
          else if (diffDays <= 3) in2to3 += 1;
          else in4Plus += 1;
        }
      });

      if (total > 0) {
        const p1 = Math.round((in1 / total) * 100);
        const p2 = Math.min(100 - p1, Math.round((in2to3 / total) * 100));
        const p3 = Math.max(0, 100 - p1 - p2);

        setDeliveryBreakdown({
          total,
          rows: [
            { label: '1 día', percent: p1, color: colors.primary },
            { label: '2–3 días', percent: p2, color: colors.success },
            { label: '4+ días', percent: p3, color: colors.textMuted },
          ],
        });
      }
    } catch {
      // Non-fatal if offline or permissions restricted
    } finally {
      setLoadingStats(false);
    }
  }, [vendorId, colors.primary, colors.success, colors.textMuted]);

  useEffect(() => {
    if (visible && vendorId) {
      calculateDeliveryStats();
    } else if (!visible) {
      setDeliveryBreakdown(null);
    }
  }, [visible, vendorId, calculateDeliveryStats]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar información de envío"
        />

        <View
          style={[
            styles.sheet,
            {
              maxHeight: Math.round(windowHeight * 0.78),
              paddingBottom: Math.max(insets.bottom, 20),
            },
          ]}
        >
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Información de Envío (RD)</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {/* Tarifas reales RD */}
            <View style={styles.section}>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: colors.successSoft }]}>
                  <Ionicons name="car-outline" size={20} color={colors.success} />
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.sectionLabel}>Tarifas dinámicas y envío gratis</Text>
                  <Text style={styles.sectionValue}>
                    {globalFree > 0 ? `Gratis desde RD$ ${globalFree.toLocaleString('en-US')}` : 'Según zona y empresa'}
                  </Text>
                  <Text style={styles.descText}>
                    {activeZones.length > 0
                      ? `Tarifa calculada por provincia, peso y empresa registrada (${activeZones.length} zona(s) configuradas).`
                      : globalFee > 0
                        ? `Tarifa base configurada: RD$ ${globalFee.toLocaleString('en-US')}${globalFree > 0 ? ` (gratis desde RD$ ${globalFree.toLocaleString('en-US')})` : ''}.`
                        : 'La tarifa se calcula automáticamente según tu provincia, peso y empresa de envío asignada.'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Tiempos y couriers */}
            <View style={styles.section}>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="cube-outline" size={20} color={accentText} />
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.sectionLabel}>Empresas de envío y tiempos</Text>
                  <Text style={styles.sectionValue}>24 a 48 horas hábiles</Text>
                  <Text style={styles.descText}>
                    El envío se asigna de manera automática a una empresa de transporte registrada en República Dominicana.
                  </Text>
                </View>
              </View>

              {loadingStats ? (
                <ActivityIndicator color={accentText} style={{ marginTop: 14 }} />
              ) : deliveryBreakdown && deliveryBreakdown.total > 0 ? (
                <View style={styles.chartContainer}>
                  <Text style={styles.chartTitle}>
                    {`Historial de entrega de esta tienda (${deliveryBreakdown.total} ${deliveryBreakdown.total === 1 ? 'entrega verificada' : 'entregas verificadas'
                      })`}
                  </Text>
                  {deliveryBreakdown.rows.map((s) => (
                    <View key={s.label} style={styles.chartRow}>
                      <Text style={styles.chartLabel}>{s.label}</Text>
                      <View style={styles.barContainer}>
                        <View
                          style={[
                            styles.barFill,
                            { width: `${s.percent}%`, backgroundColor: s.color },
                          ]}
                        />
                      </View>
                      <Text style={styles.barPercent}>{`${s.percent}%`}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            {/* Seguimiento y atención directa */}
            <View style={styles.section}>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: colors.surfaceDim }]}>
                  <Ionicons name="chatbubbles-outline" size={20} color={colors.text} />
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.sectionLabel}>Seguimiento y atención directa</Text>
                  <Text style={styles.sectionValue}>Chat y rastreo en tiempo real</Text>
                  <Text style={styles.descText}>
                    Usa el botón de chat en la barra inferior para consultar disponibilidad con la tienda y sigue cada estado de tu paquete en Mis pedidos.
                  </Text>
                </View>
              </View>
            </View>

            {/* Protección Schopy RD */}
            <View style={styles.trustCard}>
              <View style={styles.trustHeader}>
                <Ionicons name="shield-checkmark" size={18} color={accentText} />
                <Text style={[styles.trustTitle, { color: accentText }]}>Protección Schopy RD</Text>
              </View>
              <Text style={styles.trustText}>
                Protegemos tu pago hasta confirmar que recibiste el pedido completo y en buen estado. Si algo no coincide con lo ofertado, nuestro equipo te respalda bajo la Ley 358-05.
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: colors.overlay,
    },
    sheet: {
      backgroundColor: colors.surfaceElevated || colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
    },
    handleContainer: {
      alignItems: 'center',
      paddingTop: 10,
      paddingBottom: 2,
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
    },
    closeBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scroll: {
      padding: 20,
      gap: 18,
    },
    section: {
      gap: 12,
    },
    row: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'flex-start',
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    infoCol: {
      flex: 1,
      gap: 2,
    },
    sectionLabel: {
      fontSize: 11.5,
      color: colors.textMuted,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    sectionValue: {
      fontSize: 15.5,
      color: colors.text,
      fontWeight: '700',
    },
    descText: {
      fontSize: 13,
      color: colors.textSecondary,
      lineHeight: 19,
      marginTop: 2,
    },
    chartContainer: {
      backgroundColor: colors.surfaceDim,
      padding: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.borderLight,
      gap: 10,
    },
    chartTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    chartRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    chartLabel: {
      width: 58,
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: '600',
    },
    barContainer: {
      flex: 1,
      height: 8,
      backgroundColor: colors.border,
      borderRadius: 4,
      overflow: 'hidden',
    },
    barFill: {
      height: '100%',
      borderRadius: 4,
    },
    barPercent: {
      width: 36,
      textAlign: 'right',
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    trustCard: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      padding: 16,
      borderRadius: 16,
      gap: 6,
    },
    trustHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    trustTitle: {
      fontSize: 14,
      fontWeight: '700',
    },
    trustText: {
      color: colors.textSecondary,
      fontSize: 12.5,
      lineHeight: 18,
    },
  });

export default ShippingInfoModal;
