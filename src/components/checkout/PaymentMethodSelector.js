import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/spacing';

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
];

const PaymentMethodSelector = ({ selected, selectedMethod, onSelect, onSelectMethod }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const activeId = selected ?? selectedMethod ?? 'card';
  const handleSelect = onSelect || onSelectMethod;

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Ionicons name="wallet-outline" size={17} color={colors.primary} />
        <Text style={styles.cardTitle}>Método de pago</Text>
      </View>

      <View style={styles.list}>
        {METHODS.map((m) => {
          const active = activeId === m.id;
          return (
            <TouchableOpacity
              key={m.id}
              style={[styles.option, active && styles.optionActive]}
              onPress={() => handleSelect && handleSelect(m.id)}
              activeOpacity={0.8}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={m.label}
            >
              <View style={[styles.iconBox, active && styles.iconBoxActive]}>
                <Ionicons
                  name={m.icon}
                  size={18}
                  color={active ? colors.primary : colors.textSecondary}
                />
              </View>

              <View style={styles.textCol}>
                <Text style={[styles.label, active && styles.labelActive]}>
                  {m.label}
                </Text>
                <Text style={styles.desc}>{m.desc}</Text>
              </View>

              <Ionicons
                name={active ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={active ? colors.primary : colors.textMuted}
              />
            </TouchableOpacity>
          );
        })}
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
    list: {
      gap: 8,
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    optionActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryTint,
    },
    iconBox: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconBoxActive: {
      backgroundColor: colors.primarySoft,
    },
    textCol: {
      flex: 1,
      gap: 2,
    },
    label: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
    },
    labelActive: {
      color: colors.primaryDark,
    },
    desc: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
  });

export default React.memo(PaymentMethodSelector);
