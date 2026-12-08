import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme/ThemeProvider';

const ProductBottomBar = ({ insets, setVariantAction, setVariantModal }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  return (
    <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <TouchableOpacity
        style={styles.btnAddCart}
        activeOpacity={0.85}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setVariantAction('cart');
          setVariantModal(true);
        }}
      >
        <Ionicons name="cart-outline" size={18} color={colors.primaryDark} />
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
      paddingHorizontal: 20,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      alignItems: 'center',
      gap: 8,
    },
    btnAddCart: {
      flex: 5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      flexDirection: 'row',
      minHeight: 48,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
    },
    btnAddCartText: {
      color: colors.primaryDark,
      fontSize: 12.5,
      fontWeight: '600',
    },
    btnBuyNow: {
      flex: 7,
      backgroundColor: colors.primary,
      minHeight: 48,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    btnBuyNowText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
    },
  });

export default ProductBottomBar;
