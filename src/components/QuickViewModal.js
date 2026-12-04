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
                  <Text style={styles.price}>${product.price.toFixed(2)}</Text>
                  {product.originalPrice && (
                    <Text style={styles.original}>${product.originalPrice}</Text>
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
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: 300,
    backgroundColor: '#fff',
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 30 },
    elevation: 16,
  },
  imgWrap: { height: 180, backgroundColor: '#FAFAFA', position: 'relative' },
  img: { width: '100%', height: '100%' },
  disc: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: colors.dangerStrong,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  discText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  body: { padding: 16 },
  name: { fontSize: 14, fontWeight: '700', lineHeight: 18, color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primaryTint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  metaText: { fontSize: 11, color: colors.text, fontWeight: '700' },
  sold: { fontSize: 11, color: colors.textMuted },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 },
  price: { fontSize: 18, fontWeight: '800', color: colors.text },
  original: {
    fontSize: 11,
    color: colors.textStrike,
    textDecorationLine: 'line-through',
  },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 11,
    borderRadius: 12,
  },
  btnGhost: { backgroundColor: '#F5F5F5' },
  btnGhostText: { color: colors.text, fontWeight: '700', fontSize: 12.5 },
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
