import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

const ITEMS = [
  {
    id: 'security',
    icon: 'shield-checkmark',
    title: 'Seguridad y Privacidad',
    text: 'Tus datos personales y pagos están protegidos con encriptación de alta seguridad.',
  },
  {
    id: 'delivery',
    icon: 'car',
    title: 'Entrega Rápida en La Vega',
    text: 'Compromiso de entrega inmediata en La Vega, RD. Reembolso total si el artículo llega dañado.',
  },
  {
    id: 'refund',
    icon: 'medal',
    title: 'Garantía 100% y Reembolso',
    text: 'Garantía de devolución si el producto no coincide con la descripción o presenta fallas técnicas.',
  },
];

const ServicesBanner = () => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Servicios y Garantías</Text>
      {ITEMS.map((it, i) => {
        return (
          <View
            key={it.id}
            style={[styles.row, i < ITEMS.length - 1 && styles.rowDivider]}
          >
            <View style={styles.icon}>
              <Ionicons name={it.icon} size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{it.title}</Text>
              <Text style={styles.text}>{it.text}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  card: {
    backgroundColor: '#FAFAFA',
    borderRadius: radius.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heading: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 13, marginBottom: 2 },
  text: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
});

export default ServicesBanner;
