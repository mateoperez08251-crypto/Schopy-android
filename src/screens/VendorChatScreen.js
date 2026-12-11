import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { auth, db } from '../config/firebaseConfig';
import {
  collection,
  query,
  where,
  orderBy,
  addDoc,
  serverTimestamp,
  onSnapshot,
  doc,
  getDocs,
  updateDoc,
  setDoc,
  increment,
} from 'firebase/firestore';
import { useStore } from '../store/useStore';
import { getAppReviewsService } from '../adapters/firebaseReviewsAdapter';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';
import { getCachedVendor } from '../utils/vendorCache';

const QUICK_REPLIES = [
  { label: '¿Tienen talla M?', text: '¿Tienen talla M?' },
  { label: '¿Cuándo llega?', text: '¿Cuándo llega a mi zona?' },
  { label: '¿Aceptan devolución?', text: '¿Aceptan devolución?' },
  { label: '¿Está disponible?', text: '¿Está disponible?' },
];

const CouponBubble = ({ item, isMe, colors, user, onSendAction }) => {
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    try {
      const couponsRef = collection(db, 'user_coupons');
      await addDoc(couponsRef, {
        userId: user?.uid,
        code: item.payload?.code || '',
        discount: item.payload?.discount || '',
        vendorId: item.vendorId || null,
        savedAt: serverTimestamp(),
        used: false,
      });
      setSaved(true);

      if (onSendAction) {
        onSendAction(`¡He guardado tu cupón "${item.payload?.code}"! ¡Gracias!`);
      }
    } catch (e) {
      console.log('Error al guardar cupón', e);
    }
  };

  return (
    <View
      style={{
        marginBottom: 4,
        padding: 12,
        backgroundColor: isMe ? 'rgba(255,255,255,0.12)' : colors.surfaceDim,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: isMe ? 'rgba(255,255,255,0.28)' : colors.borderLight,
        alignItems: 'center',
        width: 224,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '700', color: isMe ? '#FFFFFF' : colors.primary }}>
        Cupón de Descuento
      </Text>
      <Text
        style={{
          fontSize: 18,
          fontWeight: '800',
          color: isMe ? '#FFFFFF' : colors.primary,
          marginVertical: 8,
        }}
      >
        {item.payload?.discount}
      </Text>
      <Text
        style={{
          fontSize: 12,
          color: isMe ? 'rgba(255,255,255,0.9)' : colors.textMuted,
          marginBottom: 12,
        }}
      >
        Código: {item.payload?.code}
      </Text>

      {!isMe &&
        (saved ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.success,
              paddingVertical: 7,
              paddingHorizontal: 12,
              borderRadius: 50,
              width: '100%',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="checkmark" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>Guardado</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={{
              backgroundColor: colors.primary,
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 50,
              width: '100%',
            }}
            onPress={handleSave}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' }}>
              Guardar Cupón
            </Text>
          </TouchableOpacity>
        ))}
    </View>
  );
};

const ReviewBubble = ({ item, isMe, colors, vendorId, productId, onSendReview }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0 || submitting) return;
    setSubmitting(true);
    try {
      const cleanComment = sanitizeRouteText(comment, 1000);
      const res = await getAppReviewsService().submitReview({
        productId: productId || null,
        vendorId,
        rating,
        comment: cleanComment,
      });
      if (!res?.ok) {
        alert(res?.error || 'No se pudo enviar la calificación.');
        return;
      }
      setSubmitted(true);

      if (onSendReview) {
        onSendReview(
          `He calificado el servicio con ${rating} estrellas.\nMi comentario: "${cleanComment || 'Sin comentarios'}"`,
          'review_result',
          { rating, comment: cleanComment }
        );
      }
    } catch (e) {
      console.log('Error al enviar reseña', e);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <View
        style={{
          marginBottom: 4,
          padding: 12,
          backgroundColor: isMe ? 'rgba(255,255,255,0.12)' : colors.surfaceDim,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: isMe ? 'rgba(255,255,255,0.28)' : colors.borderLight,
          alignItems: 'center',
        }}
      >
        <Ionicons
          name="checkmark-circle"
          size={30}
          color={colors.success}
          style={{ marginBottom: 4 }}
        />
        <Text
          style={{
            fontSize: 14,
            fontWeight: '700',
            color: isMe ? '#FFFFFF' : colors.text,
            textAlign: 'center',
          }}
        >
          ¡Gracias por tu reseña!
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{
        marginBottom: 4,
        padding: 12,
        backgroundColor: isMe ? 'rgba(255,255,255,0.12)' : colors.surfaceDim,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: isMe ? 'rgba(255,255,255,0.28)' : colors.borderLight,
        alignItems: 'center',
        width: 256,
      }}
    >
      <Ionicons name="star" size={26} color="#D97706" style={{ marginBottom: 4 }} />
      <Text
        style={{
          fontSize: 14,
          fontWeight: '700',
          color: isMe ? '#FFFFFF' : colors.text,
          textAlign: 'center',
          marginBottom: 8,
        }}
      >
        {item.payload?.title || 'Dinos tu experiencia'}
      </Text>

      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <TouchableOpacity key={i} onPress={() => setRating(i)}>
            <Ionicons
              name={rating >= i ? 'star' : 'star-outline'}
              size={26}
              color={
                rating >= i
                  ? '#D97706'
                  : isMe
                    ? 'rgba(255,255,255,0.5)'
                    : colors.borderStrong
              }
            />
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        style={{
          width: '100%',
          backgroundColor: isMe ? 'rgba(255,255,255,0.18)' : colors.surface,
          borderRadius: 12,
          padding: 10,
          color: isMe ? '#FFFFFF' : colors.text,
          minHeight: 60,
          textAlignVertical: 'top',
          marginBottom: 10,
          borderWidth: 1,
          borderColor: isMe ? 'rgba(255,255,255,0.15)' : colors.border,
        }}
        placeholder="Escribe tu opinión aquí..."
        placeholderTextColor={isMe ? 'rgba(255,255,255,0.6)' : colors.textMuted}
        multiline
        value={comment}
        onChangeText={setComment}
      />

      <TouchableOpacity
        style={{
          backgroundColor:
            rating > 0
              ? colors.primary
              : isMe
                ? 'rgba(255,255,255,0.28)'
                : colors.border,
          paddingVertical: 9,
          paddingHorizontal: 14,
          borderRadius: 50,
          width: '100%',
        }}
        disabled={rating === 0 || submitting}
        onPress={handleSubmit}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' }}>
          {submitting ? 'Enviando...' : 'Enviar Reseña'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const VendorChatScreen = ({ route, navigation }) => {
  const rawParams = route.params ?? {};
  const vendorId = sanitizeRouteId(rawParams.vendorId);
  const rawVendorName = sanitizeRouteText(rawParams.vendorName, 80);
  const cachedVendor = getCachedVendor(vendorId);
  const vendorName =
    (!rawVendorName || rawVendorName === 'Tienda verificada'
      ? cachedVendor?.store_name
      : rawVendorName) ||
    cachedVendor?.store_name ||
    rawVendorName ||
    'Tienda en Schopy';
  const rawProductName = sanitizeRouteText(rawParams.productName, 100);
  const productName = rawProductName || 'este producto';
  const safeProductId = sanitizeRouteId(rawParams.productId);
  const rawVendorAvatar =
    typeof rawParams.vendorAvatar === 'string' && rawParams.vendorAvatar.startsWith('https://')
      ? rawParams.vendorAvatar
      : null;
  const vendorCity = sanitizeRouteText(rawParams.vendorCity, 40) || 'República Dominicana';

  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const flatListRef = useRef(null);

  const user = useStore((state) => state.user);
  const products = useStore((state) => state.products) || [];
  const [chatId, setChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  const matchedProduct = useMemo(
    () =>
      safeProductId ? products.find((p) => String(p.id) === String(safeProductId)) || null : null,
    [products, safeProductId]
  );

  const showProductStrip = Boolean(
    matchedProduct ||
      (rawProductName && rawProductName.trim().toLowerCase() !== 'productos en general')
  );

  const displayProductName = matchedProduct?.name || productName;
  const rawProductImg = matchedProduct
    ? Array.isArray(matchedProduct.images)
      ? matchedProduct.images[0]
      : matchedProduct.image
    : null;
  const productImg =
    typeof rawProductImg === 'string' && rawProductImg.startsWith('https://')
      ? rawProductImg
      : null;

  // 1. Check or Create Chat
  useEffect(() => {
    if (!user?.uid || !vendorId) {
      setLoading(false);
      return;
    }

    const initChat = async () => {
      try {
        const chatsRef = collection(db, 'vendor_chats');
        const q = query(
          chatsRef,
          where('vendorId', '==', vendorId),
          where('userId', '==', user.uid)
        );
        const snap = await getDocs(q);

        let cId;
        if (!snap.empty) {
          cId = snap.docs[0].id;
        } else {
          const newChatRef = doc(chatsRef);
          await setDoc(newChatRef, {
            vendorId,
            userId: user.uid,
            userName: user.name || 'Usuario',
            productName: productName || '',
            lastMessage: '',
            updatedAt: serverTimestamp(),
            unreadAdmin: 0,
            unreadUser: 0,
          });
          cId = newChatRef.id;
        }
        setChatId(cId);
      } catch (err) {
        console.error('Error init chat:', err);
      } finally {
        setLoading(false);
      }
    };
    initChat();
  }, [user, vendorId, productName]);

  // 2. Subscribe to messages
  useEffect(() => {
    if (!chatId) return;

    const msgRef = collection(db, `vendor_chats/${chatId}/messages`);
    const fifteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
    const q = query(
      msgRef,
      where('timestamp', '>=', fifteenDaysAgo),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          time: data.timestamp
            ? data.timestamp
                .toDate()
                .toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })
            : new Date().toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' }),
        };
      });
      setMessages(msgs);

      const chatDoc = doc(db, `vendor_chats/${chatId}`);
      updateDoc(chatDoc, { unreadUser: 0 }).catch((e) => console.log(e));
    });

    return () => unsubscribe();
  }, [chatId]);

  const sendMessage = async (msgText, msgType = 'text', payload = null) => {
    const trimmed = (msgText ?? text).trim();
    if (!trimmed || !chatId) return;

    setText('');

    try {
      const msgRef = collection(db, `vendor_chats/${chatId}/messages`);
      const msgData = {
        text: trimmed,
        type: msgType,
        sender: 'user',
        timestamp: serverTimestamp(),
      };
      if (payload) {
        msgData.payload = payload;
      }
      await addDoc(msgRef, msgData);

      const chatDoc = doc(db, `vendor_chats/${chatId}`);
      await updateDoc(chatDoc, {
        lastMessage: trimmed,
        updatedAt: serverTimestamp(),
        unreadAdmin: increment(1),
      });
    } catch (err) {
      console.error('Error sending msg:', err);
    }
  };

  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [messages]);

  const renderMessage = ({ item }) => {
    const isMe = item.sender === 'user';
    return (
      <View style={[styles.msgGroup, isMe ? styles.msgGroupMe : styles.msgGroupVendor]}>
        <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleVendor]}>
          {item.type === 'coupon' && (
            <CouponBubble
              item={item}
              isMe={isMe}
              colors={colors}
              user={user}
              onSendAction={sendMessage}
            />
          )}

          {item.type === 'review' && (
            <ReviewBubble
              item={item}
              isMe={isMe}
              colors={colors}
              vendorId={vendorId}
              productId={safeProductId}
              onSendReview={sendMessage}
            />
          )}

          {(!item.type || item.type === 'text' || item.type === 'review_result') && (
            <Text style={[styles.bubbleText, isMe && styles.bubbleTextMe]}>{item.text}</Text>
          )}
        </View>
        <Text style={styles.bubbleTime}>
          {isMe ? `${item.time} · Enviado` : item.time}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.safe}>
      {/* HEADER */}
      <View style={[styles.headerSafe, { paddingTop: Math.max(insets.top, StatusBar.currentHeight || 28) }]}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              delayPressIn={0}
              hitSlop={8}
              onPress={() => {
                Keyboard.dismiss();
                navigation.goBack();
              }}
              accessibilityRole="button"
              accessibilityLabel="Volver a la tienda"
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>

            {rawVendorAvatar ? (
              <Image
                source={{ uri: rawVendorAvatar }}
                alt={vendorName}
                accessibilityLabel={vendorName}
                style={styles.headerAvatarImg}
                accessible={true}
                accessibilityRole="image"
              />
            ) : (
              <View style={styles.headerAvatar}>
                <Ionicons name="storefront" size={18} color={colors.primary} />
              </View>
            )}

            <View style={styles.vendorTitleWrap}>
              <Text style={styles.vendorName} numberOfLines={1}>
                {vendorName}
              </Text>
              <Text style={styles.vendorSub} numberOfLines={1}>
                Tienda verificada · {vendorCity}
              </Text>
            </View>
          </View>

          <View style={styles.onlinePill}>
            <Text style={styles.onlinePillText}>En línea</Text>
          </View>
        </View>
      </View>

      {/* PRODUCT CONTEXT STRIP */}
      {showProductStrip && (
        <View style={styles.productStrip}>
          <View style={styles.productStripLeft}>
            {productImg ? (
              <Image
                source={{ uri: productImg }}
                alt={displayProductName}
                accessibilityLabel={displayProductName}
                style={styles.productThumb}
                accessible={true}
                accessibilityRole="image"
              />
            ) : (
              <View style={styles.productThumbPlaceholder}>
                <Ionicons name="cube-outline" size={18} color={colors.primary} />
              </View>
            )}
            <View style={styles.productMeta}>
              <Text style={styles.productName} numberOfLines={1}>
                {displayProductName}
              </Text>
              <Text style={styles.productSub} numberOfLines={1}>
                {matchedProduct?.price != null
                  ? `RD$ ${Number(matchedProduct.price).toLocaleString('en-US', {
                      maximumFractionDigits: 0,
                    })} · Envío RD`
                  : 'Producto consultado'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.productViewBtn}
            onPress={() =>
              matchedProduct
                ? navigation.navigate('Detail', { id: matchedProduct.id })
                : navigation.goBack()
            }
            activeOpacity={0.85}
          >
            <Text style={styles.productViewText}>Ver</Text>
          </TouchableOpacity>
        </View>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* CHAT THREAD */}
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              messages.length > 0 ? (
                <View style={styles.datePill}>
                  <Text style={styles.datePillText}>Hoy · Chat con la tienda</Text>
                </View>
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="chatbubbles-outline" size={28} color={colors.textMuted} />
                </View>
                <Text style={styles.emptyTitle}>
                  {user?.uid ? 'Inicia la conversación' : 'Inicia sesión para chatear'}
                </Text>
                <Text style={styles.emptySub}>
                  {user?.uid
                    ? 'Envía una pregunta o elige una respuesta rápida para escribir a esta tienda.'
                    : 'Necesitas tu cuenta activa para enviar mensajes a la tienda.'}
                </Text>
              </View>
            }
          />
        )}

        {/* BOTTOM COMPOSER DOCK */}
        <View style={[styles.composerDock, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <FlatList
            data={QUICK_REPLIES}
            keyExtractor={(item) => item.label}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickList}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.quickChip}
                onPress={() => sendMessage(item.text)}
                activeOpacity={0.85}
              >
                <Text style={styles.quickChipText}>{item.label}</Text>
              </TouchableOpacity>
            )}
          />

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Escribe tu pregunta a la tienda..."
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={500}
              returnKeyType="default"
              accessibilityLabel="Escribe un mensaje para la tienda"
            />

            <TouchableOpacity
              style={[styles.sendBtn, Boolean(text.trim() && chatId) && styles.sendBtnActive]}
              onPress={() => sendMessage()}
              disabled={!text.trim() || !chatId}
              accessibilityRole="button"
              accessibilityLabel="Enviar mensaje"
              activeOpacity={0.85}
            >
              <Ionicons name="send" size={19} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    headerSafe: {
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingHorizontal: 20,
      paddingVertical: 12,
    },
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minWidth: 0,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerAvatarImg: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceDim,
    },
    headerAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primaryLight,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    vendorTitleWrap: { flex: 1, minWidth: 0 },
    vendorName: { fontSize: 16, fontWeight: '800', color: colors.text },
    vendorSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
    onlinePill: {
      borderRadius: 50,
      backgroundColor: colors.successSoft,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    onlinePillText: { fontSize: 11, fontWeight: '700', color: colors.success },

    productStrip: {
      marginHorizontal: 20,
      marginTop: 12,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      paddingHorizontal: 14,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    productStripLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minWidth: 0,
    },
    productThumb: {
      width: 40,
      height: 40,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.borderLight,
      backgroundColor: colors.surfaceDim,
    },
    productThumbPlaceholder: {
      width: 40,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    productMeta: { flex: 1, minWidth: 0 },
    productName: { fontSize: 13, fontWeight: '700', color: colors.text },
    productSub: {
      fontSize: 12,
      color: colors.primary,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    productViewBtn: {
      borderRadius: 50,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    productViewText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },

    centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listContent: {
      paddingHorizontal: 20,
      paddingVertical: 16,
      gap: 14,
      flexGrow: 1,
    },
    datePill: {
      alignSelf: 'center',
      borderRadius: 50,
      backgroundColor: colors.surfaceDim,
      paddingHorizontal: 12,
      paddingVertical: 5,
      marginBottom: 4,
    },
    datePillText: { fontSize: 11, fontWeight: '600', color: colors.textMuted },

    msgGroup: { maxWidth: '85%' },
    msgGroupMe: { alignSelf: 'flex-end', alignItems: 'flex-end' },
    msgGroupVendor: { alignSelf: 'flex-start', alignItems: 'flex-start' },
    bubble: {
      borderRadius: 24,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    bubbleVendor: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    bubbleMe: {
      backgroundColor: colors.primary,
    },
    bubbleText: { fontSize: 14, color: colors.text, lineHeight: 20 },
    bubbleTextMe: { color: '#FFFFFF' },
    bubbleTime: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 4,
      paddingHorizontal: 4,
      fontVariant: ['tabular-nums'],
    },

    emptyBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 48,
      paddingHorizontal: 20,
      gap: 10,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center' },
    emptySub: {
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 19,
    },

    composerDock: {
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingHorizontal: 20,
      paddingTop: 10,
      gap: 10,
    },
    quickList: { gap: 8 },
    quickChip: {
      borderRadius: 50,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    quickChipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
    inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
    input: {
      flex: 1,
      minHeight: 44,
      maxHeight: 100,
      borderRadius: 50,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 16,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.text,
    },
    sendBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendBtnActive: { backgroundColor: colors.primary },
  });

export default VendorChatScreen;
