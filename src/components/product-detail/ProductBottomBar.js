import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { THEME } from '../../theme/DetailTheme';

const ProductBottomBar = ({ insets, currentPrice, setVariantAction, setVariantModal, showToast, onChatPress }) => {
  return (
    <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.leftGroup}>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>Precio</Text>
          <Text style={styles.priceValue}>RD${currentPrice?.toFixed(2)}</Text>
        </View>
        <View style={styles.iconButtons}>
          <TouchableOpacity style={styles.btnIcon} onPress={onChatPress}>
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={THEME.textMain} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.rightGroup}>
        <TouchableOpacity 
          style={styles.btnAddCart}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setVariantAction('cart');
            setVariantModal(true);
          }}
        >
          <Ionicons name="cart-outline" size={18} color={THEME.orange} />
          <Text style={styles.btnAddCartText}>Añadir</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.btnBuyNow}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setVariantAction('buy');
            setVariantModal(true);
          }}
        >
          <Text style={styles.btnBuyNowText}>Comprar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bottomBar: { 
    flexDirection: 'row', 
    backgroundColor: '#fff', 
    paddingHorizontal: 16, 
    paddingTop: 12, 
    borderTopWidth: 1, 
    borderTopColor: '#f5f5f5', 
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 10
  },
  leftGroup: {
    flex: 0.8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  priceContainer: {
    justifyContent: 'center'
  },
  priceLabel: {
    fontSize: 10,
    color: '#888',
    fontWeight: '600',
    textTransform: 'uppercase'
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '900',
    color: THEME.orange,
    marginTop: -2
  },
  iconButtons: {
    flexDirection: 'row',
    gap: 8,
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderLeftColor: '#eee'
  },
  btnIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8f8f8',
    alignItems: 'center',
    justifyContent: 'center'
  },
  rightGroup: {
    flex: 1,
    flexDirection: 'row',
    gap: 8
  },
  btnAddCart: { 
    flex: 1, 
    backgroundColor: THEME.lightOrange, 
    flexDirection: 'row',
    height: 46,
    borderRadius: 12, 
    alignItems: 'center', 
    justifyContent: 'center',
    gap: 6
  },
  btnAddCartText: { color: THEME.orange, fontSize: 13, fontWeight: '800' },
  btnBuyNow: { 
    flex: 1.2, 
    backgroundColor: THEME.orange, 
    height: 46,
    borderRadius: 12, 
    alignItems: 'center',
    justifyContent: 'center'
  },
  btnBuyNowText: { color: '#fff', fontSize: 13, fontWeight: '800' },
});

export default ProductBottomBar;
