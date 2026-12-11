import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';
import { useStore } from '../../store/useStore';
import { filterReviewsByStar, summarizeReviews } from '../../domain/reviews';
import { getAppReviewsService } from '../../adapters/firebaseReviewsAdapter';
import ReviewsModal from '../ReviewsModal';

const EMPTY_SUMMARY = summarizeReviews([]);

const ProductReviews = ({ product }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const user = useStore((s) => s.user);
  const accentText = colors.primaryAccent || colors.primary;
  const onPrimary = colors.onPrimary || '#FFFFFF';

  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(() => Number(product?.reviews || 0) > 0);
  const [starFilter, setStarFilter] = useState('all');
  const [showReviewsModal, setShowReviewsModal] = useState(false);

  useEffect(() => {
    setStarFilter('all');
    let mounted = true;
    const productId = product?.id;
    const hasExpectedReviews = Number(product?.reviews || 0) > 0;
    if (!productId) {
      setSummary(EMPTY_SUMMARY);
      setLoading(false);
      return undefined;
    }

    const reviewsService = getAppReviewsService();
    const unsubscribe = reviewsService.subscribeProductReviews(productId, (nextSummary) => {
      if (mounted && nextSummary) {
        setSummary(nextSummary);
      }
    });

    const fetchReviews = async () => {
      if (hasExpectedReviews) setLoading(true);
      try {
        const nextSummary = await reviewsService.listProductReviews(productId);
        if (mounted && nextSummary) {
          setSummary(nextSummary);
        }
      } catch (err) {
        console.log('Error fetching product reviews:', err);
      } finally {
        if (mounted && hasExpectedReviews) setLoading(false);
      }
    };
    const t = setTimeout(fetchReviews, 180);
    return () => {
      mounted = false;
      clearTimeout(t);
      unsubscribe();
    };
  }, [product?.id]);

  const { reviews, totalCount, avgRating, starCounts, lowCount } = summary;

  const filterOptions = useMemo(() => {
    const opts = [{ key: 'all', label: `Todas (${totalCount})` }];
    if (starCounts[5] > 0) opts.push({ key: 5, label: `5 ★ (${starCounts[5]})` });
    if (starCounts[4] > 0) opts.push({ key: 4, label: `4 ★ (${starCounts[4]})` });
    if (lowCount > 0) opts.push({ key: 'low', label: `≤ 3 ★ (${lowCount})` });
    return opts;
  }, [totalCount, starCounts, lowCount]);

  const filteredReviews = useMemo(
    () => filterReviewsByStar(reviews, starFilter),
    [reviews, starFilter]
  );

  const previewReviews = filteredReviews.slice(0, 2);

  return (
    <View style={styles.section}>
      {loading ? (
        <View style={styles.compactRow}>
          <View style={styles.compactLeft}>
            <Ionicons name="star-outline" size={15} color={colors.warning} />
            <Text style={styles.compactTitle}>Reseñas</Text>
          </View>
          <Text style={styles.compactMuted}>Cargando...</Text>
        </View>
      ) : totalCount === 0 ? (
        <View style={styles.compactRow}>
          <View style={styles.compactLeft}>
            <Ionicons name="star-outline" size={15} color={colors.warning} />
            <Text style={styles.compactTitle}>Reseñas (0)</Text>
          </View>
          {user?.uid ? (
            <TouchableOpacity
              style={styles.opinarBtn}
              activeOpacity={0.75}
              onPress={() => setShowReviewsModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Escribir la primera reseña"
            >
              <Text style={[styles.opinarText, { color: accentText }]}>
                Sé el primero · Opinar ›
              </Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.compactMuted}>Sin calificaciones aún</Text>
          )}
        </View>
      ) : (
        <View style={styles.fullBlock}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>{`Reseñas (${totalCount})`}</Text>
            <TouchableOpacity
              style={styles.viewAllBtn}
              activeOpacity={0.75}
              onPress={() => setShowReviewsModal(true)}
              accessibilityRole="button"
              accessibilityLabel={`Ver todas las ${totalCount} reseñas`}
            >
              <Text style={[styles.viewAllText, { color: accentText }]}>Ver todas</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.scoreCol}>
              <Text style={styles.bigScore}>{avgRating.toFixed(1)}</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Ionicons
                    key={i}
                    name={i <= Math.round(avgRating) ? 'star' : 'star-outline'}
                    size={12}
                    color={i <= Math.round(avgRating) ? colors.warning : colors.borderStrong}
                  />
                ))}
              </View>
            </View>

            <View style={styles.barsCol}>
              {[5, 4, 3, 2, 1].map((s) => {
                const cnt = starCounts[s] || 0;
                const pct = totalCount > 0 ? Math.round((cnt / totalCount) * 100) : 0;
                return (
                  <View key={s} style={styles.barLine}>
                    <Text style={styles.barStarNum}>{s}</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${pct}%` }]} />
                    </View>
                    <Text style={styles.barCount}>{cnt}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          {totalCount > 1 && filterOptions.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {filterOptions.map((opt) => {
                const active = starFilter === opt.key;
                return (
                  <TouchableOpacity
                    key={String(opt.key)}
                    hitSlop={4}
                    activeOpacity={0.8}
                    onPress={() => setStarFilter(opt.key)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && { color: onPrimary, fontWeight: '700' },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}

          {previewReviews.map((review) => (
            <View key={review.id} style={styles.reviewItem}>
              <View style={styles.reviewHeader}>
                <View style={styles.reviewAvatar}>
                  <Ionicons name="person" size={14} color={colors.textMuted} />
                </View>
                <View style={styles.reviewMetaCol}>
                  <Text style={styles.reviewUser} numberOfLines={1}>
                    {review.userName || 'Usuario'}
                  </Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Ionicons
                        key={i}
                        name={i <= review.rating ? 'star' : 'star-outline'}
                        size={11}
                        color={i <= review.rating ? colors.warning : colors.borderStrong}
                      />
                    ))}
                    {review.dateLabel ? (
                      <Text style={styles.reviewDate}>
                        {review.dateLabel}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
              {review.comment ? (
                <Text style={styles.reviewComment} numberOfLines={3}>
                  {review.comment}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      )}

      {showReviewsModal ? (
        <ReviewsModal
          visible={showReviewsModal}
          onClose={() => setShowReviewsModal(false)}
          reviews={reviews}
          avgRating={avgRating}
          totalCount={totalCount}
          product={product}
        />
      ) : null}
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    section: {
      paddingHorizontal: 16,
      backgroundColor: colors.background,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    compactRow: {
      minHeight: 46,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    compactLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    compactTitle: {
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    compactMuted: {
      fontSize: 12.5,
      fontWeight: '500',
      color: colors.textMuted,
    },
    opinarBtn: {
      minHeight: 44,
      justifyContent: 'center',
    },
    opinarText: {
      fontSize: 12.5,
      fontWeight: '600',
    },
    fullBlock: {
      paddingTop: 8,
      paddingBottom: 6,
      gap: 8,
    },
    headerRow: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    sectionTitle: {
      fontSize: 14.5,
      lineHeight: 20,
      fontWeight: '700',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    viewAllBtn: {
      minHeight: 44,
      justifyContent: 'center',
    },
    viewAllText: {
      fontSize: 13,
      fontWeight: '600',
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      paddingBottom: 2,
    },
    scoreCol: {
      alignItems: 'center',
      gap: 4,
    },
    bigScore: {
      fontSize: 26,
      lineHeight: 30,
      fontWeight: '800',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    starsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    barsCol: {
      flex: 1,
      gap: 3,
    },
    barLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    barStarNum: {
      width: 12,
      fontSize: 11,
      fontWeight: '600',
      color: colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    barTrack: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      overflow: 'hidden',
    },
    barFill: {
      height: '100%',
      backgroundColor: colors.warning,
      borderRadius: 2,
    },
    barCount: {
      width: 22,
      textAlign: 'right',
      fontSize: 11,
      color: colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    chipsRow: {
      gap: 8,
      paddingVertical: 2,
    },
    filterChip: {
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: 50,
      backgroundColor: colors.surfaceDim,
      justifyContent: 'center',
      alignItems: 'center',
    },
    filterChipActive: {
      backgroundColor: colors.primary,
    },
    filterChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    reviewItem: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingVertical: 8,
      gap: 4,
    },
    reviewHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    reviewAvatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    reviewMetaCol: {
      flex: 1,
      minWidth: 0,
      gap: 1,
    },
    reviewUser: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    reviewDate: {
      fontSize: 11.5,
      color: colors.textMuted,
      marginLeft: 6,
    },
    reviewComment: {
      fontSize: 13.5,
      lineHeight: 19,
      color: colors.textSecondary,
    },
  });

export default ProductReviews;
