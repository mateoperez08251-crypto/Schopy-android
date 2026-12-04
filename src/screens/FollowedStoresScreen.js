import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import EmptyState from '../components/EmptyState';
import { SkeletonStoreList } from '../components/Skeleton';
import { useStore } from '../store/useStore';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius, layout } from '../theme/spacing';
import { supabase } from '../config/supabaseConfig';
import { isValidResourceId } from '../utils/validators';
import { sanitizeRouteId } from '../utils/safeLinking';

const vendorNameCache = new Map();

const FollowedStoresScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  
  const followedStores = useStore((s) => s.followedStores || []);
  const [realNames, setRealNames] = useState(() => Object.fromEntries(vendorNameCache));
  const [loading, setLoading] = useState(followedStores.length > 0 && vendorNameCache.size === 0);

  useEffect(() => {
    let active = true;
    const fetchNames = async () => {
      const idsToFetch = followedStores
        .map((s) => (typeof s === 'string' ? s : s.id))
        .map((id) => sanitizeRouteId(id))
        .filter((id) => isValidResourceId(id) && !vendorNameCache.has(id))
        .slice(0, 50);

      if (!idsToFetch.length) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data } = await supabase
          .from('public_vendors')
          .select('id, store_name')
          .in('id', idsToFetch);

        if (data && active) {
          data.forEach((v) => {
            if (v?.id && v?.store_name) vendorNameCache.set(v.id, v.store_name);
          });
          setRealNames(Object.fromEntries(vendorNameCache));
        }
      } catch {
        // Non-fatal
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchNames();
    return () => {
      active = false;
    };
  }, [followedStores]);

  const renderStore = ({ item }) => {
    const isLegacy = typeof item === 'string';
    const storeId = isLegacy ? item : item.id;
    const storeName = realNames[storeId] || (isLegacy ? 'Tienda Asociada' : (item.name || 'Tienda Asociada'));

    return (
      <TouchableOpacity 
        style={styles.storeCard} 
        onPress={() => navigation.navigate('StoreProfile', { sellerId: storeId, sellerName: storeName })}
      >
        <View style={styles.storeIconWrap}>
          <Ionicons name="storefront" size={24} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.storeName}>{storeName}</Text>
          <Text style={styles.storeId}>Ver tienda</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Tiendas Seguidas</Text>
        <View style={{ width: 44 }} />
      </View>
      {loading ? (
        <SkeletonStoreList count={4} />
      ) : (
        <FlatList
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 120 },
          ]}
          showsVerticalScrollIndicator={false}
          data={followedStores}
          keyExtractor={(item) => typeof item === 'string' ? item : item.id}
          ListEmptyComponent={
            <EmptyState
              icon="storefront-outline"
              title="Aún no sigues ninguna tienda"
              subtitle="Explora nuestras tiendas y síguelas para estar al tanto de sus ofertas."
              ctaLabel="Explorar"
              onCta={() => navigation.navigate('Home')}
            />
          }
          renderItem={renderStore}
        />
      )}
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 18 },
  content: {
    padding: layout.screenPadding,
  },
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.card,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  storeIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  storeName: { color: colors.text, fontWeight: '700', fontSize: 16 },
  storeId: { color: colors.primary, fontSize: 13, marginTop: 4, fontWeight: '600' },
});

export default FollowedStoresScreen;
