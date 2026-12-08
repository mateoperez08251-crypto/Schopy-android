import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '../config/firebaseConfig';
import { useStore } from '../store/useStore';
import { submitProductReviewApi } from '../middleware/apiMiddleware';
import { sanitize } from '../middleware/security';
import { useTheme } from '../theme/ThemeProvider';

const { height } = Dimensions.get('window');
const QUICK_TAGS = ['Entrega rápida', 'Buena calidad', 'Talla exacta', 'Bien empacado'];

const ReviewsModal = ({ visible, onClose, reviews, avgRating, totalCount, product }) => {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const insets = useSafeAreaInsets();
  const [selectedTags, setSelectedTags] = useState([]);
  const [likesMap, setLikesMap] = useState({});
  const [repliesMap, setRepliesMap] = useState({});
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');

  const user = useStore(state => state.user);
  const [newRating, setNewRating] = useState(0);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Distribución 100% real calculada a partir de las reseñas cargadas (cero distribución falsa)
  const distribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    (reviews || []).forEach((r) => {
      const s = Math.round(Number(r?.rating || 0));
      if (counts[s] != null) counts[s] += 1;
    });
    const total = (reviews || []).length;
    return [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      percent: total > 0 ? Math.round((counts[stars] / total) * 100) : 0,
    }));
  }, [reviews]);

  // Sort reviews by rating (highest first)
  const sortedReviews = useMemo(() => {
    return [...reviews].sort((a, b) => b.rating - a.rating);
  }, [reviews]);

  const handleLike = (id) => {
    setLikesMap(prev => ({
      ...prev,
      [id]: (prev[id] || 0) + 1
    }));
  };

  const handleReply = (id) => {
    if (!replyText.trim()) return;
    setRepliesMap(prev => ({
      ...prev,
      [id]: [...(prev[id] || []), replyText]
    }));
    setReplyText('');
    setReplyingTo(null);
  };

  const handleSubmitReview = async () => {
    if (newRating === 0 || !user?.uid || !product?.id || isSubmitting) return;
    setIsSubmitting(true);
    const cleanComment = sanitize(newComment, 1000);
    try {
      const fbUser = auth?.currentUser;
      const idToken = fbUser ? await fbUser.getIdToken().catch(() => null) : null;
      if (!idToken) {
        alert('Vuelve a iniciar sesión para enviar tu reseña.');
        return;
      }

      const res = await submitProductReviewApi(idToken, {
        productId: product.id,
        vendorId: product.vendorId || null,
        rating: newRating,
        comment: cleanComment,
      });
      if (!res.ok) {
        alert(res.error || 'No se pudo enviar la reseña. Inténtalo de nuevo.');
        return;
      }

      setNewRating(0);
      setNewComment('');
      setSelectedTags([]);
      alert('¡Gracias por tu reseña!');
    } catch (err) {
      alert('Hubo un error al enviar la reseña.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleTag = (tag) => {
    const exists = selectedTags.includes(tag);
    setSelectedTags(prev => (exists ? prev.filter(t => t !== tag) : [...prev, tag]));
    if (!exists && !newComment.includes(tag)) {
      setNewComment(prev => (prev.trim() ? `${prev.trim()} · ${tag}` : tag));
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>
          
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Reseñas de clientes</Text>
              <Text style={styles.subtitle}>{totalCount} opiniones verificadas</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Cerrar reseñas">
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {/* Rating Summary */}
            <View style={styles.summaryBox}>
              <View style={styles.scoreCol}>
                <Text style={styles.bigScore}>{avgRating.toFixed(1)}</Text>
                <View style={styles.starsRow}>
                  {[1,2,3,4,5].map(i => (
                    <Ionicons key={i} name="star" size={14} color={i <= Math.round(avgRating) ? colors.warning : colors.border} />
                  ))}
                </View>
                <Text style={styles.totalCount}>{totalCount} reseñas</Text>
              </View>

              <View style={styles.barsCol}>
                {distribution.map((d) => (
                  <View key={d.stars} style={styles.barRow}>
                    <Text style={styles.barLabel}>{d.stars}</Text>
                    <Ionicons name="star" size={8} color="#666" style={{marginRight: 6}} />
                    <View style={styles.barBg}>
                      <View style={[styles.barFill, { width: `${d.percent}%` }]} />
                    </View>
                    <Text style={styles.barPercent}>{d.percent}%</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.filterRow}>
              <Text style={styles.listTitle}>Todas las reseñas</Text>
              <View style={styles.sortBadge}>
                <Text style={styles.sortText}>Calificación más alta primero</Text>
              </View>
            </View>

            {/* Write Review Form */}
            {user?.uid && (
              <View style={styles.writeReviewContainer}>
                <Text style={styles.writeReviewTitle}>Escribir una reseña</Text>
                <View style={styles.writeStarsRow}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <TouchableOpacity key={i} onPress={() => setNewRating(i)}>
                      <Ionicons name={newRating >= i ? "star" : "star-outline"} size={28} color={colors.warning} />
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.tagsRow}>
                  {QUICK_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <TouchableOpacity
                        key={tag}
                        style={[styles.tagChip, active && styles.tagChipActive]}
                        onPress={() => handleToggleTag(tag)}
                      >
                        <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>{tag}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <TextInput
                  style={styles.writeInput}
                  placeholder="Comparte tu opinión sobre este producto..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  value={newComment}
                  onChangeText={setNewComment}
                />
                <TouchableOpacity 
                  style={[styles.submitBtn, (newRating === 0 || isSubmitting) && styles.submitBtnDisabled]}
                  disabled={newRating === 0 || isSubmitting}
                  onPress={handleSubmitReview}
                >
                  <Text style={styles.submitBtnText}>{isSubmitting ? 'Enviando...' : 'Enviar Reseña'}</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Review List */}
            {sortedReviews.map((r) => (
              <View key={r.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <View style={styles.avatar}>
                    <Ionicons name="person" size={16} color="#AAA" />
                  </View>
                  <View style={styles.userMeta}>
                    <Text style={styles.userName}>{r.userName || r.user || 'Usuario'}</Text>
                    <Text style={styles.reviewDate}>
                      {r.createdAt ? r.createdAt.toDate().toLocaleDateString('es-DO') : (r.date || '')}
                    </Text>
                  </View>
                  <View style={styles.cardStars}>
                    {[1,2,3,4,5].map(i => (
                      <Ionicons key={i} name="star" size={12} color={i <= r.rating ? "#FFB800" : "#EEE"} />
                    ))}
                  </View>
                </View>

                {r.verifiedPurchase === true && (
                  <View style={styles.verifiedTag}>
                    <Ionicons name="checkmark-circle" size={12} color="#1B7A46" />
                    <Text style={styles.verifiedTagText}>Compra verificada</Text>
                  </View>
                )}

                {r.variant && <Text style={styles.variantText}>{r.variant}</Text>}
                <Text style={styles.reviewText}>{r.comment || r.text}</Text>
                
                <View style={styles.helpfulRow}>
                  <TouchableOpacity 
                    style={styles.helpfulBtn} 
                    onPress={() => handleLike(r.id)}
                  >
                    <Ionicons 
                      name={likesMap[r.id] ? "thumbs-up" : "thumbs-up-outline"} 
                      size={14} 
                      color={likesMap[r.id] ? colors.primary : colors.textMuted} 
                    />
                    <Text style={[styles.helpfulText, likesMap[r.id] && { color: colors.primary }]}>
                      Útil {likesMap[r.id] > 0 ? `(${likesMap[r.id]})` : ''}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.helpfulBtn}
                    onPress={() => setReplyingTo(replyingTo === r.id ? null : r.id)}
                  >
                    <Ionicons name="chatbubble-outline" size={14} color="#666" />
                    <Text style={styles.helpfulText}>Comentar</Text>
                  </TouchableOpacity>
                </View>

                {/* Nested Replies */}
                {repliesMap[r.id] && repliesMap[r.id].length > 0 && (
                  <View style={styles.repliesList}>
                    {repliesMap[r.id].map((rep, idx) => (
                      <View key={idx} style={styles.replyItem}>
                        <View style={styles.replyLine} />
                        <View style={styles.replyBubble}>
                          <Text style={styles.replyUser}>Tú</Text>
                          <Text style={styles.replyText}>{rep}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Reply Input */}
                {replyingTo === r.id && (
                  <View style={styles.replyInputRow}>
                    <TextInput
                      style={styles.replyInput}
                      placeholder="Escribe un comentario..."
                      value={replyText}
                      onChangeText={setReplyText}
                      autoFocus
                    />
                    <TouchableOpacity 
                      style={styles.sendReplyBtn}
                      onPress={() => handleReply(r.id)}
                    >
                      <Ionicons name="send" size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
            
            <View style={{height: 40}} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (colors, isDark) => StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15, 23, 42, 0.52)' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: height * 0.88 },
  handleContainer: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceDim, borderWidth: 1, borderColor: colors.borderLight, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 20, paddingTop: 14 },
  summaryBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderLight, padding: 18, borderRadius: 24, marginBottom: 18 },
  scoreCol: { alignItems: 'center', paddingRight: 18, borderRightWidth: 1, borderRightColor: colors.borderLight },
  bigScore: { fontSize: 40, fontWeight: '900', color: colors.text, lineHeight: 44 },
  starsRow: { flexDirection: 'row', marginVertical: 4 },
  totalCount: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  barsCol: { flex: 1, paddingLeft: 18 },
  barRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  barLabel: { width: 10, fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  barBg: { flex: 1, height: 6, backgroundColor: colors.surfaceDim, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.warning, borderRadius: 3 },
  barPercent: { width: 32, fontSize: 10, color: colors.textMuted, textAlign: 'right', marginLeft: 8 },
  divider: { height: 1, backgroundColor: colors.borderLight, marginBottom: 18 },
  filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  listTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  sortBadge: { backgroundColor: colors.surfaceDim, borderWidth: 1, borderColor: colors.borderLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 50 },
  sortText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  reviewCard: { marginBottom: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderLight, borderRadius: 20, padding: 16 },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surfaceDim, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  userMeta: { flex: 1 },
  userName: { fontSize: 14, fontWeight: '700', color: colors.text },
  reviewDate: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  cardStars: { flexDirection: 'row', gap: 2 },
  verifiedTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  verifiedTagText: { fontSize: 11, color: colors.success, fontWeight: '700' },
  variantText: { fontSize: 12, color: colors.textMuted, marginBottom: 6, fontStyle: 'italic' },
  reviewText: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  helpfulRow: { flexDirection: 'row', marginTop: 12, gap: 16 },
  helpfulBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  helpfulText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  repliesList: { marginTop: 12, paddingLeft: 12 },
  replyItem: { flexDirection: 'row', marginBottom: 8 },
  replyLine: { width: 2, backgroundColor: colors.border, marginRight: 10, borderRadius: 1 },
  replyBubble: { flex: 1, backgroundColor: colors.surfaceDim, padding: 10, borderRadius: 12 },
  replyUser: { fontSize: 11, fontWeight: '800', color: colors.text, marginBottom: 2 },
  replyText: { fontSize: 12, color: colors.textSecondary, lineHeight: 16 },
  replyInputRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 },
  replyInput: { flex: 1, backgroundColor: colors.surfaceDim, color: colors.text, borderWidth: 1, borderColor: colors.borderLight, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 50, fontSize: 13 },
  sendReplyBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  writeReviewContainer: { backgroundColor: colors.surface, padding: 18, borderRadius: 24, marginBottom: 18, borderWidth: 1, borderColor: colors.borderLight },
  writeReviewTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 },
  writeStarsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  tagChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 50, backgroundColor: colors.surfaceDim, borderWidth: 1, borderColor: colors.border },
  tagChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  tagChipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  tagChipTextActive: { color: colors.primary, fontWeight: '700' },
  writeInput: { backgroundColor: colors.surfaceDim, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 12, minHeight: 80, textAlignVertical: 'top', fontSize: 14, marginBottom: 12 },
  submitBtn: { backgroundColor: colors.primary, minHeight: 48, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  submitBtnDisabled: { opacity: 0.45 },
  submitBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});

export default ReviewsModal;
