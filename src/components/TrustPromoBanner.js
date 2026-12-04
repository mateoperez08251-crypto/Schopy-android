import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

const Item = ({ label }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.item}>
      <Ionicons name="checkmark-circle" size={14} color={colors.success} />
      <Text style={styles.itemLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
};

const TrustPromoBanner = ({ onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity style={styles.bar} activeOpacity={0.85} onPress={onPress}>
      <Item label="Envío gratis" />
      <View style={styles.divider} />
      <Item label="Devolución si dañado" />
      <View style={styles.divider} />
      <Item label="$5 crédito por retraso" />
      <Ionicons name="chevron-forward" size={14} color="#999" style={{ marginLeft: 4 }} />
    </TouchableOpacity>
  );
};

const getStyles = colors => StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EE',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: '#FFE4C2',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  itemLabel: { color: colors.success, fontWeight: '700', fontSize: 11, flexShrink: 1 },
  divider: { width: 1, height: 12, backgroundColor: '#E8D6B5' },
});

export default TrustPromoBanner;
