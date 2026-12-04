import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import CartItem from './CartItem';
import { useTheme } from "../theme/ThemeProvider";

const { height } = Dimensions.get('window');
const ORANGE = '#FF6B00';
const GREEN = '#1E8F24';

const CartModal = ({ visible, onClose, navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const s = getS(colors);

  const insets = useSafeAreaInsets();
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);

  const items = useMemo(() => cart.map((c) => {
    const p = products.find((pr) => pr.id === c.productId);
    return p ? { ...p, size: c.size, quantity: c.quantity } : null;
  }).filter(Boolean), [cart, products]);

  const subtotal = useMemo(() => items.reduce((sum, it) => sum + it.price * it.quantity, 0), [items]);

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={onClose} />
        
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <View style={s.handleContainer}>
            <View style={s.handle} />
          </View>

          <View style={s.header}>
            <Text style={s.title}>Mi carrito ({items.length})</Text>
            <TouchableOpacity onPress={onClose} style={s.closeBtn}>
              <Ionicons name="close" size={24} color="#111" />
            </TouchableOpacity>
          </View>

          {items.length === 0 ? (
            <View style={s.empty}>
              <Ionicons name="cart-outline" size={60} color="#ccc" />
              <Text style={s.emptyText}>Tu carrito está vacío</Text>
              <TouchableOpacity style={s.shopBtn} onPress={onClose}>
                <Text style={s.shopBtnText}>Seguir comprando</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={s.freeShippingBanner}>
                <Ionicons name="bus" size={16} color={GREEN} />
                <Text style={s.freeShippingText}>¡Felicidades! Tienes <Text style={{fontWeight:'bold'}}>Envío Gratis</Text></Text>
              </View>

              <ScrollView style={s.list} showsVerticalScrollIndicator={false}>
                {items.map(item => {
                  return <CartItem key={`${item.id}-${item.size}`} item={item} />;
                })}
              </ScrollView>

              <View style={s.footer}>
                <View style={s.totalRow}>
                  <Text style={s.totalLabel}>Subtotal</Text>
                  <Text style={s.totalValue}>RD${subtotal.toFixed(2)}</Text>
                </View>
                
                <TouchableOpacity 
                  style={s.checkoutBtn} 
                  activeOpacity={0.85} 
                  onPress={() => { onClose(); navigation.navigate('Checkout'); }}
                >
                  <Text style={s.checkoutBtnText}>Continuar al Pago</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const getS = colors => StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: height * 0.85, minHeight: height * 0.5 },
  handleContainer: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  title: { fontSize: 18, fontWeight: '800', color: '#111' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 16, color: '#666', marginTop: 16, marginBottom: 24 },
  shopBtn: { backgroundColor: ORANGE, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 },
  shopBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  freeShippingBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#E8F5E9', padding: 12, marginHorizontal: 16, marginTop: 16, borderRadius: 8 },
  freeShippingText: { color: GREEN, fontSize: 12 },
  list: { padding: 16 },
  footer: { paddingHorizontal: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  totalLabel: { fontSize: 14, color: '#666', fontWeight: '600' },
  totalValue: { fontSize: 20, color: ORANGE, fontWeight: '900' },
  checkoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: ORANGE, paddingVertical: 16, borderRadius: 30, shadowColor: ORANGE, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  checkoutBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});

export default CartModal;
