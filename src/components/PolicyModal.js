import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const GREEN = '#1B7A46';
const ORANGE = '#BF4300';

const SECURITY_SECTIONS = [
  {
    icon: 'lock-closed',
    title: 'Cifrado HTTPS/TLS y privacidad',
    body: 'Las comunicaciones viajan cifradas bajo HTTPS. Nunca almacenamos los números completos de tu tarjeta en nuestros servidores.',
  },
  {
    icon: 'card',
    title: 'Métodos de pago verificados',
    body: 'Aceptamos Visa, Mastercard, PayPal, transferencia y pago contra entrega según disponibilidad. El servidor recalcula totales, descuentos e ITBIS antes de confirmar.',
  },
  {
    icon: 'eye-off',
    title: 'Minimización y retención definida',
    body: 'No vendemos tus datos personales. Cumplimos con la Ley 172-13 de Protección de Datos de la República Dominicana y puedes borrar o exportar tu información en Configuración.',
  },
  {
    icon: 'finger-print',
    title: 'Autenticación y expiración segura',
    body: 'Las sesiones inactivas expiran automáticamente a los 30 minutos y los enlaces de recuperación caducan a los 15 minutos.',
  },
  {
    icon: 'alert-circle',
    title: 'Auditoría antifraude',
    body: 'Registramos intentos sospechosos de acceso, manipulación de precios y límites de peticiones para proteger tu cuenta.',
  },
];

const GUARANTEE_SECTIONS = [
  {
    icon: 'refresh-circle',
    title: 'Devoluciones en 7 a 30 días',
    body: 'Tienes 7 días tras recibir un artículo con defecto, daño o discrepancia (y 30 días por falta de entrega). El reembolso se procesa en 5 a 7 días hábiles al método original.',
  },
  {
    icon: 'shield-checkmark',
    title: 'Protección al comprador (Ley 358-05)',
    body: 'Cada compra está respaldada por las garantías legales de ProConsumidor. Si el producto no corresponde con lo ofertado, te ayudamos a resolverlo.',
  },
  {
    icon: 'chatbubbles',
    title: 'Soporte y escalamiento humano',
    body: 'Nuestro asistente con IA etiqueta sus respuestas y puedes escalar cualquier caso a un agente humano desde la sección Ayuda (soporte@schopy.app).',
  },
  {
    icon: 'document-text',
    title: 'Resolución de disputas',
    body: 'En caso de conflicto entre comprador y vendedor, nuestro equipo de mediación interviene para ofrecer una resolución transparente dentro de las 48 horas hábiles siguientes.',
  },
];

const PolicyModal = ({ visible, onClose, type }) => {
  const insets = useSafeAreaInsets();
  const isSecurity = type === 'security';
  const sections = isSecurity ? SECURITY_SECTIONS : GUARANTEE_SECTIONS;
  const title = isSecurity ? 'Pagos seguros y privacidad' : 'Garantía y reembolsos Schopy';
  const accent = isSecurity ? GREEN : ORANGE;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[s.wrap, { paddingTop: insets.top }]}>  
        <View style={s.header}>
          <Text style={s.headerTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={s.closeBtn} hitSlop={10}>
            <Ionicons name="close" size={24} color="#111" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          <View style={[s.heroBanner, { backgroundColor: accent }]}>  
            <Ionicons name={isSecurity ? 'shield-checkmark' : 'ribbon'} size={40} color="#fff" />
            <Text style={s.heroTitle}>{isSecurity ? 'Tu seguridad es nuestra prioridad' : '6 garantías que protegen cada compra'}</Text>
            <Text style={s.heroSub}>{isSecurity ? 'Tecnología de primer nivel para proteger cada transacción.' : 'Compra con total tranquilidad. Estamos contigo.'}</Text>
          </View>

          {sections.map((sec, i) => (
            <View key={i} style={s.card}>
              <View style={[s.cardIcon, { backgroundColor: accent + '18' }]}>  
                <Ionicons name={sec.icon} size={22} color={accent} />
              </View>
              <View style={s.cardContent}>
                <Text style={s.cardTitle}>{sec.title}</Text>
                <Text style={s.cardBody}>{sec.body}</Text>
              </View>
            </View>
          ))}

          <View style={s.footerNote}>
            <Ionicons name="information-circle" size={16} color="#595959" />
            <Text style={s.footerText}>
              {isSecurity
                ? 'Para más información sobre privacidad y tiempos de retención, escribe a privacidad@schopy.app'
                : 'Las garantías aplican según la Ley 358-05 y términos publicados de Schopy. Contacto: soporte@schopy.app.'}
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#E0E0E0' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#111' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, paddingBottom: 40 },
  heroBanner: { borderRadius: 14, padding: 24, alignItems: 'center', marginBottom: 20 },
  heroTitle: { color: '#fff', fontWeight: '900', fontSize: 18, textAlign: 'center', marginTop: 12 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  card: { flexDirection: 'row', backgroundColor: '#FAFAFA', borderRadius: 12, padding: 14, marginBottom: 12 },
  cardIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#111', marginBottom: 4 },
  cardBody: { fontSize: 12.5, color: '#555', lineHeight: 18 },
  footerNote: { flexDirection: 'row', gap: 8, marginTop: 8, padding: 12, backgroundColor: '#F9F9F9', borderRadius: 8 },
  footerText: { fontSize: 11.5, color: '#595959', lineHeight: 16, flex: 1 },
});

export default PolicyModal;
