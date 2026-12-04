import React, { useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing } from '../theme/spacing';

const SUBCATS = [
  { id: 'all', label: 'Todos', icon: 'apps', img: null },
  { id: 'offers', label: 'Ofertas', icon: 'flash', img: null },
  { id: 'phones', label: 'Celulares', img: 'https://picsum.photos/seed/phone/200' },
  { id: 'laptops', label: 'Laptops', img: 'https://picsum.photos/seed/laptop/200' },
  { id: 'audio', label: 'Audio', img: 'https://picsum.photos/seed/audio/200' },
  { id: 'gaming', label: 'Gaming', img: 'https://picsum.photos/seed/gaming/200' },
  { id: 'home', label: 'Hogar', img: 'https://picsum.photos/seed/home/200' },
  { id: 'tools', label: 'Herramientas', img: 'https://picsum.photos/seed/tools/200' },
  { id: 'wear', label: 'Wearables', img: 'https://picsum.photos/seed/watch/200' },
];

const Circle = ({ item, active, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity style={styles.cell} onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.ring, active && styles.ringActive]}>
        {item.img ? (
          <Image
            source={{ uri: item.img }}
            style={styles.img}
            accessible={true}
            accessibilityRole="image"
            accessibilityLabel={`Categoría ${item.label}`}
            alt={`Categoría ${item.label}`}
          />
        ) : (
          <View style={styles.iconWrap}>
            <Ionicons name={item.icon} size={22} color={colors.text} />
          </View>
        )}
      </View>
      <View style={[styles.labelWrap, active && styles.labelWrapActive]}>
        <Text
          style={[styles.label, active && styles.labelActive]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const SubcategoryCircles = ({ value, onChange }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const [internal, setInternal] = useState('all');
  const active = value ?? internal;
  const setActive = onChange ?? setInternal;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {SUBCATS.map(c => {
        return (
          <Circle
            key={c.id}
            item={c}
            active={c.id === active}
            onPress={() => setActive(c.id)}
          />
        );
      })}
    </ScrollView>
  );
};

const SIZE = 64;

const getStyles = colors => StyleSheet.create({
  row: { paddingVertical: 4, paddingRight: spacing.md, gap: 14 },
  cell: { alignItems: 'center', marginRight: 14, width: 72 },
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
    overflow: 'hidden',
  },
  ringActive: { borderColor: colors.primary },
  img: { width: '100%', height: '100%' },
  iconWrap: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F0F0',
  },
  labelWrap: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  labelWrapActive: { backgroundColor: colors.text },
  label: { color: colors.text, fontSize: 11.5, fontWeight: '600', textAlign: 'center' },
  labelActive: { color: '#fff', fontWeight: '700' },
});

export default SubcategoryCircles;
