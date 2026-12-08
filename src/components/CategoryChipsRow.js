import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import CategoryChip from './CategoryChip';
import { useStore } from '../store/useStore';

const CategoryChipsRow = React.memo(({ active, onChange }) => {
  const categories = useStore(s => s.categories);
  
  return (
    <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.row}
  >
    {categories.map((c) => (
      <CategoryChip
        key={c}
        label={c}
        active={c === active}
        onPress={() => onChange(c)}
      />
    ))}
  </ScrollView>
  );
});

const styles = StyleSheet.create({
  row: { paddingVertical: 4, paddingHorizontal: 20 },
});

export default CategoryChipsRow;
