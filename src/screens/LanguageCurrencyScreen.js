import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';

const LANGUAGES = [
  { code: 'es', label: 'Español', sub: 'Español (RD)' },
  { code: 'en', label: 'English', sub: 'English (US)' },
  { code: 'fr', label: 'Français', sub: 'Français (FR)' },
  { code: 'pt', label: 'Português', sub: 'Português (BR)' },
];

const CURRENCIES = [
  { code: 'DOP', label: 'Peso Dominicano', symbol: 'RD$' },
  { code: 'USD', label: 'Dólar Americano', symbol: 'US$' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
];

const LanguageCurrencyScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const language = useStore((s) => s.language);
  const currency = useStore((s) => s.currency);
  const setLanguage = useStore((s) => s.setLanguage);
  const setCurrency = useStore((s) => s.setCurrency);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Idioma y moneda</Text>
        <View style={styles.iconBtnPlaceholder} />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>Idioma</Text>
        <View style={styles.list}>
          {LANGUAGES.map((lang, idx) => {
            const selected = language === lang.code;
            const last = idx === LANGUAGES.length - 1;
            return (
              <TouchableOpacity
                key={lang.code}
                style={[styles.row, !last && styles.rowSep]}
                activeOpacity={0.85}
                onPress={() => setLanguage(lang.code)}
              >
                <View
                  style={[
                    styles.flagBox,
                    selected && styles.flagBoxActive,
                  ]}
                >
                  <Text style={styles.flagText}>
                    {lang.code.toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>{lang.label}</Text>
                  <Text style={styles.rowSub}>{lang.sub}</Text>
                </View>
                <View
                  style={[
                    styles.radio,
                    selected && styles.radioActive,
                  ]}
                >
                  {selected ? (
                    <Ionicons name="checkmark" size={14} color="#fff" />
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Moneda</Text>
        <View style={styles.list}>
          {CURRENCIES.map((cur, idx) => {
            const selected = currency === cur.code;
            const last = idx === CURRENCIES.length - 1;
            return (
              <TouchableOpacity
                key={cur.code}
                style={[styles.row, !last && styles.rowSep]}
                activeOpacity={0.85}
                onPress={() => setCurrency(cur.code)}
              >
                <View
                  style={[
                    styles.flagBox,
                    selected && styles.flagBoxActive,
                  ]}
                >
                  <Text style={styles.flagText}>{cur.symbol}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>{cur.label}</Text>
                  <Text style={styles.rowSub}>{cur.code}</Text>
                </View>
                <View
                  style={[
                    styles.radio,
                    selected && styles.radioActive,
                  ]}
                >
                  {selected ? (
                    <Ionicons name="checkmark" size={14} color="#fff" />
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.hint}>
          La moneda mostrada se aplica en precios y carrito. Las traducciones
          completas llegarán en próximas versiones.
        </Text>
      </ScrollView>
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
  iconBtnPlaceholder: { width: 40, height: 40 },
  title: { color: colors.text, fontWeight: '700', fontSize: 18 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  sectionLabel: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  rowSep: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  flagBox: {
    width: 44,
    height: 32,
    borderRadius: 6,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  flagBoxActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  flagText: { color: colors.text, fontWeight: '800', fontSize: 12 },
  rowLabel: { color: colors.text, fontWeight: '700', fontSize: 14 },
  rowSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: spacing.md,
    paddingHorizontal: spacing.xs,
    lineHeight: 17,
  },
});

export default LanguageCurrencyScreen;
