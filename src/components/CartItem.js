import React, { useRef } from 'react';
import { View, Text, Image, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { radius, spacing } from '../theme/spacing';
import { useStore } from '../store/useStore';
import OptimizedImage from './OptimizedImage';

const CartItem = ({ item, onToggle }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const swipeRef = useRef(null);
  const updateCartQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);

  const renderRight = (progress) => {
    const scale = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0.6, 1],
      extrapolate: 'clamp',
    });
    return (
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() => {
          swipeRef.current?.close();
          removeFromCart(item.id, item.size);
        }}
        activeOpacity={0.85}
      >
        <Animated.View style={{ transform: [{ scale }] }}>
          <Ionicons name="trash-outline" size={24} color="#fff" />
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRight}
      overshootRight={false}
      containerStyle={styles.swipeContainer}
    >
      <View style={[styles.row, !item.isSelected && styles.rowUnselected]}>
        {/* Checkbox */}
        <TouchableOpacity 
          style={[styles.checkbox, item.isSelected && styles.checkboxActive]} 
          onPress={onToggle}
          activeOpacity={0.7}
        >
          {item.isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
        </TouchableOpacity>

        {(item.imageUrl || item.image) ? (
          <OptimizedImage
            uri={item.imageUrl || item.image}
            alt={item.name || 'Producto en carrito'}
            width={240}
            style={[styles.thumb, !item.isSelected && { opacity: 0.6 }]}
          />
        ) : (
          <View style={[styles.thumb, { backgroundColor: '#eee' }, !item.isSelected && { opacity: 0.6 }]} />
        )}
        
        <View style={styles.info}>
          <View style={styles.topLine}>
            <Text style={styles.sku}>#SKU-{item.id.slice(-6).toUpperCase()}</Text>
            <TouchableOpacity
              style={styles.trashBtn}
              onPress={() => removeFromCart(item.id, item.size)}
              hitSlop={6}
            >
              <Ionicons name="trash-outline" size={16} color={colors.dangerStrong} />
            </TouchableOpacity>
          </View>
          
          <Text style={[styles.name, !item.isSelected && { color: colors.textMuted }]} numberOfLines={1}>{item.name}</Text>
          <View style={styles.variantTag}>
            <Text style={styles.size}>Talla: {item.size}</Text>
            {item.color && (
              <View style={[styles.colorDot, { backgroundColor: item.color }]} />
            )}
          </View>

          <View style={styles.bottomLine}>
            <Text style={[styles.price, !item.isSelected && { color: colors.textMuted }]}>RD${item.price.toLocaleString()}</Text>
            
            <View style={styles.qtyRow}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => updateCartQty(item.id, item.size, -1)}
                hitSlop={6}
              >
                <Ionicons name="remove" size={14} color={colors.text} />
              </TouchableOpacity>
              <Text style={styles.qty}>{item.quantity}</Text>
              <TouchableOpacity
                style={[styles.qtyBtn, styles.qtyBtnPlus]}
                onPress={() => updateCartQty(item.id, item.size, 1)}
                hitSlop={6}
              >
                <Ionicons name="add" size={14} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Swipeable>
  );
};

const getStyles = colors => StyleSheet.create({
  swipeContainer: {
    borderRadius: radius.card,
    marginBottom: spacing.md,
    backgroundColor: colors.danger,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  rowUnselected: {
    backgroundColor: colors.background,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  thumb: {
    width: 80,
    height: 80,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  info: { flex: 1, paddingRight: 4 },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sku: { color: colors.textMuted, fontSize: 10, fontWeight: '600', letterSpacing: 0.5 },
  trashBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { color: colors.text, fontWeight: '700', fontSize: 14, marginTop: 1 },
  variantTag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  size: { color: colors.textSecondary, fontSize: 12, fontWeight: '500' },
  colorDot: { width: 8, height: 8, borderRadius: 4, borderWidth: 0.5, borderColor: colors.borderStrong },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: { color: colors.text, fontWeight: '800', fontSize: 15 },
  qtyRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: colors.background, 
    borderRadius: 8, 
    borderWidth: 1, 
    borderColor: colors.border 
  },
  qtyBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnPlus: { 
    backgroundColor: colors.primarySoft, 
    borderTopRightRadius: 7, 
    borderBottomRightRadius: 7 
  },
  qty: { color: colors.text, fontWeight: '700', fontSize: 13, minWidth: 24, textAlign: 'center' },
  deleteBtn: {
    width: 80,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CartItem;
