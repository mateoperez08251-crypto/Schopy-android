import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '../config/firebaseConfig';
import { useStore } from '../store/useStore';
import { submitProductReviewApi } from '../middleware/apiMiddleware';
import { sanitize } from '../middleware/security';

const { height } = Dimensions.get('window');

const ReviewsModal = ({ visible, onClose, reviews, avgRating, totalCount, product }) => {
  const insets = useSafeAreaInsets();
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
      alert('¡Gracias por tu reseña!');
    } catch (err) {
      alert('Hubo un error al enviar la reseña.');
    } finally {
      setIsSubmitting(false);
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
            <Text style={styles.title}>Reseñas de clientes</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#111" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {/* Rating Summary */}
            <View style={styles.summaryBox}>
              <View style={styles.scoreCol}>
                <Text style={styles.bigScore}>{avgRating.toFixed(1)}</Text>
                <View style={styles.starsRow}>
                  {[1,2,3,4,5].map(i => (
                    <Ionicons key={i} name="star" size={14} color={i <= Math.round(avgRating) ? "#FFB800" : "#EEE"} />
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
                      <Ionicons name={newRating >= i ? "star" : "star-outline"} size={28} color="#FFB800" />
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.writeInput}
                  placeholder="Comparte tu opinión sobre este producto..."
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
                      color={likesMap[r.id] ? colors?.primary || "#FF6B00" : "#666"} 
                    />
                    <Text style={[styles.helpfulText, likesMap[r.id] && { color: colors?.primary || "#FF6B00" }]}>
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

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: height * 0.85 },
  handleContainer: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E0E0E0' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 12 },
  title: { fontSize: 18, fontWeight: '800', color: '#111' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 24, paddingTop: 10 },
  summaryBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9F9F9', padding: 20, borderRadius: 20, marginBottom: 20 },
  scoreCol: { alignItems: 'center', paddingRight: 20, borderRightWidth: 1, borderRightColor: '#EEE' },
  bigScore: { fontSize: 44, fontWeight: '800', color: '#111', lineHeight: 48 },
  starsRow: { flexDirection: 'row', marginVertical: 4 },
  totalCount: { fontSize: 12, color: '#666', fontWeight: '500' },
  barsCol: { flex: 1, paddingLeft: 20 },
  barRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  barLabel: { width: 10, fontSize: 11, fontWeight: '700', color: '#444' },
  barBg: { flex: 1, height: 6, backgroundColor: '#EEE', borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: '#FFB800', borderRadius: 3 },
  barPercent: { width: 30, fontSize: 10, color: '#999', textAlign: 'right', marginLeft: 8 },
  divider: { height: 1, backgroundColor: '#EEE', marginBottom: 20 },
  filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  listTitle: { fontSize: 16, fontWeight: '800', color: '#111' },
  sortBadge: { backgroundColor: '#F0F0F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  sortText: { fontSize: 11, fontWeight: '600', color: '#666' },
  reviewCard: { marginBottom: 24, borderBottomWidth: 1, borderBottomColor: '#F5F5F5', paddingBottom: 20 },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F0F0F0', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  userMeta: { flex: 1 },
  userName: { fontSize: 14, fontWeight: '700', color: '#111' },
  reviewDate: { fontSize: 11, color: '#999', marginTop: 1 },
  cardStars: { flexDirection: 'row', gap: 2 },
  verifiedTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  verifiedTagText: { fontSize: 11, color: '#1E8F24', fontWeight: '700' },
  variantText: { fontSize: 12, color: '#666', marginBottom: 6, fontStyle: 'italic' },
  reviewText: { fontSize: 14, color: '#333', lineHeight: 22 },
  helpfulRow: { flexDirection: 'row', marginTop: 12, gap: 16 },
  helpfulBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  helpfulText: { fontSize: 12, color: '#666', fontWeight: '600' },
  repliesList: { marginTop: 12, paddingLeft: 12 },
  replyItem: { flexDirection: 'row', marginBottom: 8 },
  replyLine: { width: 2, backgroundColor: '#EEE', marginRight: 10, borderRadius: 1 },
  replyBubble: { flex: 1, backgroundColor: '#F5F7FA', padding: 10, borderRadius: 12 },
  replyUser: { fontSize: 11, fontWeight: '800', color: '#111', marginBottom: 2 },
  replyText: { fontSize: 12, color: '#444', lineHeight: 16 },
  replyInputRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 },
  replyInput: { flex: 1, backgroundColor: '#F0F2F5', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, fontSize: 13 },
  sendReplyBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  writeReviewContainer: { backgroundColor: '#F9F9F9', padding: 20, borderRadius: 20, marginBottom: 20, borderWidth: 1, borderColor: '#EEE' },
  writeReviewTitle: { fontSize: 16, fontWeight: '800', color: '#111', marginBottom: 12 },
  writeStarsRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  writeInput: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#DDD', borderRadius: 12, padding: 12, minHeight: 80, textAlignVertical: 'top', fontSize: 14, marginBottom: 12 },
  submitBtn: { backgroundColor: '#FF6B00', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  submitBtnDisabled: { backgroundColor: '#FFB380' },
  submitBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
});

export default ReviewsModal;
