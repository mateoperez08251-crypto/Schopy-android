import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../../theme/ThemeProvider";
import { spacing, radius } from '../../theme/spacing';

// High-res transparent PNG logos for payment methods
const PAYMENT_LOGOS = {
  visa: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/200px-Visa_Inc._logo.svg.png',
  mastercard: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/200px-Mastercard-logo.svg.png',
  paypal: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/PayPal.svg/200px-PayPal.svg.png',
  applepay: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/Apple_Pay_logo.svg/200px-Apple_Pay_logo.svg.png',
  googlepay: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Google_Pay_Logo.svg/200px-Google_Pay_Logo.svg.png',
};

const METHODS = [
  {
    id: 'card',
    label: 'Tarjeta de Crédito/Débito',
    desc: 'Visa, Mastercard, Amex',
    icon: 'card-outline',
    logos: ['visa', 'mastercard'],
  },
  {
    id: 'paypal',
    label: 'PayPal',
    desc: 'Paga con tu cuenta PayPal',
    icon: 'logo-paypal',
    logos: ['paypal'],
  },
  {
    id: 'applepay',
    label: 'Apple Pay',
    desc: 'Pago rápido y seguro',
    icon: 'logo-apple',
    logos: ['applepay'],
  },
  {
    id: 'googlepay',
    label: 'Google Pay',
    desc: 'Pago con tu cuenta Google',
    icon: 'logo-google',
    logos: ['googlepay'],
  },
  {
    id: 'cod',
    label: 'Pago contra Entrega',
    desc: 'Paga al recibir tu pedido',
    icon: 'cash-outline',
    logos: [],
  },
];

const PaymentMethodSelector = ({ selected, onSelect }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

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
          >
            <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
              <Ionicons
                name={m.icon}
                size={20}
                color={active ? '#fff' : colors.primary}
              />
            </View>
            <View style={styles.textsCol}>
              <Text style={styles.label}>{m.label}</Text>
              <Text style={styles.desc}>{m.desc}</Text>
              {m.logos.length > 0 && (
                <View style={styles.logosRow}>
                  {m.logos.map(key => {
                    return (
                      <View key={key} style={styles.logoWrap}>
                        <Image
                          source={{ uri: PAYMENT_LOGOS[key] }}
                          style={styles.logoImg}
                          resizeMode="contain"
                          accessible={true}
                          accessibilityRole="image"
                          accessibilityLabel={`Logo de pago ${key}`}
                          alt={`Logo de pago ${key}`}
                        />
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
            <View style={[styles.radio, active && styles.radioActive]}>
              {active && (
                <Ionicons name="checkmark" size={14} color="#fff" />
              )}
            </View>
          </TouchableOpacity>
        );
      })}
      {/* Security badges */}
      <View style={styles.securityRow}>
        <Ionicons name="shield-checkmark" size={14} color={colors.success} />
        <Text style={styles.securityText}>
          Tus datos están protegidos con encriptación SSL
        </Text>
      </View>
      <View style={styles.badgesRow}>
        {['visa', 'mastercard', 'paypal', 'applepay', 'googlepay'].map(
          key => {
            return (
              <View key={key} style={styles.badgeWrap}>
                <Image
                  source={{ uri: PAYMENT_LOGOS[key] }}
                  style={styles.badgeImg}
                  resizeMode="contain"
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel={`Método aceptado ${key}`}
                  alt={`Método aceptado ${key}`}
                />
              </View>
            );
          },
        )}
      </View>
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  container: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  optionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primary,
  },
  textsCol: { flex: 1 },
  label: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 14,
  },
  desc: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 1,
  },
  logosRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  logoWrap: {
    height: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#fff',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: {
    width: 36,
    height: 16,
  },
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
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
  },
  securityText: {
    color: colors.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  badgesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  badgeWrap: {
    width: 50,
    height: 30,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeImg: {
    width: 34,
    height: 18,
  },
});

export default React.memo(PaymentMethodSelector);
