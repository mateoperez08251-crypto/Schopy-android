import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';
import { db } from '../../config/firebaseConfig';
import { collection, query, where, getDocs } from 'firebase/firestore';
import ReviewsModal from '../ReviewsModal';
import { SkeletonReviewList } from '../Skeleton';

const ProductReviews = ({ product, onMyReviewsPress }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReviewsModal, setShowReviewsModal] = useState(false);

  useEffect(() => {
    const fetchReviews = async () => {
      if (!product?.id) {
        setLoading(false);
        return;
      }
      try {
        const q = query(
          collection(db, 'reviews_public'),
          where('productId', '==', product.id)
        );
        const snap = await getDocs(q);
        const fetched = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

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
  const avgRating =
    totalCount > 0
      ? reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / totalCount
      : 0;

  const previewReviews = reviews.slice(0, 2);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{`Reseñas (${totalCount})`}</Text>
        <TouchableOpacity
          onPress={() => (onMyReviewsPress ? onMyReviewsPress() : setShowReviewsModal(true))}
          hitSlop={8}
        >
          <Text style={styles.myReviewsLink}>Mis reseñas</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <SkeletonReviewList count={2} />
      ) : previewReviews.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="chatbox-ellipses-outline" size={20} color={colors.textMuted} />
          </View>
          <View style={styles.emptyTextWrap}>
            <Text style={styles.emptyTitle}>Aún no hay reseñas</Text>
            <Text style={styles.emptySubtitle}>
              Las opiniones verificadas aparecerán aquí cuando los compradores califiquen este producto.
            </Text>
          </View>
        </View>
      ) : (
        <>
          {previewReviews.map((review) => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={styles.reviewAvatar}>
                  <Ionicons name="person" size={18} color={colors.textMuted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewUser}>{review.userName || 'Usuario'}</Text>
                  <View style={styles.starsRow}>
                    {[...Array(5)].map((_, i) => (
                      <Ionicons
                        key={i}
                        name={i < review.rating ? 'star' : 'star-outline'}
                        size={12}
                        color={i < review.rating ? colors.warning : colors.borderStrong}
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
          ))}

          <TouchableOpacity
            style={styles.expandBtn}
            onPress={() => setShowReviewsModal(true)}
            activeOpacity={0.85}
          >
            <Text style={styles.expandBtnText}>Leer todas las reseñas</Text>
          </TouchableOpacity>
        </>
      )}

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

const getStyles = (colors) =>
  StyleSheet.create({
    card: {
      marginHorizontal: 20,
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 10,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    title: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '700',
      color: colors.text,
    },
    myReviewsLink: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.primary,
    },
    emptyBox: {
      borderRadius: 16,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    emptyIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTextWrap: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    emptyTitle: {
      fontSize: 12.5,
      lineHeight: 16,
      fontWeight: '600',
      color: colors.text,
    },
    emptySubtitle: {
      fontSize: 12,
      lineHeight: 16,
      color: colors.textSecondary,
    },
    reviewCard: {
      backgroundColor: colors.surfaceDim,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.borderLight,
      gap: 6,
    },
    reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    reviewAvatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    reviewUser: { fontSize: 13, fontWeight: '700', color: colors.text },
    starsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 2 },
    reviewDate: { fontSize: 11, color: colors.textMuted, marginLeft: 6 },
    reviewComment: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
    expandBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
      paddingVertical: 10,
      borderRadius: 50,
      marginTop: 4,
    },
    expandBtnText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '600',
    },
  });

export default ProductReviews;
