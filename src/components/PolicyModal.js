import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';

const SECURITY_SECTIONS = [
  {
    icon: 'lock-closed',
    title: 'Cifrado HTTPS/TLS y privacidad',
    body: 'Las comunicaciones viajan cifradas bajo HTTPS. Nunca almacenamos los números completos de tu tarjeta en nuestros servidores.',
  },
  {
    icon: 'card',
    title: 'Métodos de pago verificados',
    body: 'Aceptamos Visa, Mastercard, transferencia y pago contra entrega según disponibilidad. El servidor recalcula totales, descuentos y envío en RD$ antes de confirmar.',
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
    title: 'Devoluciones en 30 días calendario',
    body: 'Dispones de 30 días calendario bajo la Ley 358-05 para solicitar devolución gratuita si un artículo llega dañado, con defecto o por no entrega. El reembolso se procesa en 5 días hábiles al método original.',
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
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const isSecurity = type === 'security';
  const sections = isSecurity ? SECURITY_SECTIONS : GUARANTEE_SECTIONS;
  const title = isSecurity ? 'Pagos seguros y privacidad' : 'Garantía y reembolsos Schopy';
  const heroColor = isSecurity ? colors.success : colors.primary;
  const accentColor = isSecurity ? colors.success : colors.primaryAccent || colors.primary;
  const iconBg = isSecurity ? colors.successSoft : colors.primarySoft;
  const onPrimary = colors.onPrimary || '#FFFFFF';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.wrap, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title}
          </Text>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.body,
            { paddingBottom: Math.max(insets.bottom, 42) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.heroBanner, { backgroundColor: heroColor }]}>
            <Ionicons name={isSecurity ? 'shield-checkmark' : 'ribbon'} size={36} color={onPrimary} />
            <Text style={[styles.heroTitle, { color: onPrimary }]}>
              {isSecurity ? 'Tu seguridad es nuestra prioridad' : 'Garantías que protegen cada compra'}
            </Text>
            <Text style={[styles.heroSub, { color: onPrimary }]}>
              {isSecurity
                ? 'Tecnología verificada para proteger cada transacción en RD.'
                : 'Compra con tranquilidad bajo la Ley 358-05. Estamos contigo.'}
            </Text>
          </View>

          {sections.map((sec, i) => (
            <View key={i} style={styles.card}>
              <View style={[styles.cardIcon, { backgroundColor: iconBg }]}>
                <Ionicons name={sec.icon} size={22} color={accentColor} />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{sec.title}</Text>
                <Text style={styles.cardBody}>{sec.body}</Text>
              </View>
            </View>
          ))}

          <View style={styles.footerNote}>
            <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
            <Text style={styles.footerText}>
              {isSecurity
                ? 'Para más información sobre privacidad y tiempos de retención, escribe a privacidad@schopy.app.'
                : 'Las garantías aplican según la Ley 358-05 y términos publicados de Schopy. Contacto: soporte@schopy.app.'}
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      backgroundColor: colors.surface,
      gap: 10,
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text, flex: 1 },
    closeBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: { padding: 16, gap: 12 },
    heroBanner: { borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 4 },
    heroTitle: { fontWeight: '800', fontSize: 17, textAlign: 'center', marginTop: 10 },
    heroSub: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18, opacity: 0.92 },
    card: {
      flexDirection: 'row',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: 14,
      padding: 14,
      gap: 12,
    },
    cardIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardContent: { flex: 1, gap: 3 },
    cardTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    cardBody: { fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 },
    footerNote: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 4,
      padding: 12,
      backgroundColor: colors.surfaceDim,
      borderRadius: 12,
      alignItems: 'flex-start',
    },
    footerText: { fontSize: 12, color: colors.textMuted, lineHeight: 17, flex: 1 },
  });

export default PolicyModal;
