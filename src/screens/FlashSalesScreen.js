import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import OptimizedImage from '../components/OptimizedImage';
import EmptyState from '../components/EmptyState';

const FlashSalesScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const products = useStore((state) => state.products || []);
  const addToCart = useStore((state) => state.addToCart);

  // Solo mostrar ofertas con descuento real en el catálogo (cero productos/porcentajes ficticios)
  const discountedProducts = useMemo(
    () =>
      products
        .filter((p) => p.originalPrice && Number(p.originalPrice) > Number(p.price))
        .map((p) => ({
          ...p,
          discount: Math.round(100 - (Number(p.price) * 100) / Number(p.originalPrice)),
        })),
    [products]
  );

  // Solo activar reloj si viene una fecha de cierre real de campaña
  const endsAtMs = route?.params?.endsAtMs || null;
  const computeLeft = useCallback(() => {
    if (!endsAtMs || !Number.isFinite(Number(endsAtMs))) return null;
    const diff = Math.max(0, Math.floor((Number(endsAtMs) - Date.now()) / 1000));
    return {
      hours: Math.floor(diff / 3600),
      minutes: Math.floor((diff % 3600) / 60),
      seconds: diff % 60,
    };
  }, [endsAtMs]);

  const [timeLeft, setTimeLeft] = useState(computeLeft);

  useEffect(() => {
    if (!endsAtMs) {
      setTimeLeft(null);
      return;
    }
    const timer = setInterval(() => setTimeLeft(computeLeft()), 1000);
    return () => clearInterval(timer);
  }, [endsAtMs, computeLeft]);

  const formatTime = (num) => num.toString().padStart(2, '0');

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      onPress={() => navigation.navigate('Detail', { id: item.id })}
    >
      <View style={styles.imageContainer}>
        <OptimizedImage
          uri={item.imageUrl || item.image}
          alt={item.name || 'Producto en oferta'}
          width={300}
          style={styles.image}
        />
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>-{item.discount}%</Text>
        </View>
      </View>

      <View style={styles.cardInfo}>
        <Text style={styles.itemName} numberOfLines={2}>
          {item.name}
        </Text>

        <View style={styles.priceContainer}>
          <Text style={styles.price}>RD${Number(item.price).toFixed(2)}</Text>
          <Text style={styles.originalPrice}>RD${Number(item.originalPrice).toFixed(2)}</Text>
        </View>

        {typeof item.stock === 'number' && (
          <Text style={styles.soldText}>
            {item.stock > 0 ? `${item.stock} disponibles` : 'Agotado'}
          </Text>
        )}

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => addToCart(item.id, 'L', 1)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Añadir ${item.name} al carrito`}
        >
          <Text style={styles.addBtnText}>Añadir al carrito</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1a0b2e', '#41104e', '#611649', '#b81d3e']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Ionicons name="chevron-back" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} accessibilityRole="header">
            Ofertas y Descuentos
          </Text>
          <View style={styles.iconBtn} />
        </View>

        {timeLeft ? (
          <View style={styles.timerContainer}>
            <Text style={styles.timerLabel}>Finaliza en</Text>
            <View style={styles.timerBlocks}>
              <View style={styles.timerBlock}>
                <Text style={styles.timerText}>{formatTime(timeLeft.hours)}</Text>
              </View>
              <Text style={styles.timerColon}>:</Text>
              <View style={styles.timerBlock}>
                <Text style={styles.timerText}>{formatTime(timeLeft.minutes)}</Text>
              </View>
              <Text style={styles.timerColon}>:</Text>
              <View style={styles.timerBlock}>
                <Text style={styles.timerText}>{formatTime(timeLeft.seconds)}</Text>
              </View>
            </View>
          </View>
        ) : (
          <Text style={styles.subtitleBanner}>
            Precios reales verificados frente al precio anterior publicado
          </Text>
        )}

        <FlatList
          data={discountedProducts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 20, flexGrow: 1 },
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 20 }}>
              <EmptyState
                icon="pricetag-outline"
                title="No hay ofertas activas en este momento"
                subtitle="Cuando las tiendas publiquen descuentos reales, aparecerán aquí."
                ctaLabel="Explorar catálogo"
                onCta={() => navigation.navigate('Tabs', { screen: 'Home' })}
              />
            </View>
          }
        />
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a0b2e' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontWeight: '800', fontSize: 20, color: '#fff', letterSpacing: 0.5 },
  subtitleBanner: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  timerLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  timerBlocks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerBlock: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  timerText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  timerColon: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
    flexDirection: 'row',
    marginBottom: 16,
    elevation: 6,
  },
  imageContainer: {
    width: 100,
    height: 100,
    borderRadius: 12,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#B91C1C',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderBottomRightRadius: 12,
  },
  discountText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
  cardInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  price: {
    fontSize: 18,
    fontWeight: '800',
    color: '#B91C1C',
  },
  originalPrice: {
    fontSize: 13,
    color: '#595959',
    textDecorationLine: 'line-through',
  },
  soldText: {
    fontSize: 12,
    color: '#595959',
    fontWeight: '600',
    marginTop: 2,
  },
  addBtn: {
    backgroundColor: '#1a0b2e',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  addBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default FlashSalesScreen;
