import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

const INTERESTS = [
  { id: 'phones', label: 'Celulares', icon: 'phone-portrait-outline' },
  { id: 'parts', label: 'Componentes', icon: 'hardware-chip-outline' },
  { id: 'laptops', label: 'Laptops', icon: 'laptop-outline' },
  { id: 'audio', label: 'Audio', icon: 'headset-outline' },
  { id: 'gaming', label: 'Gaming', icon: 'game-controller-outline' },
  { id: 'wear', label: 'Wearables', icon: 'watch-outline' },
  { id: 'home', label: 'Hogar', icon: 'home-outline' },
  { id: 'tools', label: 'Herramientas', icon: 'build-outline' },
];

const Chip = ({ icon, label, active, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Ionicons
        name={icon}
        size={15}
        color={active ? '#fff' : colors.primary}
        style={{ marginRight: 6 }}
      />
      <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
    </TouchableOpacity>
  );
};

const InterestsRow = () => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const [selected, setSelected] = useState(['phones', 'parts']);
  const toggle = (id) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {INTERESTS.map(i => {
        return (
          <Chip
            key={i.id}
            icon={i.icon}
            label={i.label}
            active={selected.includes(i.id)}
            onPress={() => toggle(i.id)}
          />
        );
      })}
    </ScrollView>
  );
};

const getStyles = colors => StyleSheet.create({
  row: { paddingVertical: 4, paddingRight: spacing.sm, gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  label: { color: colors.text, fontWeight: '600', fontSize: 12.5 },
  labelActive: { color: '#fff', fontWeight: '700' },
});

export default InterestsRow;
