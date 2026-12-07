import React from 'react';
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

const QuickViewModal = ({ product, visible, onClose, onView, onAdd }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  if (!product) return null;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>
              <View style={styles.imgWrap}>
                <Image
                  source={{ uri: product.imageUrl || product.image }}
                  style={styles.img}
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel={product.name || 'Vista rápida de producto'}
                  alt={product.name || 'Vista rápida de producto'}
                />
                {product.originalPrice && (
                  <View style={styles.disc}>
                    <Text style={styles.discText}>
                      -{Math.round(100 - (product.price * 100) / product.originalPrice)}%
                    </Text>
                  </View>
                )}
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
                    {`RD$ ${Number(product.price || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                  </Text>
                  {product.originalPrice && (
                    <Text style={styles.original}>
                      {`RD$ ${Number(product.originalPrice).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
                    </Text>
                  )}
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
                    style={[styles.btn, styles.btnPrimary]}
                    activeOpacity={0.85}
                    onPress={() => {
                      onAdd?.(product);
                      onClose();
                    }}
                  >
                    <Ionicons name="add" size={16} color="#fff" />
                    <Text style={styles.btnPrimaryText}>Agregar</Text>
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
  name: { fontSize: 14, fontWeight: '700', lineHeight: 19, color: colors.text },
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
  sold: { fontSize: 11, color: colors.textMuted },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 },
  price: { fontSize: 18, fontWeight: '800', color: colors.primary },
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
  btnPrimaryText: { color: '#fff', fontWeight: '800', fontSize: 12.5 },
  hint: {
    textAlign: 'center',
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 10,
  },
});

export default QuickViewModal;
