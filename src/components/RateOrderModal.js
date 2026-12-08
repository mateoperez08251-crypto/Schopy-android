import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../config/firebaseConfig';
import { submitProductReviewApi } from '../middleware/apiMiddleware';
import { sanitize } from '../middleware/security';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useToast } from './Toast';

const ASPECT_TAGS = ['Talla exacta', 'Buena calidad', 'Bien empacado', 'Envío rápido', 'Buen precio'];

const RateOrderModal = ({ visible, order, onClose, onReviewSubmitted }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const items = useMemo(
    () => (Array.isArray(order?.items) ? order.items : []),
    [order]
  );

  const [ratingsMap, setRatingsMap] = useState({});
  const [commentsMap, setCommentsMap] = useState({});
  const [tagsMap, setTagsMap] = useState({});
  const [submittedMap, setSubmittedMap] = useState({});
  const [submittingId, setSubmittingId] = useState(null);
  const [deliveryVote, setDeliveryVote] = useState(null);

  useEffect(() => {
    if (visible) {
      setRatingsMap({});
      setCommentsMap({});
      setTagsMap({});
      setSubmittedMap({});
      setSubmittingId(null);
      setDeliveryVote(null);
    }
  }, [visible, order?.id]);

  const shortId = String(order?.id || 'SCH').slice(0, 8).toUpperCase();
  const submittedCount = Object.values(submittedMap).filter(Boolean).length;
  const maxPoints = Math.max(25, items.length * 25);

  const handleToggleTag = useCallback((itemKey, tag) => {
    setTagsMap((prev) => {
      const current = prev[itemKey] || [];
      const exists = current.includes(tag);
      const next = exists ? current.filter((t) => t !== tag) : [...current, tag];
      return { ...prev, [itemKey]: next };
    });
    setCommentsMap((prev) => {
      const cur = prev[itemKey] || '';
      if (cur.includes(tag)) return prev;
      return { ...prev, [itemKey]: cur.trim() ? `${cur.trim()} · ${tag}` : tag };
    });
  }, []);

  const handleSubmitItem = useCallback(
    async (item, itemKey) => {
      if (submittingId || submittedMap[itemKey]) return;
      const rating = ratingsMap[itemKey] || 5;
      const cleanComment = sanitize(commentsMap[itemKey] || '', 1000);
      if (!item?.id) {
        showToast('Producto no disponible para reseña', 'error');
        return;
      }

      setSubmittingId(itemKey);
      try {
        const fbUser = auth?.currentUser;
        const idToken = fbUser ? await fbUser.getIdToken().catch(() => null) : null;
        if (!idToken) {
          showToast('Vuelve a iniciar sesión para enviar tu reseña', 'error');
          return;
        }

        const res = await submitProductReviewApi(idToken, {
          productId: item.id,
          vendorId: item.vendorId || null,
          rating,
          comment: cleanComment,
        });

        if (!res?.ok) {
          showToast(res?.error || 'No se pudo enviar la reseña', 'error');
          return;
        }

        setSubmittedMap((prev) => ({ ...prev, [itemKey]: true }));
        showToast('Reseña enviada', 'success');
        onReviewSubmitted?.({
          id: `${order?.id || 'ord'}_${itemKey}`,
          productId: item.id,
          rating,
          comment: cleanComment || 'Excelente compra',
          createdAt: { toDate: () => new Date() },
        });
      } catch {
        showToast('Error al enviar la reseña', 'error');
      } finally {
        setSubmittingId(null);
      }
    },
    [submittingId, submittedMap, ratingsMap, commentsMap, order?.id, onReviewSubmitted, showToast]
  );

  const handleDeliveryVote = useCallback(
    (vote) => {
      setDeliveryVote(vote);
      showToast('¡Gracias por calificar la entrega!', 'success');
    },
    [showToast]
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView edges={['top']} style={styles.safe}>
        {/* Header limpio sin logo */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              accessibilityLabel="Cerrar y volver a Mis reseñas"
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
            <View style={styles.headerTextCol}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {`Calificar pedido #${shortId}`}
              </Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {`${submittedCount} de ${items.length} calificados`}
              </Text>
            </View>
          </View>

          <View style={styles.ptsPill}>
            <Ionicons name="star" size={14} color={colors.gold} />
            <Text style={styles.ptsPillText}>{`+${maxPoints} pts`}</Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 20) + 24 },
          ]}
        >
          {items.map((item, idx) => {
            const itemKey = String(item.id || idx);
            const rating = ratingsMap[itemKey] || 5;
            const selectedTags = tagsMap[itemKey] || [];
            const isSent = Boolean(submittedMap[itemKey]);
            const isBusy = submittingId === itemKey;
            const storeName = item.store || item.vendorName || 'Tienda Schopy';
            const metaText = [
              item.name || 'Artículo Schopy',
              item.size ? `Talla ${item.size}` : null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <View key={itemKey} style={styles.card}>
                <View style={styles.itemTopRow}>
                  {item.image ? (
                    <Image
                      source={{ uri: item.image }}
                      alt={item.name || 'Producto a calificar'}
                      accessibilityLabel={item.name || 'Producto a calificar'}
                      style={styles.thumb56}
                    />
                  ) : (
                    <View style={styles.thumbFallback}>
                      <Ionicons name="cube-outline" size={22} color={colors.textMuted} />
                    </View>
                  )}

                  <View style={styles.itemInfoCol}>
                    <Text style={styles.itemCounter}>
                      {`Artículo ${idx + 1} de ${items.length}`}
                    </Text>
                    <Text style={styles.storeName} numberOfLines={1}>
                      {storeName}
                    </Text>
                    <Text style={styles.itemMeta} numberOfLines={1}>
                      {metaText}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusPill,
                      isSent && {
                        backgroundColor: colors.successSoft,
                        borderColor: colors.successSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        isSent && { color: colors.success },
                      ]}
                    >
                      {isSent ? 'Enviada' : 'Pendiente'}
                    </Text>
                  </View>
                </View>

                <View style={styles.starsBar}>
                  <Text style={styles.starsLabel}>Calificación</Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <TouchableOpacity
                        key={star}
                        disabled={isSent}
                        onPress={() =>
                          setRatingsMap((prev) => ({ ...prev, [itemKey]: star }))
                        }
                        accessibilityLabel={`${star} estrellas`}
                      >
                        <Ionicons
                          name={rating >= star ? 'star' : 'star-outline'}
                          size={22}
                          color={rating >= star ? colors.warning : colors.textMuted}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.tagsWrap}>
                  {ASPECT_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <TouchableOpacity
                        key={tag}
                        disabled={isSent}
                        style={[styles.tagChip, active && styles.tagChipActive]}
                        onPress={() => handleToggleTag(itemKey, tag)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.tagChipText,
                            active && styles.tagChipTextActive,
                          ]}
                        >
                          {tag}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TextInput
                  editable={!isSent}
                  value={commentsMap[itemKey] || ''}
                  onChangeText={(txt) =>
                    setCommentsMap((prev) => ({ ...prev, [itemKey]: txt }))
                  }
                  placeholder={`¿Cómo estuvo tu compra con ${storeName}?`}
                  placeholderTextColor={colors.textMuted}
                  multiline
                  textAlignVertical="top"
                  style={styles.commentInput}
                  maxLength={500}
                />

                <TouchableOpacity
                  style={[styles.submitBtn, (isSent || isBusy) && styles.submitBtnDone]}
                  disabled={isSent || isBusy}
                  onPress={() => handleSubmitItem(item, itemKey)}
                  activeOpacity={0.85}
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitBtnText}>
                      {isSent ? 'Reseña publicada' : `Enviar reseña (${rating} ★)`}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            );
          })}

          {/* Delivery Experience Rating */}
          <View style={styles.deliveryCard}>
            <View style={styles.deliveryLeft}>
              <View style={styles.deliveryIconCircle}>
                <Ionicons name="car-outline" size={19} color={colors.primary} />
              </View>
              <View style={styles.deliveryTextCol}>
                <Text style={styles.deliveryTitle} numberOfLines={1}>
                  {`Entrega ${order?.carrier || 'Caribe Express'}`}
                </Text>
                <Text style={styles.deliverySub} numberOfLines={1}>
                  ¿Llegó a tiempo en tu provincia?
                </Text>
              </View>
            </View>

            <View style={styles.deliveryVotes}>
              <TouchableOpacity
                style={[
                  styles.voteBtn,
                  deliveryVote === 'si' && {
                    borderColor: colors.success,
                    backgroundColor: colors.successSoft,
                  },
                ]}
                onPress={() => handleDeliveryVote('si')}
                accessibilityLabel="Entrega buena"
              >
                <Ionicons
                  name="thumbs-up-outline"
                  size={18}
                  color={deliveryVote === 'si' ? colors.success : colors.textSecondary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.voteBtn,
                  deliveryVote === 'no' && {
                    borderColor: colors.danger,
                    backgroundColor: colors.dangerSoft,
                  },
                ]}
                onPress={() => handleDeliveryVote('no')}
                accessibilityLabel="Entrega con problema"
              >
                <Ionicons
                  name="thumbs-down-outline"
                  size={18}
                  color={deliveryVote === 'no' ? colors.danger : colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      gap: 10,
    },
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    closeBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: {
      flex: 1,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    ptsPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.warningSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    ptsPillText: {
      color: colors.warning,
      fontSize: 11.5,
      fontWeight: '700',
    },

    content: {
      paddingHorizontal: 20,
      paddingTop: 16,
      gap: 14,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
    },
    itemTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    thumb56: {
      width: 56,
      height: 56,
      borderRadius: 12,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    thumbFallback: {
      width: 56,
      height: 56,
      borderRadius: 12,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    itemInfoCol: {
      flex: 1,
      gap: 2,
    },
    itemCounter: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '700',
    },
    storeName: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    itemMeta: {
      color: colors.textMuted,
      fontSize: 12,
    },
    statusPill: {
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    statusPillText: {
      color: colors.textMuted,
      fontSize: 11,
      fontWeight: '600',
    },

    starsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 10,
    },
    starsLabel: {
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    starsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },

    tagsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    tagChip: {
      paddingHorizontal: 10,
      minHeight: 30,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tagChipActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryEdge,
    },
    tagChipText: {
      color: colors.textSecondary,
      fontSize: 11.5,
      fontWeight: '600',
    },
    tagChipTextActive: {
      color: colors.primaryDark,
      fontWeight: '700',
    },

    commentInput: {
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      minHeight: 68,
      color: colors.text,
      fontSize: 13.5,
    },
    submitBtn: {
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
    },
    submitBtnDone: {
      opacity: 0.6,
    },
    submitBtnText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },

    deliveryCard: {
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    deliveryLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    deliveryIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deliveryTextCol: {
      flex: 1,
      gap: 2,
    },
    deliveryTitle: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    deliverySub: {
      color: colors.textMuted,
      fontSize: 12,
    },
    deliveryVotes: {
      flexDirection: 'row',
      gap: 8,
    },
    voteBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

export default RateOrderModal;

