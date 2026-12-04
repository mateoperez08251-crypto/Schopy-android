import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius } from '../theme/spacing';
import { FREE_SHIPPING_THRESHOLD } from '../config/constants';

const NOTCH = 22;
const CODE = 'SAVE10';

const FreeShippingCoupon = ({ onCopy, onComplete }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={styles.ticket}>
      <View style={styles.notchLeft} />
      <View style={styles.notchRight} />

      <View style={styles.ribbon}>
        <Text style={styles.ribbonLabel}>BENEFICIO DISPONIBLE</Text>
      </View>

      <View style={styles.head}>
        <View style={styles.truckWrap}>
          <Ionicons name="car" size={34} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>ENVÍO GRATIS</Text>
          <Text style={styles.subtitle}>Para pedidos que superen el mínimo en La Vega</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.codeBox}
        onPress={() => onCopy && onCopy(CODE)}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Copiar código promocional ${CODE}`}
      >
        <View style={styles.codeLeft}>
          <Text style={styles.codeHint}>Código de descuento (10% en artículos seleccionados)</Text>
          <Text style={styles.code}>{CODE}</Text>
        </View>
        <View style={styles.copyChip}>
          <Ionicons name="copy-outline" size={14} color={colors.primary} />
          <Text style={styles.copyChipLabel}>Copiar</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.minRow}>
        <Ionicons name="cart-outline" size={14} color={colors.primary} />
        <Text style={styles.minText}>
          Envío gratis automático en compras ≥ RD${FREE_SHIPPING_THRESHOLD.toLocaleString()}
        </Text>
      </View>

      <View style={styles.howRow}>
        <Ionicons name="checkmark-circle" size={14} color={colors.success} style={{ marginTop: 1 }} />
        <Text style={styles.howText}>
          Sin cuentas atrás artificiales ni cargos ocultos. El envío gratis se aplica automáticamente al alcanzar el monto mínimo en tu carrito.
        </Text>
      </View>

      <TouchableOpacity style={styles.completeBtn} onPress={onComplete} activeOpacity={0.85}>
        <Ionicons name="bag-add-outline" size={16} color="#fff" style={{ marginRight: 8 }} />
        <Text style={styles.completeLabel}>Ir a mi Carrito</Text>
      </TouchableOpacity>
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    ticket: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: spacing.md,
      paddingTop: spacing.lg + 4,
      marginBottom: spacing.md,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
    notchLeft: {
      position: 'absolute',
      left: -NOTCH / 2,
      top: '50%',
      marginTop: -NOTCH / 2,
      width: NOTCH,
      height: NOTCH,
      borderRadius: NOTCH / 2,
      backgroundColor: colors.background,
    },
    notchRight: {
      position: 'absolute',
      right: -NOTCH / 2,
      top: '50%',
      marginTop: -NOTCH / 2,
      width: NOTCH,
      height: NOTCH,
      borderRadius: NOTCH / 2,
      backgroundColor: colors.background,
    },
    ribbon: {
      position: 'absolute',
      top: 10,
      right: 10,
      backgroundColor: colors.primary,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.pill,
    },
    ribbonLabel: { color: '#fff', fontWeight: '900', fontSize: 9.5, letterSpacing: 0.6 },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.md,
    },
    truckWrap: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: colors.text,
      fontWeight: '900',
      fontSize: 20,
      letterSpacing: 0.3,
    },
    subtitle: { color: colors.textMuted, fontSize: 12.5, marginTop: 2 },
    codeBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 10,
      paddingHorizontal: spacing.md,
      backgroundColor: colors.primarySoft,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: colors.primary,
      marginBottom: spacing.md,
    },
    codeLeft: { flex: 1, paddingRight: 8 },
    codeHint: { color: colors.primary, fontSize: 11, fontWeight: '700' },
    code: { color: colors.text, fontSize: 18, fontWeight: '900', letterSpacing: 1, marginTop: 2 },
    copyChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 6,
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    copyChipLabel: { color: colors.primary, fontWeight: '800', fontSize: 11.5 },
    minRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: spacing.sm,
    },
    minText: { color: colors.text, fontSize: 12.5, fontWeight: '700', flex: 1 },
    howRow: {
      flexDirection: 'row',
      gap: 8,
      paddingVertical: 6,
      marginBottom: spacing.sm,
    },
    howText: { flex: 1, color: colors.textMuted, fontSize: 12, lineHeight: 17 },
    completeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingVertical: 14,
      elevation: 4,
    },
    completeLabel: { color: '#fff', fontWeight: '800', fontSize: 14, letterSpacing: 0.3 },
  });

export default FreeShippingCoupon;
