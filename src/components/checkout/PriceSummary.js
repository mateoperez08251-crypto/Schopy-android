import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/spacing';

const fmtRD = (value) =>
  `RD$ ${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const PriceSummary = ({
  subtotal = 0,
  offerSavings = 0,
  discount = 0,
  shipping = 0,
  shippingPending = false,
  taxes = 0,
  total = 0,
  itemCount = 0,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const countLabel =
    itemCount > 0
      ? `Subtotal (${itemCount} ${itemCount === 1 ? 'artículo' : 'artículos'})`
      : 'Subtotal';

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Ionicons name="receipt-outline" size={17} color={colors.primary} />
        <Text style={styles.cardTitle}>Resumen de orden</Text>
      </View>

      <View style={styles.rows}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>{countLabel}</Text>
          <Text style={styles.rowValue}>{fmtRD(subtotal)}</Text>
        </View>

        {offerSavings > 0 && (
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Ahorro en ofertas</Text>
            <Text style={styles.discountValue}>- {fmtRD(offerSavings)}</Text>
          </View>
        )}

        {discount > 0 && (
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Cupón aplicado</Text>
            <Text style={styles.discountValue}>- {fmtRD(discount)}</Text>
          </View>
        )}

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Envío</Text>
          <Text style={!shippingPending && shipping === 0 ? styles.freeValue : styles.rowValue}>
            {shippingPending ? 'Según dirección' : shipping === 0 ? 'Gratis' : fmtRD(shipping)}
          </Text>
        </View>

        {taxes > 0 && (
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Impuestos</Text>
            <Text style={styles.rowValue}>{fmtRD(taxes)}</Text>
          </View>
        )}
      </View>

      <View style={styles.divider} />

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalValue}>{fmtRD(total)}</Text>
      </View>

      <View style={styles.escrowBox}>
        <Ionicons name="shield-checkmark-outline" size={15} color={colors.success} />
        <Text style={styles.escrowText}>
          Pago retenido hasta recibir tu paquete en RD.
        </Text>
      </View>
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    cardTitle: {
      color: colors.text,
      fontSize: 14.5,
      fontWeight: '700',
    },
    rows: {
      gap: 8,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    rowLabel: {
      color: colors.textSecondary,
      fontSize: 13,
    },
    rowValue: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    discountValue: {
      color: colors.success,
      fontSize: 13,
      fontWeight: '700',
    },
    freeValue: {
      color: colors.success,
      fontSize: 13,
      fontWeight: '700',
    },
    divider: {
      height: 1,
      backgroundColor: colors.borderLight,
    },
    totalRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    totalLabel: {
      color: colors.text,
      fontSize: 14.5,
      fontWeight: '700',
    },
    totalValue: {
      color: colors.primary,
      fontSize: 17,
      fontWeight: '800',
    },
    escrowBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.successSoft,
      borderRadius: radius.sm,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    escrowText: {
      flex: 1,
      color: colors.success,
      fontSize: 11.5,
      fontWeight: '600',
    },
  });

export default React.memo(PriceSummary);
