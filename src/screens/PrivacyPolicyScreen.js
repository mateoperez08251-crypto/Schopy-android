import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius } from '../theme/spacing';
import {
  PRIVACY_SECTIONS,
  DATA_RETENTION_SCHEDULE,
  LEGAL_CONTROLLER,
  LEGAL_LAST_UPDATED,
  LEGAL_POLICY_VERSION,
} from '../config/legalPolicies';

const PrivacyPolicyScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Volver atrás"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title} accessibilityRole="header">
          Política de Privacidad
        </Text>
        <View style={{ width: 40, height: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 32 + Math.max(insets.bottom, 16) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroIcon}>
          <Ionicons name="lock-closed" size={28} color={colors.primary} />
        </View>
        <Text style={styles.heading}>Privacidad y Retención de Datos</Text>
        <Text style={styles.subheading}>
          {LEGAL_CONTROLLER.legalEntity} · Versión {LEGAL_POLICY_VERSION}
        </Text>
        <Text style={styles.intro}>
          Explicamos de forma transparente qué datos recopilamos, durante cuánto tiempo los conservamos y cómo puedes eliminarlos o descargarlos en cualquier momento.
        </Text>

        {PRIVACY_SECTIONS.map((s) => (
          <View key={s.n} style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionBadge}>
                <Text style={styles.sectionBadgeLabel}>{s.n}</Text>
              </View>
              <Text style={styles.sectionTitle}>{s.title}</Text>
            </View>
            {s.body.map((p, i) => (
              <Text key={i} style={styles.paragraph}>
                {p}
              </Text>
            ))}
          </View>
        ))}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionBadge}>
              <Ionicons name="time-outline" size={16} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Plazos Exactos de Retención de Datos</Text>
          </View>
          {DATA_RETENTION_SCHEDULE.map((item) => (
            <View key={item.category} style={styles.retentionItem}>
              <View style={styles.retentionTop}>
                <Text style={styles.retentionCat}>{item.category}</Text>
                <View style={styles.retentionBadge}>
                  <Text style={styles.retentionPeriod}>{item.period}</Text>
                </View>
              </View>
              <Text style={styles.retentionPurpose}>{item.purpose}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.footnote}>
          Contacto de privacidad: {LEGAL_CONTROLLER.privacyEmail} · Última actualización: {LEGAL_LAST_UPDATED}
        </Text>
      </ScrollView>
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
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.background,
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
      marginTop: spacing.xs,
    },
    heading: { color: colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' },
    subheading: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
      marginTop: 4,
    },
    intro: {
      color: colors.textMuted,
      fontSize: 13.5,
      lineHeight: 20,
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
    sectionTitle: { flex: 1, color: colors.primary, fontWeight: '800', fontSize: 15 },
    paragraph: { color: colors.text, fontSize: 13.5, lineHeight: 20, marginBottom: 6 },
    retentionItem: {
      paddingVertical: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    retentionTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: 4,
    },
    retentionCat: { color: colors.text, fontWeight: '700', fontSize: 13, flex: 1 },
    retentionBadge: {
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.pill,
    },
    retentionPeriod: { color: colors.primary, fontWeight: '800', fontSize: 11.5 },
    retentionPurpose: { color: colors.textMuted, fontSize: 12.5, lineHeight: 18 },
    footnote: {
      color: colors.textMuted,
      fontSize: 12,
      textAlign: 'center',
      marginTop: spacing.md,
      lineHeight: 18,
    },
  });

export default PrivacyPolicyScreen;

