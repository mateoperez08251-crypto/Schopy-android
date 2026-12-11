import React, { useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { resolveQuickAdd } from '../domain/productVariants';

const QuickViewModal = ({ product, visible, onClose, onView, onAdd }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = useMemo(() => getStyles(colors), [colors]);

  const quickAdd = useMemo(() => (product ? resolveQuickAdd(product) : null), [product]);

  if (!product) return null;
  const imgUri =
    quickAdd?.resolved?.thumbUri ||
    product.imageUrl ||
    product.image ||
    (Array.isArray(product.images) ? product.images[0] : '') ||
    '';
  const priceNum = Number(quickAdd?.resolved?.unitPrice ?? product.price ?? 0);
  const origNum = Number(quickAdd?.resolved?.originalPrice ?? product.originalPrice ?? 0);
  const hasValidOriginal = origNum > priceNum && origNum > 0;
  const discount = hasValidOriginal ? Math.round(100 - (priceNum * 100) / origNum) : 0;
  const isOutOfStock = quickAdd?.status === 'out_of_stock';
  const needsSelection = quickAdd?.status === 'needs_selection';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>
              <View style={styles.imgWrap}>
                {imgUri ? (
                  <Image
                    source={{ uri: imgUri }}
                    alt={product.name || 'Vista rápida de producto'}
                    accessibilityLabel={product.name || 'Vista rápida de producto'}
                    style={styles.img}
                    accessible={true}
                    accessibilityRole="image"
                  />
                ) : (
                  <View style={styles.imgFallback}>
                    <Ionicons name="image-outline" size={28} color={colors.textMuted} />
                  </View>
                )}
                {hasValidOriginal ? (
                  <View style={styles.disc}>
                    <Text style={styles.discText}>-{discount}%</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.body}>
                <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
                <View style={styles.metaRow}>
                  <View style={styles.metaChip}>
                    <Ionicons name="star" size={11} color={colors.primary} />
                    <Text style={styles.metaText}>
                      {product.rating != null && !isNaN(product.rating) ? Number(product.rating).toFixed(1) : '0'}
                    </Text>
                  </View>
                  {product.sold > 50 && (
                    <Text style={styles.sold}>🔥 {product.sold.toLocaleString()} vendidos</Text>
                  )}
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>
                    {`RD$ ${priceNum.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                  </Text>
                  {hasValidOriginal ? (
                    <Text style={styles.original}>
                      {`RD$ ${origNum.toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[styles.btn, styles.btnGhost]}
                    activeOpacity={0.85}
                    onPress={() => {
                      onClose();
                      onView?.(product);
                    }}
                  >
                    <Text style={styles.btnGhostText}>Ver detalle</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.btn, styles.btnPrimary, isOutOfStock && styles.btnDisabled]}
                    activeOpacity={0.85}
                    disabled={isOutOfStock}
                    onPress={() => {
                      if (isOutOfStock) return;
                      onAdd?.(product, quickAdd);
                      onClose();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isOutOfStock
                        ? `${product.name}, agotado`
                        : needsSelection
                        ? `Elegir opciones de ${product.name}`
                        : `Agregar ${product.name} al carrito`
                    }
                    accessibilityState={{ disabled: isOutOfStock }}
                  >
                    <Ionicons
                      name={isOutOfStock ? 'ban-outline' : needsSelection ? 'options-outline' : 'add'}
                      size={16}
                      color="#fff"
                    />
                    <Text style={styles.btnPrimaryText}>
                      {isOutOfStock ? 'Agotado' : needsSelection ? 'Elegir' : 'Agregar'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.hint}>Mantén presionado · Suelta para cerrar</Text>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const getStyles = colors => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: 310,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOpacity: 0.22,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 16,
  },
  imgWrap: { height: 186, backgroundColor: colors.surfaceDim, position: 'relative' },
  img: { width: '100%', height: '100%' },
  imgFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  disc: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 50,
  },
  discText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  body: { padding: 16 },
  name: { fontSize: 16, fontWeight: '700', lineHeight: 22, color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 50,
  },
  metaText: { fontSize: 11, color: colors.primary, fontWeight: '700' },
  sold: { fontSize: 12, color: colors.textMuted },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 },
  price: { fontSize: 20, fontWeight: '700', color: colors.primary },
  original: {
    fontSize: 12,
    color: colors.textStrike,
    textDecorationLine: 'line-through',
  },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 44,
    paddingVertical: 10,
    borderRadius: 50,
  },
  btnGhost: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryEdge,
  },
  btnGhostText: { color: colors.primary, fontWeight: '700', fontSize: 12.5 },
  btnPrimary: { backgroundColor: colors.primary },
  btnDisabled: { backgroundColor: colors.borderStrong, opacity: 0.7 },
  btnPrimaryText: { color: '#fff', fontWeight: '800', fontSize: 12.5 },
  hint: {
    textAlign: 'center',
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 10,
  },
});

export default QuickViewModal;
