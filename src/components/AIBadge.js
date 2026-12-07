import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';

/**
 * Etiqueta obligatoria de transparencia para contenido, respuestas o banners creados con IA.
 */
const AIBadge = React.memo(({ label = 'Generado con IA', showDisclaimer = false, style }) => {
  const { colors } = useTheme();
  const text = showDisclaimer
    ? `${label} — Puede contener imprecisiones`
    : label;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.primarySoft,
          borderColor: colors.primaryEdge,
        },
        style,
      ]}
      accessible={true}
      accessibilityRole="text"
      accessibilityLabel={text}
    >
      <Ionicons name="information-circle-outline" size={12} color={colors.primary} />
      <Text style={[styles.text, { color: colors.primary }]}>{text}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  text: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

export default AIBadge;

