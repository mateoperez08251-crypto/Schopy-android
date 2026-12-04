import React, { useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import OptimizedImage from '../OptimizedImage';

const ProductGallery = ({ images, width, setFullScreenIndex }) => {
  const [page, setPage] = useState(0);

  const onScrollGallery = (e) => {
    const x = e.nativeEvent.contentOffset.x;
    setPage(Math.round(x / width));
  };

  return (
    <View style={styles.gallery}>
      <FlatList
        data={images}
        keyExtractor={(_, i) => `g-${i}`}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollGallery}
        renderItem={({ item, index }) => (
          <TouchableOpacity activeOpacity={0.9} onPress={() => setFullScreenIndex(index)}>
            <OptimizedImage
              uri={item}
              alt={`Foto ${index + 1} del producto`}
              width={900}
              priority={index === 0}
              style={{ width, height: width }}
            />
          </TouchableOpacity>
        )}
      />
      <View style={styles.colorBadge}>
        <Text style={styles.colorBadgeText}>{['Negro', 'Blanco', 'Rojo', 'Azul'][page % 4]}</Text>
      </View>
      <View style={styles.galleryCounter}>
        <Text style={styles.galleryCounterText}>{page + 1}/{images.length}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  gallery: { position: 'relative' },
  galleryCounter: { position: 'absolute', bottom: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  galleryCounterText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  colorBadge: { position: 'absolute', bottom: 12, left: 12, backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.15, shadowRadius: 4, elevation: 4 },
  colorBadgeText: { color: '#222', fontSize: 12, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },
});

export default ProductGallery;
