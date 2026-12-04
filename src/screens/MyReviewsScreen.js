import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import EmptyState from '../components/EmptyState';
import { useStore } from '../store/useStore';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius, layout } from '../theme/spacing';
import { db } from '../config/firebaseConfig';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';

const MyReviewsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  
  const user = useStore((s) => s.user);
  const products = useStore((s) => s.products || []);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      if (!user?.uid) {
        setLoading(false);
        return;
      }
      try {
        const q = query(
          collection(db, 'reviews'), 
          where('userId', '==', user.uid)
        );
        const snap = await getDocs(q);
        const fetched = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Ordenar localmente por fecha
        fetched.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
        setReviews(fetched);
      } catch (err) {
        console.log('Error fetching reviews:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, [user]);

  const renderReview = ({ item }) => {
    const product = products.find(p => p.id === item.productId);
    const productName = product?.name || `Producto no disponible`;

    return (
      <View style={styles.reviewCard}>
        <View style={styles.headerRow}>
          <Text style={styles.productId} numberOfLines={1}>{productName}</Text>
          <Text style={styles.date}>
            {item.createdAt ? item.createdAt.toDate().toLocaleDateString('es-DO') : ''}
          </Text>
        </View>
        <View style={styles.starsRow}>
          {[1,2,3,4,5].map(i => (
            <Ionicons 
              key={i}
              name={item.rating >= i ? "star" : "star-outline"} 
              size={18} 
              color="#fbbf24" 
            />
          ))}
        </View>
        <Text style={styles.comment}>{item.comment || 'Sin comentario'}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Mis Reseñas</Text>
        <View style={{ width: 44 }} />
      </View>
      
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 120 },
          ]}
          showsVerticalScrollIndicator={false}
          data={reviews}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <EmptyState
              icon="star-outline"
              title="Aún no tienes reseñas"
              subtitle="Tus calificaciones a los vendedores y productos aparecerán aquí."
              ctaLabel="Volver al inicio"
              onCta={() => navigation.navigate('Home')}
            />
          }
          renderItem={renderReview}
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
  reviewCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.card,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  productId: { color: colors.primary, fontWeight: '700', fontSize: 14, flex: 1 },
  date: { color: colors.textMuted, fontSize: 12 },
  starsRow: { flexDirection: 'row', gap: 2, marginBottom: spacing.sm },
  comment: { color: colors.text, fontSize: 14, lineHeight: 20 },
});

export default MyReviewsScreen;
