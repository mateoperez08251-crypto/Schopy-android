import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import {
  TERMS_SECTIONS,
  LEGAL_LAST_UPDATED,
  LEGAL_POLICY_VERSION,
  LEGAL_CONTROLLER,
} from '../config/legalPolicies';

const TermsScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Términos y Condiciones</Text>
        <View style={{ width: 40, height: 40 }} />
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 100 + Math.max(insets.bottom, 12) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroIcon}>
          <Ionicons name="shield-checkmark" size={28} color={colors.primary} />
        </View>
        <Text style={styles.heading}>Aviso Legal y Condiciones de Uso</Text>
        <Text style={styles.subheading}>
          {LEGAL_CONTROLLER.legalEntity} · Versión {LEGAL_POLICY_VERSION}
        </Text>
        <Text style={styles.intro}>
          Por favor lee estas condiciones antes de registrarte o finalizar una compra. Consulta también nuestra Política de Privacidad y de Reembolso.
        </Text>

        {TERMS_SECTIONS.map(s => {
          return (
            <View key={s.n} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionBadge}>
                  <Text style={styles.sectionBadgeLabel}>{s.n}</Text>
                </View>
                <Text style={styles.sectionTitle}>{s.title}</Text>
              </View>
              {s.body.map((p, i) => {
                return (
                  <Text key={i} style={styles.paragraph}>
                    {p}
                  </Text>
                );
              })}
            </View>
          );
        })}

        <Text style={styles.footnote}>
          Última actualización: {LEGAL_LAST_UPDATED} · {LEGAL_CONTROLLER.location}. Contacto legal: {LEGAL_CONTROLLER.legalEmail}
        </Text>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <TouchableOpacity
          style={styles.acceptBtn}
          activeOpacity={0.85}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="checkmark-circle" size={18} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.acceptLabel}>Entendido y Aceptar</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 16 },
  content: { padding: spacing.md },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  heading: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  subheading: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  intro: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  sectionBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBadgeLabel: { color: colors.primary, fontWeight: '800', fontSize: 13 },
  sectionTitle: {
    flex: 1,
    color: colors.primary,
    fontWeight: '800',
    fontSize: 15,
  },
  paragraph: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 6,
  },
  footnote: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 16,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  acceptLabel: { color: '#fff', fontWeight: '800', fontSize: 16, letterSpacing: 0.3 },
});

export default TermsScreen;
