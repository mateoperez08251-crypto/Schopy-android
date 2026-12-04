import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../theme/DetailTheme';
import { db } from '../../config/firebaseConfig';
import { collection, query, where, getDocs } from 'firebase/firestore';
import ReviewsModal from '../ReviewsModal';
import { SkeletonReviewList } from '../Skeleton';

const ProductReviews = ({ product }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReviewsModal, setShowReviewsModal] = useState(false);

  useEffect(() => {
    const fetchReviews = async () => {
      if (!product?.id) return;
      try {
        const q = query(
          collection(db, 'reviews_public'),
          where('productId', '==', product.id)
        );
        const snap = await getDocs(q);
        const fetched = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // Sort locally to avoid needing a composite index which might cause Firestore assertion crashes
        fetched.sort((a, b) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return timeB - timeA;
        });
        
        setReviews(fetched);
      } catch (err) {
        console.log('Error fetching product reviews:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, [product?.id]);

  const totalCount = reviews.length;
  const avgRating = totalCount > 0 
    ? reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / totalCount 
    : 0;

  // Mostramos solo las primeras 2 reseñas en la pantalla de detalles
  const previewReviews = reviews.slice(0, 2);

  return (
    <View style={styles.sectionPadded}>
      <View style={[styles.sectionHeaderRow, { marginBottom: 16 }]}>
        <Text style={[styles.sectionHeaderTitle, { fontSize: 16 }]}>Reseñas ({totalCount})</Text>
        <View style={{flex:1}} />
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <Ionicons name="star" size={16} color="#FFD700" />
          <Text style={{fontSize: 14, fontWeight: '700', marginLeft: 4, color: THEME.textMain}}>{avgRating.toFixed(1)}</Text>
        </View>
      </View>

      {/* REVIEWS LIST PREVIEW */}
      {loading ? (
        <SkeletonReviewList count={2} />
      ) : previewReviews.length === 0 ? (
        <Text style={{ color: THEME.textMuted, fontSize: 14, fontStyle: 'italic', marginBottom: 12 }}>No hay reseñas todavía. ¡Sé el primero en opinar!</Text>
      ) : (
        previewReviews.map((review) => (
          <View key={review.id} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <View style={styles.reviewAvatarPlaceholder}>
                <Ionicons name="person" size={20} color="#999" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewUser}>{review.userName || 'Usuario'}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                  {[...Array(5)].map((_, i) => (
                    <Ionicons 
                      key={i} 
                      name={i < review.rating ? "star" : "star-outline"} 
                      size={12} 
                      color={i < review.rating ? "#FFD700" : "#CCC"} 
                    />
                  ))}
                  <Text style={styles.reviewDate}>
                    {review.createdAt ? review.createdAt.toDate().toLocaleDateString('es-DO') : ''}
                  </Text>
                </View>
              </View>
            </View>
            <Text style={styles.reviewComment}>{review.comment}</Text>
          </View>
        ))
      )}

      <TouchableOpacity 
        style={styles.expandBtn} 
        onPress={() => setShowReviewsModal(true)}
      >
        <Text style={styles.expandBtnText}>LEER TODAS LAS RESEÑAS</Text>
      </TouchableOpacity>

      <ReviewsModal 
        visible={showReviewsModal} 
        onClose={() => setShowReviewsModal(false)} 
        reviews={reviews}
        avgRating={avgRating}
        totalCount={totalCount}
        product={product}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  sectionPadded: { padding: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeaderTitle: { fontSize: 14, fontWeight: '800', color: THEME.textMain },
  reviewCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: THEME.border },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  reviewAvatarPlaceholder: { width: 40, height: 40, borderRadius: 20, marginRight: 12, backgroundColor: '#eee', alignItems: 'center', justifyContent: 'center' },
  reviewUser: { fontSize: 14, fontWeight: '700', color: THEME.textMain },
  reviewDate: { fontSize: 11, color: THEME.textMuted, marginLeft: 8 },
  reviewComment: { fontSize: 13, color: THEME.textMain, lineHeight: 20, marginBottom: 12 },
  expandBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: THEME.lightOrange, paddingVertical: 12, borderRadius: 12, marginTop: 10 },
  expandBtnText: { color: THEME.orange, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
});

export default ProductReviews;
