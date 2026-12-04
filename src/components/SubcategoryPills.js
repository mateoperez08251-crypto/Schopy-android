import React from 'react';
import { ScrollView, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

import { useStore } from '../store/useStore';

const SubcategoryPills = ({ category, value, onChange }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const rawCategories = useStore(s => s.rawCategories);

  // Buscar el id del padre
  const parentCat = rawCategories.find(c => c.name === category);
  
  // Buscar subcategorías
  let items = [];
  if (parentCat) {
    const subs = rawCategories.filter(c => c.parentId === parentCat.id).map(c => c.name);
    if (subs.length > 0) {
      items = ['Todos', ...subs];
    }
  }

  if (!items || items.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {items.map(s => {
        return (
          <TouchableOpacity
            key={s}
            style={[styles.pill, value === s && styles.pillActive]}
            onPress={() => onChange?.(s)}
            activeOpacity={0.85}
          >
            <Text style={[styles.label, value === s && styles.labelActive]}>{s}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const getStyles = colors => StyleSheet.create({
  row: { paddingVertical: 4, paddingRight: spacing.md, gap: spacing.sm },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  pillActive: { backgroundColor: colors.text, borderColor: colors.text },
  label: { color: colors.text, fontWeight: '600', fontSize: 12 },
  labelActive: { color: '#fff', fontWeight: '700' },
});

export default SubcategoryPills;
