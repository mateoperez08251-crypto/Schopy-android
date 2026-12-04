import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { radius, spacing } from '../theme/spacing';

export const PromoBannerLarge = ({ onShop }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.large}>
      <View style={styles.largeText}>
        <Text style={styles.largeTitle}>Get Your{'\n'}Special Sale{'\n'}Up to 40%</Text>
        <TouchableOpacity style={styles.shopBtn} onPress={onShop} activeOpacity={0.85}>
          <Text style={styles.shopLabel}>Shop Now</Text>
        </TouchableOpacity>
      </View>
      <Image
        source={{ uri: 'https://picsum.photos/seed/promo/400/500' }}
        style={styles.largeImg}
        accessible={true}
        accessibilityRole="image"
        accessibilityLabel="Imagen promocional de ofertas especiales"
        alt="Imagen promocional de ofertas especiales"
      />
    </View>
  );
};

export const PromoBannerCompact = ({ onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity style={styles.compact} activeOpacity={0.9} onPress={onPress}>
      <Text style={styles.compactPercent}>40%</Text>
      <Text style={styles.compactCopy}>Get Your Special{'\n'}Sale Up To</Text>
      <View style={styles.compactArrow}>
        <Ionicons name="chevron-forward" size={20} color={colors.primary} />
      </View>
    </TouchableOpacity>
  );
};

const getStyles = colors => StyleSheet.create({
  large: {
    backgroundColor: colors.primary,
    borderRadius: radius.card,
    flexDirection: 'row',
    overflow: 'hidden',
    height: 160,
    alignItems: 'center',
  },
  largeText: { flex: 1, padding: spacing.md, justifyContent: 'space-between', height: '100%' },
  largeTitle: { color: '#fff', fontWeight: '800', fontSize: 18, lineHeight: 22 },
  shopBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  shopLabel: { color: colors.text, fontWeight: '700', fontSize: 13 },
  largeImg: { width: 150, height: '100%', resizeMode: 'cover' },
  compact: {
    backgroundColor: colors.primary,
    borderRadius: radius.card,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    height: 90,
  },
  compactPercent: { color: '#fff', fontWeight: '800', fontSize: 30, marginRight: spacing.md },
  compactCopy: { color: '#fff', fontWeight: '600', flex: 1, fontSize: 14, lineHeight: 18 },
  compactArrow: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
