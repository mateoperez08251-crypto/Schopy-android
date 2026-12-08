import React, { useRef, useEffect } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';

const ALLOWED_POLICY_SECTIONS = new Set(['returns', 'shipping', 'payments']);

const PoliciesScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const s = getS(colors);
  const scrollViewRef = useRef(null);

  const sectionYs = useRef({});

  const rawSection = typeof route.params?.section === 'string' ? route.params.section.trim() : '';
  const targetSection = ALLOWED_POLICY_SECTIONS.has(rawSection) ? rawSection : null;

  useEffect(() => {
    if (targetSection) {
      setTimeout(() => {
        const y = sectionYs.current[targetSection];
        if (y !== undefined && scrollViewRef.current) {
          scrollViewRef.current.scrollTo({ y: Math.max(0, y - 20), animated: true });
        }
      }, 500);
    }
  }, [targetSection]);

  const PaymentLogos = () => (
    <View>
      <Text style={[s.sectionTitle, { marginBottom: 12, marginTop: 16 }]}>Métodos de pago aceptados</Text>
      <View style={s.paymentGrid}>
        {/* Row 1 */}
        <View style={s.paymentCard}>
          <Text style={{ color: '#1A1F71', fontWeight: '900', fontStyle: 'italic', fontSize: 18 }}>VISA</Text>
        </View>
        <View style={s.paymentCard}>
          <View style={{ alignItems: 'center' }}>
            <View style={s.mcCircles}>
              <View style={[s.mcCircle, { backgroundColor: '#EB001B', right: -5 }]} />
              <View style={[s.mcCircle, { backgroundColor: '#F79E1B', left: -5 }]} />
            </View>
            <Text style={{ fontSize: 7, fontWeight: '700', marginTop: 14, color: '#000' }}>mastercard</Text>
          </View>
        </View>
        <View style={s.paymentCard}>
          <Text style={{ color: '#000', fontWeight: '900', fontSize: 10 }}>DISC<Text style={{color:'#F79E1B'}}>O</Text>VER</Text>
        </View>
        <View style={s.paymentCard}>
          <Text style={{ color: '#003087', fontWeight: '900', fontStyle: 'italic', fontSize: 16, letterSpacing: -0.5 }}>PayPal</Text>
        </View>
        <View style={s.paymentCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="logo-apple" size={16} color="#000" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#000' }}> Pay</Text>
          </View>
        </View>
        
        {/* Row 2 */}
        <View style={s.paymentCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ color: '#4285F4', fontWeight: '700', fontSize: 16, marginRight: 2 }}>G</Text>
            <Text style={{ fontSize: 15, fontWeight: '600', color: '#5F6368' }}>Pay</Text>
          </View>
        </View>
        <View style={s.paymentCard}>
          <Ionicons name="card-outline" size={28} color="#000" />
        </View>
        <View style={s.paymentCard}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: '#000' }}>Efectivo</Text>
        </View>
        <View style={s.paymentCard}>
          <Text style={{ fontSize: 11, fontWeight: '800', color: '#003087' }}>Transferencia</Text>
        </View>
      </View>

      <Text style={[s.sectionTitle, { marginBottom: 12, marginTop: 24 }]}>Certificación de seguridad</Text>
      <View style={s.paymentGrid}>
        {/* Visa Secure */}
        <View style={s.paymentCard}>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: '#1A1F71', fontWeight: '800', fontSize: 12, fontStyle: 'italic' }}>VISA</Text>
            <View style={{ backgroundColor: '#1A1F71', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 2, marginTop: 2 }}>
              <Text style={{ color: '#FFF', fontSize: 8, fontWeight: 'bold' }}>SECURE</Text>
            </View>
          </View>
        </View>
        {/* Mastercard ID Check */}
        <View style={[s.paymentCard, { flexDirection: 'row', gap: 6 }]}>
          <View style={s.mcCirclesSmall}>
            <View style={[s.mcCircleSmall, { backgroundColor: '#EB001B', right: -4 }]} />
            <View style={[s.mcCircleSmall, { backgroundColor: '#F79E1B', left: -4 }]} />
          </View>
          <View style={{ width: 1, height: 16, backgroundColor: '#ddd' }} />
          <Text style={{ fontSize: 11, color: '#555', fontWeight: '600' }}>ID Check</Text>
        </View>
        {/* Amex Safekey */}
        <View style={[s.paymentCard, { flexDirection: 'row', gap: 6 }]}>
          <View style={{ backgroundColor: '#006FCF', padding: 3, borderRadius: 2 }}>
            <Text style={{ color: '#FFF', fontSize: 8, fontWeight: 'bold' }}>AMEX</Text>
          </View>
          <Text style={{ fontSize: 12, color: '#555', fontWeight: '600' }}>SafeKey</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Políticas de Schopy</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
      >
        <View style={s.introBox}>
          <Text style={s.introText}>
            En Schopy, tu satisfacción y seguridad son nuestra máxima prioridad. Conoce nuestras políticas diseñadas para protegerte en cada paso de tu compra.
          </Text>
        </View>

        {/* ── Devoluciones ── */}
        <View style={s.section} onLayout={(e) => sectionYs.current.returns = e.nativeEvent.layout.y}>
          <View style={s.sectionHeader}>
            <View style={s.iconBox}>
              <Ionicons name="return-down-back-outline" size={22} color={colors.primary} />
            </View>
            <Text style={s.sectionTitle}>Política de Devoluciones</Text>
          </View>
          <Text style={s.text}>
            1. Tienes hasta 7 días calendario tras recibir el artículo (y hasta 30 días por defectos cubiertos o no entrega) para solicitar devolución si está defectuoso, dañado o no coincide con lo ofertado.{'\n\n'}
            2. El producto debe devolverse en su estado original, con etiquetas, sellos intactos y empaque de fábrica.{'\n\n'}
            3. Una vez aprobada tu solicitud, te proporcionamos retorno sin costo en casos de falla o error del vendedor. El reembolso se emite a tu método de pago original en 5 a 7 días hábiles tras la verificación (máx. 3 días hábiles).
          </Text>
        </View>

        <View style={s.divider} />

        {/* ── Entrega Rápida ── */}
        <View style={s.section} onLayout={(e) => sectionYs.current.shipping = e.nativeEvent.layout.y}>
          <View style={s.sectionHeader}>
            <View style={s.iconBox}>
              <Ionicons name="flash-outline" size={22} color={colors.primary} />
            </View>
            <Text style={s.sectionTitle}>Envíos y Entrega Rápida</Text>
          </View>
          <Text style={s.text}>
            Nos enorgullecemos de nuestro sistema logístico optimizado.{'\n\n'}
            • Entregas Locales: Procesamos tus pedidos en 24 horas y entregamos en un plazo de 1 a 3 días hábiles.{'\n'}
            • Entregas Internacionales: Trabajamos con casilleros y couriers de primera categoría para garantizar que tu paquete llegue seguro, con tiempos estimados de 5 a 15 días hábiles.{'\n\n'}
            Todos los pedidos cuentan con rastreo en tiempo real directamente desde tu cuenta en la app de Schopy.
          </Text>
        </View>

        <View style={s.divider} />

        {/* ── Pagos Seguros ── */}
        <View style={s.section} onLayout={(e) => sectionYs.current.payments = e.nativeEvent.layout.y}>
          <View style={s.sectionHeader}>
            <View style={s.iconBox}>
              <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
            </View>
            <Text style={s.sectionTitle}>Pagos 100% Seguros</Text>
          </View>
          <Text style={s.text}>
            Todas tus transacciones están encriptadas con tecnología SSL de 256 bits, el mismo estándar que utilizan los bancos internacionales. Nunca almacenamos los datos completos de tu tarjeta.
          </Text>
          
          <PaymentLogos />

          <Text style={[s.text, { marginTop: 16 }]}>
            Además de las principales tarjetas de crédito y débito, ofrecemos opciones de pago alternativas dependiendo de tu región, garantizando flexibilidad y protección en cada transacción contra el fraude no autorizado.
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const getS = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  content: { padding: 20, paddingBottom: 60 },
  introBox: {
    backgroundColor: colors.primaryLight,
    padding: 16,
    borderRadius: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  introText: { fontSize: 14, color: colors.text, lineHeight: 22 },
  section: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, color: colors.textMuted, lineHeight: 24 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 24 },
  
  paymentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  paymentCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 65,
    height: 42,
  },
  paymentImage: {
    width: 45,
    height: 25,
  },
  mcCirclesSmall: { flexDirection: 'row', alignItems: 'center', width: 20, height: 12, justifyContent: 'center' },
  mcCircleSmall: { width: 12, height: 12, borderRadius: 6, position: 'absolute', opacity: 0.8 },
  mcCircles: { flexDirection: 'row', alignItems: 'center', width: 30, height: 18, justifyContent: 'center', position: 'absolute', top: 0 },
  mcCircle: { width: 18, height: 18, borderRadius: 9, position: 'absolute', opacity: 0.8 },
});

export default PoliciesScreen;
