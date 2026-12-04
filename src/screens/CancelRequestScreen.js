import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import ConfirmModal from '../components/ConfirmModal';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';

const CancelRequestScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  
  const rawOrder = route.params?.order && typeof route.params.order === 'object' ? route.params.order : {};
  const order = {
    ...rawOrder,
    id: sanitizeRouteId(rawOrder.id) || rawOrder.id,
    title: sanitizeRouteText(rawOrder.title, 120),
    store: sanitizeRouteText(rawOrder.store, 80),
  };
  const isShipping = order.status === 'shipping';
  const [modalConfig, setModalConfig] = useState(null);

  const handleCancelRequest = () => {
    setModalConfig({
      title: 'Solicitud en proceso',
      message: 'Estamos analizando su solicitud, le notificaremos más tarde.',
      options: [{ text: 'Entendido', style: 'primary', onPress: () => { setModalConfig(null); navigation.goBack(); } }]
    });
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
            • Si el pedido aún no ha sido procesado, la cancelación es automática y el reembolso se emite en 24h.
          </Text>
          <Text style={styles.policyText}>
            • Si el pedido ya está "En tránsito", la cancelación requiere aprobación. Intentaremos detener la entrega con el servicio de paquetería.
          </Text>
          <Text style={styles.policyText}>
            • En caso de que el paquete sea entregado antes de procesar la cancelación, deberás iniciar un proceso de "Devolución" tras recibirlo.
          </Text>
        </View>

        {isShipping ? (
          <View style={styles.transitBox}>
            <View style={styles.transitHeader}>
              <Ionicons name="car-outline" size={24} color="#F5A623" />
              <Text style={styles.transitTitle}>Verificación: Paquete Enviado</Text>
            </View>
            <View style={styles.statusDivider} />
            <Text style={styles.transitDesc}>
              El sistema confirma que este paquete <Text style={{fontWeight: '700'}}>ya fue enviado físicamente</Text> y entregado a la paquetería.
            </Text>
            <View style={styles.trackingInfoBox}>
               <Text style={styles.trackingInfoText}>Estado: En tránsito a tu domicilio</Text>
               <Text style={styles.trackingInfoText}>Guía: TRK-{order.id || '987654321'}</Text>
            </View>
            <Text style={[styles.transitDesc, { marginTop: 12 }]}>
              Cancelar ahora podría tomar más tiempo ya que dependemos de que la paquetería retorne el paquete. ¿Deseas solicitar la cancelación de todos modos?
            </Text>
          </View>
        ) : (
          <View style={[styles.transitBox, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
             <View style={styles.transitHeader}>
              <Ionicons name="time-outline" size={24} color={colors.primary} />
              <Text style={[styles.transitTitle, { color: colors.primary }]}>Verificación: En Almacén</Text>
            </View>
            <View style={[styles.statusDivider, { backgroundColor: colors.primary + '33' }]} />
            <Text style={[styles.transitDesc, { color: colors.primary }]}>
              El sistema confirma que este paquete <Text style={{fontWeight: '700'}}>aún no ha sido enviado</Text>. Se encuentra en nuestras instalaciones preparándose.
            </Text>
            <Text style={[styles.transitDesc, { color: colors.primary, marginTop: 12 }]}>
              La cancelación se realizará de forma automática y el reembolso será procesado más rápido.
            </Text>
          </View>
        )}

      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {isShipping ? (
          <View style={styles.doubleBtnContainer}>
             <TouchableOpacity style={[styles.btn, styles.btnOutline]} onPress={() => navigation.goBack()} activeOpacity={0.8}>
                <Text style={styles.btnOutlineText}>No cancelar</Text>
             </TouchableOpacity>
             <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={handleCancelRequest} activeOpacity={0.8}>
                <Text style={styles.btnPrimaryText}>Cancelar pedido</Text>
             </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={handleCancelRequest} activeOpacity={0.8}>
            <Text style={styles.btnPrimaryText}>Confirmar cancelación</Text>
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
    backgroundColor: '#FFFBF0',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F5A623',
  },
  transitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  statusDivider: {
    height: 1,
    backgroundColor: '#F5A62333',
    marginVertical: 12,
  },
  transitTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F5A623',
  },
  transitDesc: {
    fontSize: 14,
    color: '#D48806',
    lineHeight: 20,
  },
  trackingInfoBox: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#F5A62333',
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
});

export default CancelRequestScreen;
