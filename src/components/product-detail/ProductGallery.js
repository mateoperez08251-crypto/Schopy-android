import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';
import OptimizedImage from '../OptimizedImage';

const ProductGallery = ({ images, width, setFullScreenIndex, badgeLabel }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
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
      <View style={styles.bottomOverlays} pointerEvents="none">
        <View style={styles.summaryPill}>
          <Ionicons name="document-text-outline" size={14} color={colors.primary} />
          <Text style={styles.summaryPillText} numberOfLines={1}>
            {badgeLabel || 'Calidad verificada RD'}
          </Text>
        </View>
        <View style={styles.galleryCounter}>
          <Ionicons name="images-outline" size={15} color={colors.text} />
          <Text style={styles.galleryCounterText}>{`${page + 1} / ${images.length}`}</Text>
        </View>
      </View>
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    gallery: { position: 'relative', backgroundColor: colors.surfaceDim },
    bottomOverlays: {
      position: 'absolute',
      bottom: 16,
      left: 20,
      right: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    summaryPill: {
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 50,
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    summaryPillText: {
      color: colors.text,
      fontSize: 11,
      fontWeight: '700',
    },
    galleryCounter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 50,
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    galleryCounterText: {
      color: colors.text,
      fontSize: 11,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
  });

export default ProductGallery;
