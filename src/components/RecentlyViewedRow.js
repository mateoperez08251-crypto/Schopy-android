import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useTheme } from "../theme/ThemeProvider";
import { useStore } from '../store/useStore';
import OptimizedImage from './OptimizedImage';

const RecentlyViewedRow = ({ onSelect }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const ids = useStore((s) => s.recentlyViewed);
  const products = useStore((s) => s.products);
  const items = ids
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  if (items.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {items.map(p => {
        return (
          <TouchableOpacity
            key={p.id}
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => onSelect?.(p)}
          >
            <OptimizedImage
              uri={p.imageUrl || p.image}
              alt={p.name || 'Producto visto recientemente'}
              width={320}
              style={styles.img}
            />
            <View style={styles.body}>
              <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
              <Text style={styles.price}>${p.price.toFixed(2)}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const getStyles = colors => StyleSheet.create({
  row: { paddingVertical: 8, paddingRight: 16, gap: 10 },
  card: {
    width: 130,
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F3F3F3',
  },
  img: { width: '100%', height: 90, backgroundColor: '#fafafa' },
  body: { padding: 8 },
  name: { fontSize: 11.5, fontWeight: '600', color: colors.text },
  price: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
});

export default RecentlyViewedRow;
