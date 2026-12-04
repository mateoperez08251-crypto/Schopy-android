import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../../theme/ThemeProvider";
import { spacing, radius } from '../../theme/spacing';

const AddressHeader = ({ address, userName, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  if (!address) return null;

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={onPress}
    >
      <View style={styles.pinWrap}>
        <Ionicons name="location" size={18} color={colors.primary} />
      </View>
      <View style={styles.textsCol}>
        <View style={styles.nameRow}>
          <Ionicons name="person" size={13} color={colors.text} />
          <Text style={styles.name} numberOfLines={1}>
            {userName || 'Mi dirección'}
          </Text>
          {address.phone ? (
            <Text style={styles.phone}>{address.phone}</Text>
          ) : null}
        </View>
        <Text style={styles.street} numberOfLines={1}>
          {address.line || address.street || address.line1 || 'Dirección no configurada'}
        </Text>
        <Text style={styles.city} numberOfLines={2}>
          {[address.sector, address.city, address.state, address.zip]
            .filter(Boolean)
            .join(', ')}
        </Text>
        {address.reference ? (
          <Text style={styles.reference} numberOfLines={2}>
            Ref: {address.reference}
          </Text>
        ) : null}
      </View>
      <Ionicons
        name="chevron-forward"
        size={18}
        color={colors.textMuted}
      />
    </TouchableOpacity>
  );
};

const getStyles = colors => StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.sm,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    marginBottom: spacing.md,
  },
  pinWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textsCol: { flex: 1 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  name: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 13.5,
  },
  phone: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  street: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12.5,
  },
  city: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  reference: {
    color: colors.textMuted,
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 2,
  },
});

export default React.memo(AddressHeader);
