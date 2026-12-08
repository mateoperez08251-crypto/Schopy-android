import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/spacing';

const AddressHeader = ({ address, userName, onPress }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const streetLine = address
    ? [
        address.street || address.address,
        address.sector || address.neighborhood,
        address.city || 'Santo Domingo',
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  const recipientLine = address
    ? [address.recipient || address.fullName || userName, address.phone]
        .filter(Boolean)
        .join(' · ') || 'Destinatario y teléfono de entrega'
    : '';

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <Ionicons name="location-outline" size={17} color={colors.primary} />
          <Text style={styles.cardTitle}>Dirección de entrega</Text>
        </View>
        <TouchableOpacity
          onPress={onPress}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 10, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Cambiar dirección de entrega"
        >
          <Text style={styles.actionLink}>{address ? 'Cambiar' : 'Agregar'}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.innerCard}
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Seleccionar dirección de entrega"
      >
        <View style={styles.iconCircle}>
          <Ionicons
            name={address ? 'home-outline' : 'add-outline'}
            size={16}
            color={colors.primary}
          />
        </View>

        <View style={styles.infoCol}>
          {address ? (
            <>
              <View style={styles.labelRow}>
                <Text style={styles.addrLabel} numberOfLines={1}>
                  {address.label || address.name || 'Casa'}
                </Text>
                {(address.isDefault || address.isPrimary || true) && (
                  <View style={styles.primaryPill}>
                    <Text style={styles.primaryPillText}>Principal</Text>
                  </View>
                )}
              </View>
              <Text style={styles.streetText} numberOfLines={2}>
                {streetLine || 'Dirección de entrega en República Dominicana'}
              </Text>
              <Text style={styles.recipientText} numberOfLines={1}>
                {recipientLine}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.emptyTitle}>Sin dirección seleccionada</Text>
              <Text style={styles.emptySub}>
                Toca aquí para elegir o añadir tu dirección de entrega en RD
              </Text>
            </>
          )}
        </View>

        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </TouchableOpacity>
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
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    titleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    cardTitle: {
      color: colors.text,
      fontSize: 14.5,
      fontWeight: '700',
    },
    actionLink: {
      color: colors.primary,
      fontSize: 12.5,
      fontWeight: '700',
    },
    innerCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.md,
      padding: 12,
    },
    iconCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    infoCol: {
      flex: 1,
      gap: 3,
    },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    addrLabel: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    primaryPill: {
      backgroundColor: colors.primarySoft,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    primaryPillText: {
      color: colors.primary,
      fontSize: 10.5,
      fontWeight: '700',
    },
    streetText: {
      color: colors.textSecondary,
      fontSize: 12.5,
      lineHeight: 17,
    },
    recipientText: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
    },
    emptySub: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 16,
    },
  });

export default React.memo(AddressHeader);
