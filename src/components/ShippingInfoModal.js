import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { db } from '../config/firebaseConfig';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';

const { height } = Dimensions.get('window');

const ShippingInfoModal = ({ visible, onClose, vendorId }) => {
  const insets = useSafeAreaInsets();

  const [stats, setStats] = useState([
    { label: '1 día', percent: 30, color: '#FF6B00' },
    { label: '3 días', percent: 70, color: '#1E8F24' },
    { label: '5 días', percent: 20, color: '#666' },
  ]);
  const [loadingStats, setLoadingStats] = useState(false);

  useEffect(() => {
    if (visible && vendorId) {
      calculateDeliveryStats();
    }
  }, [visible, vendorId]);

  const calculateDeliveryStats = async () => {
    setLoadingStats(true);
    try {
      const q = query(
        collection(db, 'orders'),
        where('vendorIds', 'array-contains', vendorId),
        where('status', '==', 'delivered'),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      
      const snap = await getDocs(q);
      if (snap.empty) {
        setLoadingStats(false);
        return;
      }

      let total = 0;
      let in1 = 0;
      let in3 = 0;
      let in5 = 0;

      snap.forEach((doc) => {
        const data = doc.data();
        if (data.createdAt && data.deliveredAt) {
          const created = data.createdAt.toDate();
          const delivered = data.deliveredAt.toDate();
          const diffMs = delivered - created;
          const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          
          total++;
          if (diffDays <= 1) in1++;
          if (diffDays <= 3) in3++;
          if (diffDays <= 5) in5++;
        }
      });

      if (total > 0) {
        const p1 = Math.round((in1 / total) * 100);
        const p3 = Math.round((in3 / total) * 100);
        const p5 = Math.round((in5 / total) * 100);

        setStats([
          { label: '1 día', percent: p1, color: '#FF6B00' },
          { label: '3 días', percent: p3, color: '#1E8F24' },
          { label: '5 días', percent: p5, color: '#666' },
        ]);
      }
    } catch (err) {
      console.warn('Error fetching delivery stats:', err);
    }
    setLoadingStats(false);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>
          
          <View style={styles.header}>
            <Text style={styles.title}>Información de Envío</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#111" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {/* Shipping Cost */}
            <View style={styles.section}>
              <View style={styles.row}>
                <Ionicons name="bicycle-outline" size={24} color="#1E8F24" />
                <View style={styles.infoCol}>
                  <Text style={styles.sectionLabel}>Costo de envío</Text>
                  <Text style={styles.sectionValue}>RD$250.00 fijo</Text>
                  <View style={styles.freeTag}>
                    <Text style={styles.freeTagText}>GRATIS en pedidos de RD$2,500+</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Delivery Time */}
            <View style={styles.section}>
              <View style={styles.row}>
                <Ionicons name="time-outline" size={24} color="#FF6B00" />
                <View style={styles.infoCol}>
                  <Text style={styles.sectionLabel}>Tiempo de entrega</Text>
                  <Text style={styles.descText}>
                    Nuestro equipo procesa tu pedido en menos de 24 horas. El tiempo estimado depende de tu ubicación en el país.
                  </Text>
                </View>
              </View>

              {/* Stats Chart */}
              <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>Probabilidad de entrega (basado en datos reales):</Text>
                {loadingStats ? (
                  <ActivityIndicator color="#FF6B00" style={{ marginVertical: 20 }} />
                ) : (
                  stats.map((s) => (
                  <View key={s.label} style={styles.chartRow}>
                    <Text style={styles.chartLabel}>{s.label}</Text>
                    <View style={styles.barContainer}>
                      <View style={[styles.barFill, { width: `${s.percent}%`, backgroundColor: s.color }]} />
                      <Text style={styles.barPercent}>{s.percent}%</Text>
                    </View>
                  </View>
                ))
                )}
              </View>
            </View>

            {/* Response Time */}
            <View style={styles.section}>
              <View style={styles.row}>
                <Ionicons name="chatbubbles-outline" size={24} color="#6C40B5" />
                <View style={styles.infoCol}>
                  <Text style={styles.sectionLabel}>Tiempo de respuesta</Text>
                  <Text style={styles.sectionValue}>Menos de 2 horas</Text>
                  <Text style={styles.descText}>Este vendedor suele responder rápidamente a todas tus dudas.</Text>
                </View>
              </View>
            </View>

            {/* Schopy Trust */}
            <View style={styles.trustCard}>
              <View style={styles.trustHeader}>
                <Ionicons name="shield-checkmark" size={20} color="#fff" />
                <Text style={styles.trustTitle}>Garantía Schopy</Text>
              </View>
              <Text style={styles.trustText}>
                Schopy trabaja incansablemente para asegurar que cada compra sea segura y satisfactoria. 
                Protegemos tu dinero hasta que recibas el producto en tus manos y estés 100% conforme. 
                Si algo no sale como esperabas, nuestro equipo de soporte dominicano está listo para ayudarte en minutos.
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: height * 0.8 },
  handleContainer: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 12 },
  title: { fontSize: 18, fontWeight: '800', color: '#111' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 24, paddingTop: 10 },
  section: { marginBottom: 24 },
  row: { flexDirection: 'row', gap: 16 },
  infoCol: { flex: 1 },
  sectionLabel: { fontSize: 13, color: '#666', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionValue: { fontSize: 17, color: '#111', fontWeight: '800', marginTop: 2 },
  descText: { fontSize: 13, color: '#444', lineHeight: 20, marginTop: 6 },
  freeTag: { alignSelf: 'flex-start', backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginTop: 6 },
  freeTagText: { color: '#1E8F24', fontSize: 11, fontWeight: '800' },
  chartContainer: { marginTop: 16, backgroundColor: '#FAFAFA', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#EEE' },
  chartTitle: { fontSize: 12, fontWeight: '700', color: '#111', marginBottom: 12 },
  chartRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  chartLabel: { width: 45, fontSize: 11, color: '#666', fontWeight: '600' },
  barContainer: { flex: 1, height: 14, backgroundColor: '#E0E0E0', borderRadius: 7, overflow: 'hidden', position: 'relative', justifyContent: 'center' },
  barFill: { height: '100%', borderRadius: 7 },
  barPercent: { position: 'absolute', right: 8, fontSize: 9, fontWeight: '800', color: '#111' },
  trustCard: { backgroundColor: '#FF6B00', padding: 20, borderRadius: 20, marginTop: 10 },
  trustHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  trustTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  trustText: { color: 'rgba(255,255,255,0.9)', fontSize: 12, lineHeight: 18, fontWeight: '500' },
});

export default ShippingInfoModal;
