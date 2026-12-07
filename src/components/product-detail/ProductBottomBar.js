import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme/ThemeProvider';

const ProductBottomBar = ({ insets, currentPrice, setVariantAction, setVariantModal, onChatPress }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.leftGroup}>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>Precio</Text>
          <Text style={styles.priceValue} numberOfLines={1}>
            {`RD$ ${Number(currentPrice || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
          </Text>
        </View>
        <View style={styles.iconButtons}>
          <TouchableOpacity
            style={styles.btnIcon}
            onPress={onChatPress}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Chatear con la tienda"
          >
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.rightGroup}>
        <TouchableOpacity
          style={styles.btnAddCart}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setVariantAction('cart');
            setVariantModal(true);
          }}
        >
          <Ionicons name="cart-outline" size={18} color={colors.primary} />
          <Text style={styles.btnAddCartText}>Al carrito</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.btnBuyNow}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setVariantAction('buy');
            setVariantModal(true);
          }}
        >
          <Text style={styles.btnBuyNowText}>Comprar ahora</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const getStyles = (colors) => StyleSheet.create({
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
    gap: 10,
  },
  leftGroup: {
    flex: 0.78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceContainer: {
    justifyContent: 'center',
    flexShrink: 1,
  },
  priceLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
    marginTop: 1,
  },
  iconButtons: {
    flexDirection: 'row',
    gap: 8,
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderLeftColor: colors.borderLight,
  },
  btnIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceDim,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightGroup: {
    flex: 1.25,
    flexDirection: 'row',
    gap: 8,
  },
  btnAddCart: {
    flex: 1,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryEdge,
    flexDirection: 'row',
    minHeight: 48,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
  },
  btnAddCartText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  btnBuyNow: {
    flex: 1.25,
    backgroundColor: colors.primary,
    minHeight: 48,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  btnBuyNowText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
});

export default ProductBottomBar;
