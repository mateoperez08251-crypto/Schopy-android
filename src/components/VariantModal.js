import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import {
  MAX_CART_QTY,
  getProductVariantSchema,
  resolveVariantSelection,
  getStockPoolUsage,
} from '../domain/productVariants';

const VariantModal = ({
  visible,
  onClose,
  product,
  onConfirm,
  actionType = 'cart',
  initialColor = null,
  initialDimensions = {},
  initialQty = 1,
  onOpenSizeGuide,
}) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);

  const [color, setColor] = useState(initialColor || null);
  const [dimensions, setDimensions] = useState(initialDimensions || {});
  const [qty, setQty] = useState(Math.max(1, Number(initialQty) || 1));
  const [missingHighlighted, setMissingHighlighted] = useState(false);

  const thumbScale = useRef(new Animated.Value(1)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const priceScale = useRef(new Animated.Value(1)).current;

  const schema = useMemo(() => getProductVariantSchema(product), [product]);

  const resolved = useMemo(
    () => resolveVariantSelection(product, { color, dimensions }),
    [product, color, dimensions]
  );

  const poolUsage = useMemo(() => {
    if (!product || actionType !== 'cart') return null;
    return getStockPoolUsage(cart, products, product, resolved.color);
  }, [actionType, cart, products, product, resolved.color]);

  const effectiveStock = resolved.effectiveStock;
  const maxAllowedQty = useMemo(() => {
    if (resolved.isOutOfStock) return 0;
    if (actionType === 'cart' && poolUsage) {
      return Math.max(0, Math.min(MAX_CART_QTY, poolUsage.remaining));
    }
    if (typeof effectiveStock === 'number') {
      return Math.max(0, Math.min(MAX_CART_QTY, effectiveStock));
    }
    return MAX_CART_QTY;
  }, [resolved.isOutOfStock, actionType, poolUsage, effectiveStock]);

  useEffect(() => {
    if (!visible || !product) return;
    const availablePrimary = schema.primaryOptions.filter((opt) => !opt.outOfStock);
    const nextColor =
      initialColor ||
      (schema.primaryOptions.length === 1 && availablePrimary.length === 1
        ? availablePrimary[0].id
        : null);

    const nextDims = initialDimensions ? { ...initialDimensions } : {};
    schema.selectableDimensions.forEach((dim) => {
      if (dim.values.length === 1 && !nextDims[dim.key]) {
        nextDims[dim.key] = dim.values[0];
      }
    });

    setColor(nextColor);
    setDimensions(nextDims);

    const safeInitial = Math.max(1, Number(initialQty) || 1);
    const initialResolved = resolveVariantSelection(product, {
      color: nextColor,
      dimensions: nextDims,
    });
    const initPool =
      actionType === 'cart'
        ? getStockPoolUsage(cart, products, product, initialResolved.color)
        : null;
    const cap = initialResolved.isOutOfStock
      ? 1
      : actionType === 'cart' && initPool
      ? Math.max(1, Math.min(MAX_CART_QTY, initPool.remaining || 1))
      : typeof initialResolved.effectiveStock === 'number' && initialResolved.effectiveStock > 0
      ? Math.min(MAX_CART_QTY, initialResolved.effectiveStock)
      : MAX_CART_QTY;

    setQty(Math.min(safeInitial, cap));
    setMissingHighlighted(false);

    Animated.sequence([
      Animated.timing(thumbScale, { toValue: 1.06, duration: 130, useNativeDriver: true }),
      Animated.spring(thumbScale, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();
  }, [
    visible,
    product,
    schema,
    initialColor,
    initialDimensions,
    initialQty,
    actionType,
    cart,
    products,
    thumbScale,
  ]);

  useEffect(() => {
    if (!visible) return;
    Animated.sequence([
      Animated.timing(priceScale, { toValue: 1.08, duration: 90, useNativeDriver: true }),
      Animated.spring(priceScale, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();
  }, [resolved.unitPrice, visible, priceScale]);

  useEffect(() => {
    if (maxAllowedQty > 0 && qty > maxAllowedQty) {
      setQty(maxAllowedQty);
    }
  }, [maxAllowedQty, qty]);

  if (!product) return null;

  const accentText = colors.primaryAccent || colors.primary;
  const onPrimaryColor = colors.onPrimary || '#FFFFFF';
  const isOutOfStock = resolved.isOutOfStock;
  const isPoolFull = !isOutOfStock && actionType === 'cart' && maxAllowedQty <= 0;
  const isBlocked = isOutOfStock || isPoolFull;

  const missingLabels = resolved.missingRequired.map((m) => m.label);
  const selectionSummary =
    missingLabels.length > 0
      ? `Elige: ${missingLabels.join(', ')}`
      : resolved.variantSummary
      ? `Seleccionado: ${resolved.variantSummary}`
      : `Cantidad: ${qty}`;

  const thumbUri = resolved.thumbUri;
  const subtotal = resolved.unitPrice * qty;
  const subtotalFmt = subtotal.toLocaleString('en-US', { maximumFractionDigits: 2 });

  const ctaLabel = isOutOfStock
    ? 'Agotado'
    : isPoolFull
    ? 'Máximo en carrito'
    : missingLabels.length > 0
    ? `Elige ${missingLabels[0].toLowerCase()}`
    : actionType === 'buy'
    ? `Comprar · RD$ ${subtotalFmt}`
    : `Confirmar · RD$ ${subtotalFmt}`;

  const handleConfirm = () => {
    if (isBlocked) return;
    if (missingLabels.length > 0) {
      setMissingHighlighted(true);
      return;
    }
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.96, duration: 90, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 90, useNativeDriver: true }),
    ]).start(() => {
      onConfirm?.({
        color: resolved.color,
        dimensions: resolved.cleanDimensions,
        size: resolved.formattedSize,
        qty,
        resolved,
      });
      onClose?.();
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar selector de opciones"
        />

        <View
          style={[
            styles.sheet,
            {
              maxHeight: Math.round(windowHeight * 0.58),
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>

          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {/* Header compacto */}
            <View style={styles.headerRow}>
              <Animated.View style={[styles.thumbWrap, { transform: [{ scale: thumbScale }] }]}>
                {thumbUri ? (
                  <Image
                    source={{ uri: thumbUri }}
                    alt={product.name || 'Vista previa del producto'}
                    accessibilityLabel={product.name || 'Vista previa del producto'}
                    style={styles.thumbImg}
                    accessible={true}
                    accessibilityRole="image"
                  />
                ) : (
                  <View style={styles.thumbPlaceholder}>
                    <Ionicons name="cube-outline" size={24} color={colors.textMuted} />
                  </View>
                )}
              </Animated.View>

              <View style={styles.headerInfo}>
                <Animated.Text
                  style={[
                    styles.price,
                    { color: accentText, transform: [{ scale: priceScale }] },
                  ]}
                  numberOfLines={1}
                >
                  {`RD$ ${subtotalFmt}`}
                </Animated.Text>

                <Text
                  style={[
                    styles.stockText,
                    {
                      color:
                        isBlocked || (typeof effectiveStock === 'number' && effectiveStock <= 10)
                          ? colors.dangerStrong
                          : colors.success,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {isOutOfStock
                    ? 'Agotado'
                    : isPoolFull
                    ? `Ya tienes los ${effectiveStock} disponibles en tu carrito`
                    : typeof effectiveStock === 'number' && effectiveStock <= 10
                    ? `Solo quedan ${effectiveStock}`
                    : typeof effectiveStock === 'number'
                    ? `Disponibles: ${effectiveStock}`
                    : 'En stock'}
                </Text>

                <Text
                  style={[
                    styles.selectionText,
                    missingHighlighted && missingLabels.length > 0 && { color: colors.dangerStrong },
                  ]}
                  numberOfLines={1}
                >
                  {selectionSummary}
                </Text>
              </View>
            </View>

            {/* Opción principal (Color / Modelo / Estilo / Sabor...) */}
            {schema.primaryOptions.length > 0 && (
              <View style={styles.groupBlock}>
                <Text style={styles.sectionTitle}>
                  {schema.primaryLabel}
                  {resolved.selectedPrimary?.name ? (
                    <Text style={{ color: accentText }}>{`: ${resolved.selectedPrimary.name}`}</Text>
                  ) : missingHighlighted && !resolved.selectedPrimary ? (
                    <Text style={{ color: colors.dangerStrong }}> · Obligatorio</Text>
                  ) : null}
                </Text>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalRow}
                >
                  {schema.primaryOptions.map((c) => {
                    const isSelected = resolved.selectedPrimary?.id === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        disabled={c.outOfStock}
                        activeOpacity={0.82}
                        onPress={() => {
                          setColor(c.id);
                          setMissingHighlighted(false);
                        }}
                        style={[
                          styles.colorChip,
                          isSelected && styles.colorChipActive,
                          c.outOfStock && styles.chipOutOfStock,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`${schema.primaryLabel} ${c.name}${c.outOfStock ? ', agotado' : ''}`}
                        accessibilityState={{ selected: isSelected, disabled: c.outOfStock }}
                      >
                        {c.thumbUri ? (
                          <Image
                            source={{ uri: c.thumbUri }}
                            alt={c.name || 'Opción de producto'}
                            accessibilityLabel={c.name || 'Opción de producto'}
                            style={styles.chipMiniImg}
                          />
                        ) : (
                          <View
                            style={[
                              styles.chipColorDot,
                              { backgroundColor: c.hex || colors.surfaceDim },
                            ]}
                          />
                        )}
                        <Text
                          style={[
                            styles.chipLabel,
                            isSelected && { color: accentText, fontWeight: '700' },
                            c.outOfStock && styles.strikeText,
                          ]}
                          numberOfLines={1}
                        >
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Dimensiones seleccionables (tallas, modelo de equipo, storage, ram, etc.) */}
            {schema.selectableDimensions.map((dim) => {
              const currentVal = resolved.cleanDimensions?.[dim.key] || dimensions?.[dim.key] || null;
              return (
                <View key={dim.key} style={styles.groupBlock}>
                  <View style={styles.dimHeaderRow}>
                    <Text style={styles.sectionTitle}>
                      {dim.label}
                      {currentVal ? (
                        <Text style={{ color: accentText }}>{`: ${currentVal}`}</Text>
                      ) : missingHighlighted && !currentVal ? (
                        <Text style={{ color: colors.dangerStrong }}> · Obligatorio</Text>
                      ) : null}
                    </Text>

                    {dim.key === 'tallas' && typeof onOpenSizeGuide === 'function' && (
                      <TouchableOpacity
                        onPress={() => {
                          onClose?.();
                          onOpenSizeGuide();
                        }}
                        style={styles.sizeGuideBtn}
                        hitSlop={6}
                        accessibilityRole="button"
                        accessibilityLabel="Abrir guía de tallas"
                      >
                        <Ionicons name="resize-outline" size={14} color={accentText} />
                        <Text style={[styles.sizeGuideText, { color: accentText }]}>
                          Guía de tallas
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.optionsWrap}>
                    {dim.values.map((val) => {
                      const active = currentVal === val;
                      return (
                        <TouchableOpacity
                          key={val}
                          activeOpacity={0.82}
                          onPress={() => {
                            setDimensions((prev) => ({ ...prev, [dim.key]: val }));
                            setMissingHighlighted(false);
                          }}
                          style={[styles.dimPill, active && styles.dimPillActive]}
                          accessibilityRole="button"
                          accessibilityLabel={`${dim.label}: ${val}`}
                          accessibilityState={{ selected: active }}
                        >
                          <Text
                            style={[
                              styles.dimPillText,
                              active && { color: onPrimaryColor, fontWeight: '700' },
                            ]}
                          >
                            {val}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })}

            {/* Cantidad */}
            <View style={styles.qtySection}>
              <Text style={styles.sectionTitle}>Cantidad</Text>
              <View style={styles.stepper}>
                <TouchableOpacity
                  onPress={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={isBlocked || qty <= 1}
                  style={[
                    styles.stepperBtn,
                    (isBlocked || qty <= 1) && styles.stepperBtnDisabled,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Disminuir cantidad"
                  accessibilityState={{ disabled: isBlocked || qty <= 1 }}
                >
                  <Ionicons name="remove" size={18} color={colors.text} />
                </TouchableOpacity>

                <Text style={styles.stepperVal}>{qty}</Text>

                <TouchableOpacity
                  onPress={() => setQty((q) => Math.min(maxAllowedQty, q + 1))}
                  disabled={isBlocked || qty >= maxAllowedQty}
                  style={[
                    styles.stepperBtn,
                    (isBlocked || qty >= maxAllowedQty) && styles.stepperBtnDisabled,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Aumentar cantidad"
                  accessibilityState={{ disabled: isBlocked || qty >= maxAllowedQty }}
                >
                  <Ionicons name="add" size={18} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>

            {/* CTA único */}
            <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
              <TouchableOpacity
                style={[styles.confirmBtn, isBlocked && styles.confirmBtnDisabled]}
                activeOpacity={0.85}
                disabled={isBlocked}
                onPress={handleConfirm}
                accessibilityRole="button"
                accessibilityLabel={ctaLabel}
                accessibilityState={{ disabled: isBlocked }}
              >
                <Text
                  style={[
                    styles.confirmBtnText,
                    { color: isBlocked ? colors.textMuted : onPrimaryColor },
                  ]}
                >
                  {ctaLabel}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: colors.overlay,
    },
    sheet: {
      backgroundColor: colors.surfaceElevated || colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
    },
    handleContainer: {
      alignItems: 'center',
      paddingTop: 10,
      paddingBottom: 2,
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
    },
    closeBtn: {
      position: 'absolute',
      top: 10,
      right: 16,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10,
    },
    scrollBody: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      gap: 14,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingRight: 44,
    },
    thumbWrap: {
      width: 60,
      height: 60,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    thumbImg: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    thumbPlaceholder: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerInfo: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    price: {
      fontSize: 20,
      lineHeight: 25,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    stockText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },
    selectionText: {
      fontSize: 12.5,
      lineHeight: 17,
      fontWeight: '500',
      color: colors.textSecondary,
    },
    groupBlock: {
      gap: 8,
    },
    dimHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    sectionTitle: {
      fontSize: 13.5,
      lineHeight: 18,
      fontWeight: '600',
      color: colors.text,
    },
    sizeGuideBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      minHeight: 36,
      paddingHorizontal: 4,
    },
    sizeGuideText: {
      fontSize: 12.5,
      fontWeight: '600',
    },
    horizontalRow: {
      gap: 8,
      paddingBottom: 2,
    },
    colorChip: {
      minHeight: 44,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 12,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    colorChipActive: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    chipOutOfStock: {
      opacity: 0.45,
    },
    chipMiniImg: {
      width: 30,
      height: 30,
      borderRadius: 7,
      resizeMode: 'cover',
      backgroundColor: colors.surface,
    },
    chipColorDot: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
      maxWidth: 140,
    },
    strikeText: {
      textDecorationLine: 'line-through',
    },
    optionsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    dimPill: {
      minWidth: 52,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dimPillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    dimPillText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
    },
    qtySection: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 44,
    },
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 44,
      backgroundColor: colors.surfaceDim,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
    },
    stepperBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepperBtnDisabled: {
      opacity: 0.35,
    },
    stepperVal: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
      minWidth: 28,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
    },
    confirmBtn: {
      minHeight: 48,
      borderRadius: 50,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
    },
    confirmBtnDisabled: {
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
    },
    confirmBtnText: {
      fontSize: 14.5,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
  });

export default VariantModal;
