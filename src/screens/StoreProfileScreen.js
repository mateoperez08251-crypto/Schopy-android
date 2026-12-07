import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import OptimizedImage from '../components/OptimizedImage';
import EmptyState from '../components/EmptyState';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';

const ORANGE = '#BF4300';
const GREEN = '#1B7A46';

const StoreProfileScreen = ({ route, navigation }) => {
  const rawParams = route.params ?? {};
  const sellerId = sanitizeRouteId(rawParams.sellerId || rawParams.storeId);
  const sellerName = sanitizeRouteText(rawParams.sellerName || rawParams.storeName, 80) || 'Tienda en Schopy';
  const verified = Boolean(rawParams.verified);
  const isTopStore = Boolean(rawParams.isTopStore);
  const products = useStore((s) => s.products || []);
  const followedStores = useStore((s) => s.followedStores || []);
  const toggleFollowStore = useStore((s) => s.toggleFollowStore);

  const storeProducts = useMemo(() => {
    if (!sellerId) return products.slice(0, 10);
    return products.filter((p) => p.vendorId === sellerId);
  }, [products, sellerId]);

  const isFollowing = followedStores.some((store) =>
    typeof store === 'string' ? store === sellerId : store.id === sellerId
  );

  const totalSold = useMemo(
    () => storeProducts.reduce((sum, p) => sum + (Number(p.sold) || 0), 0),
    [storeProducts]
  );

  const ratedProducts = useMemo(
    () => storeProducts.filter((p) => p.rating != null && !isNaN(Number(p.rating)) && Number(p.rating) > 0),
    [storeProducts]
  );

  const avgRatingText = useMemo(() => {
    if (ratedProducts.length === 0) return '—';
    const sum = ratedProducts.reduce((acc, p) => acc + Number(p.rating), 0);
    return (sum / ratedProducts.length).toFixed(1);
  }, [ratedProducts]);

  return (
    <View style={s.safe}>
      <SafeAreaView edges={['top']} style={s.headerSafe}>
        <View style={s.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={s.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Volver atrás"
          >
            <Ionicons name="chevron-back" size={24} color="#1A1A1A" />
          </TouchableOpacity>
          <Text style={s.headerTitle} accessibilityRole="header">
            Tienda
          </Text>
          <View style={s.backBtn} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <OptimizedImage
            uri="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=800"
            alt={`Portada de la tienda ${sellerName}`}
            width={800}
            style={s.heroBanner}
          />
          <View style={s.storeContent}>
            <View style={s.storeRow}>
              <View style={s.avatar}>
                <Ionicons name="storefront" size={32} color={ORANGE} />
                {verified && (
                  <View style={s.verifiedBadgeSmall}>
                    <Ionicons name="checkmark-circle" size={14} color={GREEN} />
                  </View>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={s.storeName}>{sellerName}</Text>
                  {verified && <Ionicons name="checkmark-circle" size={16} color="#0056B3" />}
                </View>
                <View style={s.metaRow}>
                  {isTopStore && (
                    <View style={s.starBadge}>
                      <Ionicons name="star" size={10} color="#fff" />
                      <Text style={s.starBadgeText}>Tienda destacada</Text>
                    </View>
                  )}
                  <Text style={s.metaText}>República Dominicana</Text>
                </View>
              </View>
            </View>

            <View style={s.statsRow}>
              <View style={s.statBox}>
                <Text style={s.statVal}>{avgRatingText}</Text>
                <Text style={s.statLabel}>Calificación</Text>
              </View>
              <View style={s.statDivider} />
              <View style={s.statBox}>
                <Text style={s.statVal}>{totalSold}</Text>
                <Text style={s.statLabel}>Ventas</Text>
              </View>
              <View style={s.statDivider} />
              <View style={s.statBox}>
                <Text style={s.statVal}>{storeProducts.length}</Text>
                <Text style={s.statLabel}>Artículos</Text>
              </View>
            </View>

            <View style={s.actionRow}>
              <TouchableOpacity
                style={[
                  s.followBtn,
                  isFollowing && { backgroundColor: '#EFECE8', borderWidth: 1, borderColor: '#B8B0A8' },
                ]}
                onPress={() => toggleFollowStore({ id: sellerId || 'default', name: sellerName })}
                accessibilityRole="button"
              >
                <Ionicons
                  name={isFollowing ? 'heart' : 'heart-outline'}
                  size={18}
                  color={isFollowing ? '#4A4A4A' : '#fff'}
                />
                <Text style={[s.followText, isFollowing && { color: '#1F1F1F' }]}>
                  {isFollowing ? 'Dejar de seguir' : 'Seguir'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.chatBtn}
                onPress={() =>
                  navigation.navigate('VendorChat', {
                    vendorId: sellerId || 'default',
                    vendorName: sellerName,
                    productName: 'productos en general',
                  })
                }
                accessibilityRole="button"
              >
                <Ionicons name="chatbubble-ellipses-outline" size={18} color={ORANGE} />
                <Text style={s.chatBtnText}>Chat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={s.trustRow}>
          <View style={s.trustItem}>
            <Ionicons name="shield-checkmark" size={16} color={GREEN} />
            <Text style={s.trustText}>Compra protegida</Text>
          </View>
          <View style={s.trustItem}>
            <Ionicons name="rocket" size={16} color={GREEN} />
            <Text style={s.trustText}>Envío rastreable</Text>
          </View>
          <View style={s.trustItem}>
            <Ionicons name="refresh" size={16} color={GREEN} />
            <Text style={s.trustText}>Ley 358-05</Text>
          </View>
        </View>

        <Text style={s.sectionTitle}>Productos de esta tienda ({storeProducts.length})</Text>
        {storeProducts.length === 0 ? (
          <View style={{ paddingHorizontal: 16 }}>
            <EmptyState
              icon="storefront-outline"
              title="Sin productos publicados"
              subtitle="Esta tienda aún no tiene artículos activos en el catálogo."
            />
          </View>
        ) : (
          <View style={s.grid}>
            {storeProducts.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={s.card}
                activeOpacity={0.9}
                onPress={() => navigation.push('Detail', { id: p.id })}
              >
                <OptimizedImage
                  uri={p.imageUrl || p.image}
                  alt={p.name || 'Producto de tienda'}
                  width={360}
                  style={s.cardImg}
                />
                <View style={{ padding: 6 }}>
                  <Text style={s.cardName} numberOfLines={2}>
                    {p.name}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Ionicons
                        key={i}
                        name="star"
                        size={9}
                        color={i <= Math.round(Number(p.rating) || 0) ? '#9E5A00' : '#D8D2CC'}
                      />
                    ))}
                    <Text style={{ fontSize: 10, color: '#595959' }}>{p.sold || 0} vend.</Text>
                  </View>
                  <Text style={s.cardPrice}>RD${Number(p.price || 0).toFixed(2)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  headerSafe: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E2DDD7' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 50, paddingHorizontal: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#1F1F1F' },
  hero: { backgroundColor: '#fff' },
  heroBanner: { width: '100%', height: 120, backgroundColor: '#EDE9E4' },
  storeContent: { padding: 16, marginTop: -30 },
  storeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  avatar: { width: 70, height: 70, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#fff', elevation: 4 },
  verifiedBadgeSmall: { position: 'absolute', bottom: -4, right: -4, backgroundColor: '#fff', borderRadius: 10 },
  storeName: { fontSize: 20, fontWeight: '900', color: '#1F1F1F' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  starBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#5B3FD9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  starBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800', marginLeft: 4 },
  metaText: { fontSize: 12, color: '#595959' },
  statsRow: { flexDirection: 'row', backgroundColor: '#F5F6F7', borderRadius: 12, padding: 12, marginTop: 20 },
  statBox: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 16, fontWeight: '900', color: '#1F1F1F' },
  statLabel: { fontSize: 11, color: '#595959', marginTop: 2 },
  statDivider: { width: 1, backgroundColor: '#DEDAD4', marginVertical: 4 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  followBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: ORANGE, borderRadius: 12, height: 44 },
  followText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  chatBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 12, height: 44, borderWidth: 1.5, borderColor: ORANGE },
  chatBtnText: { color: ORANGE, fontWeight: '800', fontSize: 14 },
  trustRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#E2DDD7' },
  trustItem: { alignItems: 'center', gap: 4 },
  trustText: { fontSize: 11, color: '#1F1F1F', fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1F1F1F', padding: 12, paddingBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, gap: 8 },
  card: { width: '48%', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#E2DDD7', overflow: 'hidden' },
  cardImg: { width: '100%', aspectRatio: 1, backgroundColor: '#F5F2EF' },
  cardName: { fontSize: 12, color: '#1F1F1F', fontWeight: '600', minHeight: 30 },
  cardPrice: { fontSize: 14, color: ORANGE, fontWeight: '800', marginTop: 2 },
});

export default StoreProfileScreen;
