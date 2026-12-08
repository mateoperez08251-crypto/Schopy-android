import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import {
  TERMS_SECTIONS,
  PRIVACY_SECTIONS,
  DATA_RETENTION_SCHEDULE,
  LEGAL_CONTROLLER,
  LEGAL_POLICY_VERSION,
} from '../config/legalPolicies';

const STITCH_TERMS_ARTICLES = [
  {
    id: 'stitch-t1',
    title: '1. Uso de la plataforma',
    body: 'Al crear una cuenta en Schopy confirmas que tienes al menos 18 años y que la información de entrega y contacto proporcionada es verídica.',
  },
  {
    id: 'stitch-t2',
    title: '2. Tiendas verificadas y pedidos',
    body: 'Schopy conecta compradores con comercios locales verificados en República Dominicana. Cada vendedor garantiza la autenticidad y disponibilidad de sus artículos publicados.',
  },
  {
    id: 'stitch-t3',
    title: '3. Pagos y devoluciones (30 días)',
    body: 'Tus pagos quedan protegidos hasta que confirmas la recepción del pedido. Tienes hasta 30 días para solicitar cambio o reembolso si el producto llega dañado o distinto a lo publicado.',
  },
];

const STITCH_PRIVACY_ARTICLES = [
  {
    id: 'stitch-p1',
    title: '1. Datos que recopilamos',
    body: 'Solo guardamos tu nombre, correo electrónico, teléfono y direcciones de entrega para procesar pedidos, enviarte alertas de envío y personalizar ofertas.',
  },
  {
    id: 'stitch-p2',
    title: '2. Seguridad de tu cuenta',
    body: 'Tus credenciales se cifran en tránsito y en reposo. Nunca compartimos tus datos financieros con terceros ni vendemos tu información personal.',
  },
  {
    id: 'stitch-p3',
    title: '3. Tus derechos y contacto',
    body: 'Puedes actualizar o eliminar tu cuenta en cualquier momento desde Perfil o escribiendo a soporte@schopy.do.',
  },
];

const TermsScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const initialTab = route?.params?.initialTab === 'privacy' ? 'privacy' : 'terms';
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (route?.params?.initialTab === 'privacy' || route?.params?.initialTab === 'terms') {
      setActiveTab(route.params.initialTab);
    }
  }, [route?.params?.initialTab]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <View style={styles.root}>
        {/* Top Contextual Header (sin logo) */}
        <View style={styles.header}>
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Volver atrás"
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.brandTitle}>Schopy</Text>
            <View style={styles.spacer44} />
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.h1} accessibilityRole="header">
              Términos y Privacidad
            </Text>
            <Text style={styles.subtitle}>
              Última actualización: diciembre 2026 · República Dominicana
            </Text>
          </View>

          {/* Segmented Tabs */}
          <View style={styles.tabList} accessibilityRole="tablist">
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'terms' && styles.tabBtnActive]}
              onPress={() => setActiveTab('terms')}
              activeOpacity={0.85}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'terms' }}
            >
              <Text style={[styles.tabLabel, activeTab === 'terms' && styles.tabLabelActive]}>
                Términos de uso
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'privacy' && styles.tabBtnActive]}
              onPress={() => setActiveTab('privacy')}
              activeOpacity={0.85}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'privacy' }}
            >
              <Text style={[styles.tabLabel, activeTab === 'privacy' && styles.tabLabelActive]}>
                Privacidad
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Legal Content Sheet */}
        <View style={styles.sheet}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: 24 + Math.max(insets.bottom, 8) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {activeTab === 'terms' ? (
              <View style={styles.panel}>
                {STITCH_TERMS_ARTICLES.map((art, idx) => (
                  <React.Fragment key={art.id}>
                    <View style={styles.article}>
                      <Text style={styles.articleTitle}>{art.title}</Text>
                      <Text style={styles.articleBody}>{art.body}</Text>
                    </View>
                    {idx < STITCH_TERMS_ARTICLES.length - 1 || TERMS_SECTIONS.length > 0 ? (
                      <View style={styles.divider} />
                    ) : null}
                  </React.Fragment>
                ))}

                {TERMS_SECTIONS.map((s, idx) => (
                  <React.Fragment key={`term-${s.n}`}>
                    <View style={styles.article}>
                      <Text style={styles.articleTitle}>
                        {`${idx + 4}. ${s.title}`}
                      </Text>
                      {s.body.map((p, i) => (
                        <Text key={i} style={styles.articleBody}>
                          {p}
                        </Text>
                      ))}
                    </View>
                    {idx < TERMS_SECTIONS.length - 1 ? <View style={styles.divider} /> : null}
                  </React.Fragment>
                ))}

                <Text style={styles.metaNote}>
                  {`${LEGAL_CONTROLLER.legalEntity} · Versión ${LEGAL_POLICY_VERSION} · ${LEGAL_CONTROLLER.legalEmail}`}
                </Text>
              </View>
            ) : (
              <View style={styles.panel}>
                {STITCH_PRIVACY_ARTICLES.map((art, idx) => (
                  <React.Fragment key={art.id}>
                    <View style={styles.article}>
                      <Text style={styles.articleTitle}>{art.title}</Text>
                      <Text style={styles.articleBody}>{art.body}</Text>
                    </View>
                    {idx < STITCH_PRIVACY_ARTICLES.length - 1 || PRIVACY_SECTIONS.length > 0 ? (
                      <View style={styles.divider} />
                    ) : null}
                  </React.Fragment>
                ))}

                {PRIVACY_SECTIONS.map((s, idx) => (
                  <React.Fragment key={`priv-${s.n}`}>
                    <View style={styles.article}>
                      <Text style={styles.articleTitle}>
                        {`${idx + 4}. ${s.title}`}
                      </Text>
                      {s.body.map((p, i) => (
                        <Text key={i} style={styles.articleBody}>
                          {p}
                        </Text>
                      ))}
                    </View>
                    <View style={styles.divider} />
                  </React.Fragment>
                ))}

                <View style={styles.article}>
                  <Text style={styles.articleTitle}>Plazos exactos de retención de datos</Text>
                  {DATA_RETENTION_SCHEDULE.map((item, idx) => (
                    <React.Fragment key={item.category}>
                      <View style={styles.retentionBlock}>
                        <Text style={styles.retentionCat}>{item.category}</Text>
                        <Text style={styles.retentionPeriod}>{item.period}</Text>
                        <Text style={styles.articleBody}>{item.purpose}</Text>
                      </View>
                      {idx < DATA_RETENTION_SCHEDULE.length - 1 ? (
                        <View style={styles.divider} />
                      ) : null}
                    </React.Fragment>
                  ))}
                </View>

                <Text style={styles.metaNote}>
                  {`Contacto de privacidad: ${LEGAL_CONTROLLER.privacyEmail} · Versión ${LEGAL_POLICY_VERSION}`}
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.acceptBtn}
              activeOpacity={0.85}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.acceptLabel}>Entendido y volver</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    root: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 16,
      gap: 16,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandTitle: {
      color: colors.text,
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '700',
    },
    spacer44: { width: 44, height: 44 },
    titleBlock: { gap: 4 },
    h1: {
      color: colors.text,
      fontSize: 22,
      lineHeight: 28,
      fontWeight: '800',
      letterSpacing: -0.3,
    },
    subtitle: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 16,
    },
    tabList: {
      flexDirection: 'row',
      gap: 4,
      padding: 4,
      borderRadius: 50,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    tabBtn: {
      flex: 1,
      minHeight: 40,
      borderRadius: 50,
      paddingHorizontal: 8,
      paddingVertical: 4,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
    },
    tabBtnActive: {
      backgroundColor: colors.primary,
    },
    tabLabel: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    tabLabelActive: {
      color: '#FFFFFF',
    },
    sheet: {
      flex: 1,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderColor: colors.borderLight,
      paddingHorizontal: 20,
      paddingTop: 24,
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: -4 },
      elevation: 8,
    },
    scroll: { flex: 1 },
    scrollContent: {
      gap: 16,
    },
    panel: { gap: 16 },
    article: { gap: 6 },
    articleTitle: {
      color: colors.text,
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '700',
    },
    articleBody: {
      color: colors.textSecondary,
      fontSize: 14,
      lineHeight: 20,
    },
    divider: {
      height: 1,
      backgroundColor: colors.borderLight,
    },
    retentionBlock: {
      gap: 4,
      paddingVertical: 6,
    },
    retentionCat: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
    },
    retentionPeriod: {
      color: colors.primary,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
    },
    metaNote: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 16,
      textAlign: 'center',
      paddingTop: 8,
    },
    footer: {
      paddingTop: 12,
      paddingBottom: 16,
      backgroundColor: colors.surface,
    },
    acceptBtn: {
      width: '100%',
      minHeight: 48,
      borderRadius: 50,
      backgroundColor: colors.primary,
      paddingHorizontal: 24,
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    acceptLabel: {
      color: '#FFFFFF',
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '600',
    },
  });

export default TermsScreen;
