import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, radius } from '../../theme/spacing';

const METHODS = [
  {
    id: 'card',
    label: 'Tarjeta de Crédito / Débito',
    desc: 'Visa, Mastercard o Amex · local o internacional',
    icon: 'card-outline',
  },
  {
    id: 'transfer',
    label: 'Transferencia BHD / Popular',
    desc: 'Pago móvil instantáneo en RD$',
    icon: 'business-outline',
  },
  {
    id: 'toke',
    label: 'Pago con Toke',
    desc: 'Pago instantáneo desde tu móvil en RD',
    icon: 'phone-portrait-outline',
  },
  {
    id: 'azul',
    label: 'Azul del Popular',
    desc: 'Pasarela segura · Banco Popular',
    icon: 'shield-checkmark-outline',
  },
  {
    id: 'cod',
    label: 'Pago contra Entrega',
    desc: 'Paga al recibir tu paquete en RD',
    icon: 'cash-outline',
  },
];

const PaymentMethodSelector = ({ selected, onSelect }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      {METHODS.map((m) => {
        const active = selected === m.id;
        return (
          <TouchableOpacity
            key={m.id}
            style={[styles.option, active && styles.optionActive]}
            onPress={() => onSelect(m.id)}
            activeOpacity={0.85}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
          >
            <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
              <Ionicons
                name={m.icon}
                size={18}
                color={active ? colors.primary : colors.textSecondary}
              />
            </View>
            <View style={styles.textsCol}>
              <Text style={styles.label} numberOfLines={1}>{m.label}</Text>
              <Text style={styles.desc} numberOfLines={1}>{m.desc}</Text>
            </View>
            <View style={[styles.radio, active && styles.radioActive]}>
              {active && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>
        );
      })}
      <View style={styles.securityRow}>
        <Ionicons name="lock-closed-outline" size={14} color={colors.success} />
        <Text style={styles.securityText}>
          Cifrado SSL · Pago retenido hasta confirmar recepción
        </Text>
      </View>
    </View>
  );
};

const getStyles = (colors) => StyleSheet.create({
  container: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceDim,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryEdge,
  },
  textsCol: { flex: 1, minWidth: 0 },
  label: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13.5,
  },
  desc: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 4,
  },
  securityText: {
    color: colors.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
});

export default React.memo(PaymentMethodSelector);
