import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Modal, Dimensions, ScrollView, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const { height } = Dimensions.get('window');
const ORANGE = '#BF4300';
const GREEN = '#1B7A46';
const SIZES = ['S', 'M', 'L', 'XL'];
const COLORS = [
  { name: 'Negro', hex: '#111111' },
  { name: 'Blanco', hex: '#FFFFFF' },
  { name: 'Rojo', hex: '#D32F2F' },
  { name: 'Azul', hex: '#1976D2' },
];

const SIZE_GUIDE = [
  { us: 'S (4-6)', eu: '34-36', dom: 'P (Pequeño)', val: 'S' },
  { us: 'M (8-10)', eu: '38-40', dom: 'M (Mediano)', val: 'M' },
  { us: 'L (12-14)', eu: '42-44', dom: 'G (Grande)', val: 'L' },
  { us: 'XL (16-18)', eu: '46-48', dom: 'XG (Extragrande)', val: 'XL' },
];

const VariantModal = ({ visible, onClose, product, onConfirm, actionType, initialSize, initialColor }) => {
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState(initialSize || 'L');
  const [color, setColor] = useState(initialColor || 'Negro');
  const [qty, setQty] = useState(1);
  const [upsell, setUpsell] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  const thumbScale = useRef(new Animated.Value(1)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const priceScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      if (initialSize) setSize(initialSize);
      if (initialColor) setColor(initialColor);
      Animated.sequence([
        Animated.timing(thumbScale, { toValue: 1.1, duration: 150, useNativeDriver: true }),
        Animated.spring(thumbScale, { toValue: 1, friction: 4, useNativeDriver: true })
      ]).start();
    }
  }, [visible, initialSize, initialColor]);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(priceScale, { toValue: 1.2, duration: 100, useNativeDriver: true }),
      Animated.spring(priceScale, { toValue: 1, friction: 4, useNativeDriver: true })
    ]).start();
  }, [currentPrice]);

  const handleConfirm = () => {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start(() => {
      onConfirm(size, color, qty, false);
      onClose();
    });
  };

  if (!product) return null;

  const btnText = actionType === 'buy' ? 'Pagar Ahora' : 'Confirmar y Añadir';
  const cover = product.imageUrl || product.image;

  const selectedColorData = product.colores?.find(c => c.id === color || c.nombre === color);
  const currentPrice = selectedColorData?.price || product.price;

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={onClose} />
        
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <View style={s.handleContainer}>
            <View style={s.handle} />
          </View>
          <TouchableOpacity onPress={onClose} style={s.closeBtn}>
            <Ionicons name="close" size={24} color="#111" />
          </TouchableOpacity>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
            {/* Header info */}
            <View style={s.headerRow}>
              {cover ? (
                <Animated.Image
                  source={{ uri: cover }}
                  style={[s.thumb, { transform: [{ scale: thumbScale }] }]}
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel={product.name || 'Vista previa del producto'}
                  alt={product.name || 'Vista previa del producto'}
                />
              ) : (
                <Animated.View style={[s.thumb, { backgroundColor: '#eee', transform: [{ scale: thumbScale }] }]} />
              )}
              <View style={s.headerInfo}>
                <Animated.View style={{ transform: [{ scale: priceScale }] }}>
                  <Text style={s.price}>RD${currentPrice?.toFixed(2)}</Text>
                  {selectedColorData?.price && (
                    <View style={s.priceBadge}>
                      <Text style={s.priceBadgeText}>Precio de modelo</Text>
                    </View>
                  )}
                </Animated.View>
                {typeof product.stock === 'number' && (
                  <View style={{ marginTop: 4 }}>
                    <Text style={s.stock}>
                      {product.stock > 0 ? `Disponibles en tienda: ${product.stock}` : 'Sin stock disponible'}
                    </Text>
                  </View>
                )}
                <Text style={s.selection}>Seleccionado: {color}, Talla {size}</Text>
              </View>
            </View>

            {/* Colors */}
            <Text style={s.sectionTitle}>Color</Text>
            <View style={s.optionsRow}>
              {COLORS.map((c) => (
                <TouchableOpacity
                  key={c.name}
                  style={[s.colorCircleWrap, color === c.name && s.colorCircleWrapActive]}
                  onPress={() => setColor(c.name)}
                  activeOpacity={0.8}
                >
                  <View style={[s.colorCircle, { backgroundColor: c.hex }, c.hex === '#FFFFFF' && { borderWidth: 1, borderColor: '#E0E0E0' }]} />
                  {color === c.name && (
                    <View style={s.colorCheck}>
                      <Ionicons name="checkmark" size={12} color={c.hex === '#FFFFFF' ? '#000' : '#FFF'} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            {/* Sizes */}
            <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 4}}>
              <Text style={[s.sectionTitle, { marginBottom: 0, marginTop: 0 }]}>Talla</Text>
              <TouchableOpacity onPress={() => setShowSizeGuide(true)} style={{flexDirection: 'row', alignItems: 'center'}}>
                <Ionicons name="information-circle-outline" size={14} color="#666" style={{marginRight: 4}} />
                <Text style={{color: '#666', fontSize: 13, textDecorationLine: 'underline'}}>Guía de tallas</Text>
              </TouchableOpacity>
            </View>
            <View style={s.optionsRow}>
              {SIZES.map((sz) => (
                <TouchableOpacity
                  key={sz}
                  style={[s.optionBtn, size === sz && s.optionBtnActive]}
                  onPress={() => setSize(sz)}
                >
                  <Text style={[s.optionText, size === sz && s.optionTextActive]}>{sz}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Quantity */}
            <View style={s.qtySection}>
              <Text style={s.sectionTitle}>Cantidad</Text>
              <View style={s.stepper}>
                <TouchableOpacity onPress={() => setQty(Math.max(1, qty - 1))} style={s.stepperBtn}>
                  <Ionicons name="remove" size={20} color="#111" />
                </TouchableOpacity>
                <Text style={s.stepperVal}>{qty}</Text>
                <TouchableOpacity onPress={() => setQty(qty + 1)} style={s.stepperBtn}>
                  <Ionicons name="add" size={20} color="#111" />
                </TouchableOpacity>
              </View>
            </View>

            <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
              <TouchableOpacity
                style={s.confirmBtn}
                activeOpacity={0.85}
                onPress={handleConfirm}
              >
                <Text style={s.confirmBtnText}>{btnText}</Text>
                {actionType === 'buy' && <Ionicons name="flash" size={18} color="#fff" />}
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
        </View>
      </View>

      {/* SIZE GUIDE MODAL */}
      <Modal visible={showSizeGuide} animationType="fade" transparent={true} onRequestClose={() => setShowSizeGuide(false)}>
        <View style={s.overlay}>
          <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={() => setShowSizeGuide(false)} />
          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={s.handleContainer}><View style={s.handle} /></View>
            <TouchableOpacity onPress={() => setShowSizeGuide(false)} style={s.closeBtn}>
              <Ionicons name="close" size={24} color="#111" />
            </TouchableOpacity>
            
            <View style={{padding: 20}}>
              <Text style={{fontSize: 18, fontWeight: '800', marginBottom: 16}}>Guía de Tallas</Text>
              
              <View style={{flexDirection: 'row', backgroundColor: '#F5F5F5', padding: 12, borderRadius: 8, marginBottom: 8}}>
                <Text style={{flex: 1, fontWeight: '700', fontSize: 12}}>Rep. Dom.</Text>
                <Text style={{flex: 1, fontWeight: '700', fontSize: 12}}>US</Text>
                <Text style={{flex: 1, fontWeight: '700', fontSize: 12}}>Europa</Text>
              </View>

              {SIZE_GUIDE.map((row) => (
                <TouchableOpacity 
                  key={row.val} 
                  style={{flexDirection: 'row', padding: 12, borderBottomWidth: 1, borderBottomColor: '#E0E0E0', alignItems: 'center'}}
                  onPress={() => {
                    setSize(row.val);
                    setShowSizeGuide(false);
                  }}
                >
                  <Text style={{flex: 1, fontSize: 13, fontWeight: size === row.val ? '800' : '500', color: size === row.val ? ORANGE : '#111'}}>{row.dom}</Text>
                  <Text style={{flex: 1, fontSize: 13, color: '#666'}}>{row.us}</Text>
                  <Text style={{flex: 1, fontSize: 13, color: '#666'}}>{row.eu}</Text>
                  {size === row.val && <Ionicons name="checkmark-circle" size={18} color={ORANGE} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

    </Modal>
  );
};

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: height * 0.9 },
  handleContainer: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0' },
  closeBtn: { position: 'absolute', top: 12, right: 16, width: 32, height: 32, backgroundColor: '#F5F5F5', borderRadius: 16, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  headerRow: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  thumb: { width: 90, height: 90, borderRadius: 8, backgroundColor: '#F5F5F5' },
  headerInfo: { flex: 1, justifyContent: 'flex-end', paddingBottom: 4 },
  price: { fontSize: 26, fontWeight: '900', color: ORANGE },
  priceBadge: { alignSelf: 'flex-start', backgroundColor: '#008CFF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 2 },
  priceBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  stock: { fontSize: 13, color: '#666', marginTop: 4 },
  selection: { fontSize: 13, color: '#111', fontWeight: '600', marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 12, marginTop: 4 },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  optionBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: '#E0E0E0', backgroundColor: '#FAFAFA' },
  optionBtnActive: { borderColor: ORANGE, backgroundColor: '#FFF3E6' },
  optionText: { fontSize: 13, color: '#333', fontWeight: '600' },
  optionTextActive: { color: ORANGE, fontWeight: '800' },
  qtySection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 6, borderWidth: 1, borderColor: '#E0E0E0' },
  stepperBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  stepperVal: { fontSize: 16, fontWeight: '700', paddingHorizontal: 16, minWidth: 40, textAlign: 'center' },
  upsellBox: { flexDirection: 'row', backgroundColor: '#E8F5E9', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#C8E6C9', marginBottom: 24, alignItems: 'center' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: '#A5D6A7', backgroundColor: '#fff', marginRight: 12, alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { backgroundColor: GREEN, borderColor: GREEN },
  upsellTextCol: { flex: 1 },
  upsellTitle: { fontSize: 13, fontWeight: '700', color: '#1B5E20' },
  upsellDesc: { fontSize: 11, color: '#388E3C', marginTop: 2 },
  confirmBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: ORANGE, paddingVertical: 16, borderRadius: 30, shadowColor: ORANGE, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  confirmBtnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  colorCircleWrap: { width: 44, height: 44, borderRadius: 22, padding: 2, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  colorCircleWrapActive: { borderColor: ORANGE },
  colorCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  colorCheck: { position: 'absolute' },
  urgencyBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFEBEE', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginBottom: 16, gap: 6 },
  urgencyText: { color: '#D32F2F', fontSize: 12 },
  stockBarBg: { height: 4, backgroundColor: '#F0F0F0', borderRadius: 2, marginTop: 4, width: '100%' },
  stockBarFill: { height: '100%', backgroundColor: ORANGE, width: '70%', borderRadius: 2 },
});

export default VariantModal;
