import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from "../../theme/ThemeProvider";
import { spacing, radius } from '../../theme/spacing';

const Row = ({ label, value, valueColor, bold, strike }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.row}>
      <Text style={[styles.label, bold && styles.labelBold]}>{label}</Text>
      <Text
        style={[
          styles.value,
          bold && styles.valueBold,
          valueColor && { color: valueColor },
          strike && styles.strike,
        ]}
      >
        {value}
      </Text>
    </View>
  );
};

const PriceSummary = ({ subtotal, discount, shipping, taxes, total }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const isFreeShipping = shipping <= 0;

  return (
    <View style={styles.card}>
      <Row label="Total de productos" value={`$${subtotal.toFixed(2)}`} />

      {discount > 0 && (
        <Row
          label="Descuento de artículo(s)"
          value={`-$${discount.toFixed(2)}`}
          valueColor={colors.primary}
        />
      )}

      <View style={styles.separator} />

      <Row
        label="Subtotal"
        value={`$${Math.max(0, subtotal - discount).toFixed(2)}`}
      />

      <Row
        label="Envío"
        value={isFreeShipping ? 'Gratis' : `$${shipping.toFixed(2)}`}
        valueColor={isFreeShipping ? colors.success : undefined}
      />

      <Row
        label="Impuesto de ventas"
        value={`$${taxes.toFixed(2)}`}
      />

      <View style={styles.totalSeparator} />

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total del pedido</Text>
        <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
      </View>
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13.5,
    fontWeight: '500',
  },
  labelBold: {
    color: colors.text,
    fontWeight: '700',
  },
  value: {
    color: colors.text,
    fontSize: 13.5,
    fontWeight: '600',
  },
  valueBold: {
    fontWeight: '800',
    fontSize: 15,
  },
  strike: {
    textDecorationLine: 'line-through',
    color: colors.textStrike,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  totalSeparator: {
    height: 1.5,
    backgroundColor: colors.borderStrong,
    marginVertical: 6,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  totalLabel: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 16,
  },
  totalValue: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 20,
    letterSpacing: -0.3,
  },
});

export default React.memo(PriceSummary);
