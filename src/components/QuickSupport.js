import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

const Pill = ({ icon, label, onPress, primary }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity
      style={[styles.pill, primary && styles.pillPrimary]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={[styles.iconWrap, primary && styles.iconWrapPrimary]}>
        <Ionicons
          name={icon}
          size={16}
          color={primary ? '#fff' : colors.primary}
        />
      </View>
      <Text style={[styles.label, primary && styles.labelPrimary]} numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const QuickSupport = ({ onTrack, onIssue, onChat }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.row}>
      <Pill icon="navigate-outline" label="¿Dónde está mi pedido?" onPress={onTrack} />
      <Pill icon="alert-circle-outline" label="Problema con un artículo" onPress={onIssue} />
      <Pill icon="chatbubbles" label="Chat de Soporte" primary onPress={onChat} />
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  pill: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.sm,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapPrimary: { backgroundColor: 'rgba(255,255,255,0.22)' },
  label: {
    color: colors.text,
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 14,
  },
  labelPrimary: { color: '#fff' },
});

export default QuickSupport;
