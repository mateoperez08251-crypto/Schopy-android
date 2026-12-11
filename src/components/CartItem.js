import React, { useRef, useMemo } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import OptimizedImage from './OptimizedImage';

const CartItem = ({ item, onToggle, showDivider = false, onOpenDetail, onLimitReached }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const swipeRef = useRef(null);
  const updateCartQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);

  const hasStrike =
    item.originalPrice && Number(item.originalPrice) > Number(item.price || 0);
  const lineKey = item.lineKey || item.cartKey;
  const thumbUri = item.thumbUri || item.imageUrl || item.image;
  const variantLabel = item.variantSummary || item.size || 'Estándar';
  const canIncrement = item.canIncrement !== false;
  const stockIssueLabel = item.isOutOfStock
    ? 'Agotado'
    : item.exceedsStock && typeof item.effectiveStock === 'number'
    ? `Máx. ${item.effectiveStock} disp.`
    : null;
  const lowStockHint =
    !stockIssueLabel &&
    typeof item.effectiveStock === 'number' &&
    item.effectiveStock > 0 &&
    item.effectiveStock <= 10
      ? `Quedan ${item.effectiveStock}`
      : null;

  const handleRemove = () => {
    if (lineKey) {
      removeFromCart(lineKey);
    } else {
      removeFromCart(item.id, item.size);
    }
  };

  const handleDelta = (delta) => {
    if (delta > 0 && !canIncrement) {
      onLimitReached?.(item);
      return;
    }
    const res = lineKey
      ? updateCartQty(lineKey, delta)
      : updateCartQty(item.id, item.size, delta);
    if (res?.capped) {
      onLimitReached?.(item);
    }
  };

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
          handleRemove();
        }}
        activeOpacity={0.85}
      >
        <Animated.View style={{ transform: [{ scale }] }}>
          <Ionicons name="trash-outline" size={22} color="#fff" />
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRight}
      overshootRight={false}
      containerStyle={[styles.swipeContainer, showDivider && styles.itemDivider]}
    >
      <View style={[styles.row, !item.isSelected && styles.rowUnselected]}>
        <TouchableOpacity
          style={[styles.checkbox, item.isSelected && styles.checkboxActive]}
          onPress={onToggle}
          activeOpacity={0.7}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!item.isSelected }}
          accessibilityLabel={`Seleccionar ${item.name}`}
        >
          {item.isSelected && <Ionicons name="checkmark" size={12} color="#fff" />}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onOpenDetail}
          disabled={!onOpenDetail}
          style={styles.thumbWrap}
        >
          {thumbUri ? (
            <OptimizedImage
              uri={thumbUri}
              alt={item.name || 'Producto en carrito'}
              width={240}
              style={[styles.thumb, (!item.isSelected || item.isOutOfStock) && { opacity: 0.6 }]}
            />
          ) : (
            <View
              style={[
                styles.thumb,
                { backgroundColor: colors.surfaceDim },
                (!item.isSelected || item.isOutOfStock) && { opacity: 0.6 },
              ]}
            />
          )}
        </TouchableOpacity>

        <View style={styles.info}>
          <View style={styles.topLine}>
            <Text
              style={[styles.name, !item.isSelected && { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            <TouchableOpacity
              style={styles.trashBtn}
              onPress={handleRemove}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Eliminar ${item.name}`}
            >
              <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.variantPillRow}>
            <View style={styles.variantPill}>
              <Text style={styles.variantPillText} numberOfLines={1}>
                {variantLabel}
              </Text>
            </View>
            {stockIssueLabel ? (
              <View style={styles.stockAlertPill}>
                <Text style={styles.stockAlertText}>{stockIssueLabel}</Text>
              </View>
            ) : lowStockHint ? (
              <Text style={styles.lowStockText}>{lowStockHint}</Text>
            ) : null}
          </View>

          <View style={styles.bottomLine}>
            <View style={styles.priceRow}>
              <Text style={[styles.price, !item.isSelected && { color: colors.textMuted }]}>
                {`RD$ ${Number(item.price || 0).toLocaleString('en-US', {
                  maximumFractionDigits: 2,
                })}`}
              </Text>
              {hasStrike ? (
                <Text style={styles.strikePrice}>
                  {`RD$ ${Number(item.originalPrice).toLocaleString('en-US', {
                    maximumFractionDigits: 2,
                  })}`}
                </Text>
              ) : null}
            </View>

            <View style={styles.qtyRow}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => handleDelta(-1)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Disminuir cantidad"
              >
                <Ionicons name="remove" size={16} color={colors.text} />
              </TouchableOpacity>
              <Text style={styles.qty}>{item.quantity}</Text>
              <TouchableOpacity
                style={[styles.qtyBtn, !canIncrement && styles.qtyBtnDisabled]}
                onPress={() => handleDelta(1)}
                disabled={!canIncrement}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Aumentar cantidad"
                accessibilityState={{ disabled: !canIncrement }}
              >
                <Ionicons
                  name="add"
                  size={16}
                  color={canIncrement ? colors.text : colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Swipeable>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    swipeContainer: {
      backgroundColor: colors.danger,
      overflow: 'hidden',
    },
    itemDivider: {
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      padding: 10,
      gap: 10,
    },
    rowUnselected: {
      backgroundColor: colors.surface,
    },
    checkbox: {
      width: 18,
      height: 18,
      borderRadius: 5,
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    thumbWrap: {
      width: 80,
      height: 96,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: colors.surfaceDim,
    },
    thumb: {
      width: '100%',
      height: '100%',
    },
    info: {
      flex: 1,
      minWidth: 0,
      justifyContent: 'space-between',
      gap: 6,
    },
    topLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
    },
    name: {
      flex: 1,
      color: colors.text,
      fontWeight: '600',
      fontSize: 14,
      lineHeight: 20,
    },
    trashBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    variantPillRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
    },
    variantPill: {
      borderRadius: 50,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 10,
      paddingVertical: 3,
      maxWidth: '100%',
    },
    variantPillText: {
      color: colors.text,
      fontSize: 12,
      lineHeight: 16,
    },
    stockAlertPill: {
      borderRadius: 50,
      backgroundColor: colors.dangerSoft || '#FEE2E2',
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    stockAlertText: {
      color: colors.dangerStrong || colors.danger,
      fontSize: 11,
      fontWeight: '700',
    },
    lowStockText: {
      color: colors.textMuted,
      fontSize: 11,
      fontWeight: '600',
    },
    bottomLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
      paddingTop: 2,
    },
    priceRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 5,
      flexWrap: 'wrap',
      flex: 1,
    },
    price: {
      color: colors.primary,
      fontWeight: '700',
      fontSize: 15,
      lineHeight: 20,
      fontVariant: ['tabular-nums'],
    },
    strikePrice: {
      color: colors.textStrike,
      fontSize: 12,
      lineHeight: 16,
      textDecorationLine: 'line-through',
      fontVariant: ['tabular-nums'],
    },
    qtyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceDim,
      borderRadius: 50,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 3,
      gap: 4,
    },
    qtyBtn: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    qtyBtnDisabled: {
      opacity: 0.4,
    },
    qty: {
      color: colors.text,
      fontWeight: '600',
      fontSize: 12,
      minWidth: 18,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
    },
    deleteBtn: {
      width: 76,
      backgroundColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

export default CartItem;
