import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme/ThemeProvider';

const ProductBottomBar = ({
  insets,
  onChatPress,
  onAddToCart,
  onBuyNow,
  currentPrice = 0,
  qty = 1,
  stock = null,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const accentStrong = colors.primaryAccent || colors.primaryDark;
  const onPrimaryColor = colors.onPrimary || '#FFFFFF';
  const isOutOfStock = typeof stock === 'number' && stock <= 0;
  const safeQty = Math.max(1, Number(qty) || 1);
  const subtotal = Number(currentPrice || 0) * safeQty;

  const buyLabel = isOutOfStock
    ? 'Agotado'
    : safeQty > 1
    ? `Comprar · RD$ ${subtotal.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
    : 'Comprar ahora';

  return (
    <View
      style={[
        styles.bottomBar,
        { paddingBottom: Math.max(insets?.bottom || 0, 12) },
      ]}
    >
      <TouchableOpacity
        style={styles.btnChat}
        activeOpacity={0.8}
        delayPressIn={0}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          onChatPress?.();
        }}
        accessibilityRole="button"
        accessibilityLabel="Preguntar a la tienda"
      >
        <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.text} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.btnAddCart, isOutOfStock && styles.btnAddCartDisabled]}
        activeOpacity={0.85}
        delayPressIn={0}
        disabled={isOutOfStock}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onAddToCart?.();
        }}
        accessibilityRole="button"
        accessibilityLabel="Añadir al carrito"
        accessibilityState={{ disabled: isOutOfStock }}
      >
        <Ionicons
          name="cart-outline"
          size={17}
          color={isOutOfStock ? colors.textMuted : accentStrong}
        />
        <Text
          style={[
            styles.btnAddCartText,
            { color: isOutOfStock ? colors.textMuted : accentStrong },
          ]}
          numberOfLines={1}
        >
          Al carrito
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.btnBuyNow, isOutOfStock && styles.btnBuyNowDisabled]}
        activeOpacity={0.85}
        delayPressIn={0}
        disabled={isOutOfStock}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
          onBuyNow?.();
        }}
        accessibilityRole="button"
        accessibilityLabel={buyLabel}
        accessibilityState={{ disabled: isOutOfStock }}
      >
        <Text
          style={[
            styles.btnBuyNowText,
            { color: isOutOfStock ? colors.textMuted : onPrimaryColor },
          ]}
          numberOfLines={1}
        >
          {buyLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    bottomBar: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      alignItems: 'center',
      gap: 8,
    },
    btnChat: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    btnAddCart: {
      flex: 4.5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      flexDirection: 'row',
      minHeight: 48,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 12,
    },
    btnAddCartDisabled: {
      backgroundColor: colors.surfaceDim,
      borderColor: colors.border,
      opacity: 0.55,
    },
    btnAddCartText: {
      fontSize: 13,
      fontWeight: '700',
    },
    btnBuyNow: {
      flex: 6.5,
      backgroundColor: colors.primary,
      minHeight: 48,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    btnBuyNowDisabled: {
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
    },
    btnBuyNowText: {
      fontSize: 14,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
  });

export default ProductBottomBar;
