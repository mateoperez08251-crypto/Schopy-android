import React from 'react';
import { Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';

// Mapeo de categoría → icono Ionicons
export const CATEGORY_ICONS = {
  'Todo':        'apps',
  'Electrónica': 'phone-portrait',
  'Hogar':       'home',
  'Moda':        'shirt',
  'Belleza':     'sparkles',
  'Juguetes':    'game-controller',
  'Deportes':    'football',
  'Alimentos':   'fast-food',
  'Libros':      'book',
  'Mascotas':    'paw',
  'Autos':       'car',
  'Salud':       'medkit',
  'Bebés':       'happy',
  'Jardín':      'leaf',
  'Herramientas':'hammer',
  'Música':      'musical-notes',
  'Viajes':      'airplane',
  'Arte':        'color-palette',
  'Oficina':     'briefcase',
};

const getIcon = (label) => CATEGORY_ICONS[label] || 'grid';

const getStyles = (colors) => StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 5,
    marginRight: 14,
    minWidth: 56,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
    maxWidth: 60,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});

const CategoryChip = ({ label, active, onPress }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const icon = getIcon(label);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={styles.wrap}
    >
      <View style={[styles.iconBox, active && styles.iconBoxActive]}>
        <Ionicons
          name={active ? icon : `${icon}-outline`}
          size={20}
          color={active ? '#fff' : colors.textMuted}
        />
      </View>
      <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export default CategoryChip;
