import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius } from '../theme/spacing';
import { auth, db } from '../config/firebaseConfig';
import { collection, query, where, orderBy, addDoc, serverTimestamp, onSnapshot, doc, getDocs, updateDoc, setDoc, increment } from 'firebase/firestore';
import { useStore } from '../store/useStore';
import { submitProductReviewApi } from '../middleware/apiMiddleware';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';

const QUICK_REPLIES = [
  '¿Está disponible?',
  '¿Hacen envíos a mi zona?',
  '¿Tienen garantía?',
  '¿Aceptan pagos en cuotas?',
];

const CouponBubble = ({ item, isMe, colors, user, onSendAction }) => {
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    try {
      // Guardar en la colección global de user_coupons
      const couponsRef = collection(db, 'user_coupons');
      await addDoc(couponsRef, {
        userId: user?.uid,
        code: item.payload?.code || '',
        discount: item.payload?.discount || '',
        vendorId: item.vendorId || null,
        savedAt: serverTimestamp(),
        used: false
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
    <View style={{ marginBottom: 4, padding: 12, backgroundColor: isMe ? 'rgba(255,255,255,0.1)' : '#f8fafc', borderRadius: 8, borderWidth: 1, borderColor: isMe ? 'rgba(255,255,255,0.3)' : '#e2e8f0', alignItems: 'center', width: 220 }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: isMe ? '#fff' : colors.primary }}>🎟️ Cupón de Descuento</Text>
      <Text style={{ fontSize: 18, fontWeight: '800', color: isMe ? '#fff' : colors.primary, marginVertical: 8 }}>{item.payload?.discount}</Text>
      <Text style={{ fontSize: 12, color: isMe ? '#fff' : colors.textMuted, marginBottom: 12 }}>Código: {item.payload?.code}</Text>
      
      {!isMe && (
        saved ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#10b981', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, width: '100%', justifyContent: 'center' }}>
            <Ionicons name="checkmark" size={16} color="#fff" style={{ marginRight: 4 }} />
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold' }}>Guardado</Text>
          </View>
        ) : (
          <TouchableOpacity 
            style={{ backgroundColor: colors.primary, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, width: '100%' }}
            onPress={handleSave}
          >
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', textAlign: 'center' }}>Guardar Cupón</Text>
          </TouchableOpacity>
        )
      )}
    </View>
  );
};

const ReviewBubble = ({ item, isMe, colors, vendorId, user, productId, onSendReview }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0 || submitting) return;
    setSubmitting(true);
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => null);
      if (!idToken) {
        alert('Inicia sesión de nuevo para enviar tu calificación.');
        return;
      }

      const cleanComment = sanitizeRouteText(comment, 1000);
      const res = await submitProductReviewApi(idToken, {
        productId: productId || null,
        vendorId,
        rating,
        comment: cleanComment,
      });
      if (!res.ok) {
        alert(res.error || 'No se pudo enviar la calificación.');
        return;
      }
      setSubmitted(true);

      // Enviar notificación al chat para que el vendedor lo vea
      if (onSendReview) {
        onSendReview(
          `He calificado el servicio con ${rating} ⭐.\nMi comentario: "${cleanComment || 'Sin comentarios'}"`,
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
      <View style={{ marginBottom: 4, padding: 12, backgroundColor: isMe ? 'rgba(255,255,255,0.1)' : '#f8fafc', borderRadius: 8, borderWidth: 1, borderColor: isMe ? 'rgba(255,255,255,0.3)' : '#e2e8f0', alignItems: 'center' }}>
        <Ionicons name="checkmark-circle" size={32} color="#10b981" style={{ marginBottom: 4 }} />
        <Text style={{ fontSize: 14, fontWeight: 'bold', color: isMe ? '#fff' : colors.text, textAlign: 'center' }}>
          ¡Gracias por tu reseña!
        </Text>
      </View>
    );
  }

  return (
    <View style={{ marginBottom: 4, padding: 12, backgroundColor: isMe ? 'rgba(255,255,255,0.1)' : '#f8fafc', borderRadius: 8, borderWidth: 1, borderColor: isMe ? 'rgba(255,255,255,0.3)' : '#e2e8f0', alignItems: 'center', width: 260 }}>
      <Ionicons name="star" size={28} color="#fbbf24" style={{ marginBottom: 4 }} />
      <Text style={{ fontSize: 14, fontWeight: 'bold', color: isMe ? '#fff' : colors.text, textAlign: 'center', marginBottom: 4 }}>
        {item.payload?.title || 'Dinos tu experiencia'}
      </Text>
      
      <View style={{ flexDirection: 'row', gap: 4, marginBottom: 8 }}>
        {[1,2,3,4,5].map(i => (
          <TouchableOpacity key={i} onPress={() => setRating(i)}>
            <Ionicons 
              name={rating >= i ? "star" : "star-outline"} 
              size={28} 
              color={rating >= i ? "#fbbf24" : (isMe ? 'rgba(255,255,255,0.5)' : '#cbd5e1')} 
            />
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        style={{
          width: '100%',
          backgroundColor: isMe ? 'rgba(255,255,255,0.2)' : '#fff',
          borderRadius: 6,
          padding: 8,
          color: isMe ? '#fff' : colors.text,
          minHeight: 60,
          textAlignVertical: 'top',
          marginBottom: 8,
          borderWidth: 1,
          borderColor: isMe ? 'rgba(255,255,255,0.1)' : '#e2e8f0'
        }}
        placeholder="Escribe tu opinión aquí..."
        placeholderTextColor={isMe ? 'rgba(255,255,255,0.5)' : '#94a3b8'}
        multiline
        value={comment}
        onChangeText={setComment}
      />

      <TouchableOpacity 
        style={{ 
          backgroundColor: rating > 0 ? colors.primary : (isMe ? 'rgba(255,255,255,0.3)' : '#cbd5e1'), 
          paddingVertical: 8, 
          paddingHorizontal: 12, 
          borderRadius: 6, 
          width: '100%' 
        }}
        disabled={rating === 0 || submitting}
        onPress={handleSubmit}
      >
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: 'bold', textAlign: 'center' }}>
          {submitting ? 'Enviando...' : 'Enviar Reseña'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const VendorChatScreen = ({ route, navigation }) => {
  const rawParams = route.params ?? {};
  const vendorId = sanitizeRouteId(rawParams.vendorId);
  const vendorName = sanitizeRouteText(rawParams.vendorName, 80) || 'Tienda en Schopy';
  const productName = sanitizeRouteText(rawParams.productName, 100) || 'este producto';
  const safeProductId = sanitizeRouteId(rawParams.productId);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = getStyles(colors);
  const flatListRef = useRef(null);
  
  const user = useStore(state => state.user);
  const [chatId, setChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  // 1. Check or Create Chat
  useEffect(() => {
    if (!user?.uid || !vendorId) {
      setLoading(false);
      return;
    }

    const initChat = async () => {
      try {
        const chatsRef = collection(db, 'vendor_chats');
        const q = query(chatsRef, where('vendorId', '==', vendorId), where('userId', '==', user.uid));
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
            unreadUser: 0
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
  }, [user, vendorId]);

  // 2. Subscribe to messages
  useEffect(() => {
    if (!chatId) return;

    const msgRef = collection(db, `vendor_chats/${chatId}/messages`);
    
    // Filtramos para que los mensajes de más de 15 días desaparezcan (simulando que se borran)
    const fifteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
    const q = query(
      msgRef, 
      where('timestamp', '>=', fifteenDaysAgo),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          time: data.timestamp 
            ? data.timestamp.toDate().toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' }) 
            : new Date().toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })
        };
      });
      setMessages(msgs);
      
      // Mark as read when we view it
      const chatDoc = doc(db, `vendor_chats/${chatId}`);
      updateDoc(chatDoc, { unreadUser: 0 }).catch(e => console.log(e));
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
        timestamp: serverTimestamp()
      };
      if (payload) {
        msgData.payload = payload;
      }
      await addDoc(msgRef, msgData);

      const chatDoc = doc(db, `vendor_chats/${chatId}`);
      await updateDoc(chatDoc, {
        lastMessage: trimmed,
        updatedAt: serverTimestamp(),
        unreadAdmin: increment(1)
      });
    } catch (err) {
      console.error('Error sending msg:', err);
    }
  };

  useEffect(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages]);

  const renderMessage = ({ item }) => {
    const isMe = item.sender === 'user';
    return (
      <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowVendor]}>
        {!isMe && (
          <View style={styles.vendorAvatar}>
            <Ionicons name="storefront" size={14} color={colors.primary} />
          </View>
        )}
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
              user={user} 
              productId={safeProductId} 
              onSendReview={sendMessage}
            />
          )}

          {(!item.type || item.type === 'text') && (
            <Text style={[styles.bubbleText, isMe && styles.bubbleTextMe]}>{item.text}</Text>
          )}
          <Text style={[styles.bubbleTime, isMe && styles.bubbleTimeMe]}>{item.time}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.safe, { paddingBottom: insets.bottom }]}>
      {/* HEADER */}
      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.vendorInfo}>
            <View style={styles.headerAvatar}>
              <Ionicons name="storefront" size={20} color={colors.primary} />
            </View>
            <View>
              <View style={styles.nameRow}>
                <Text style={styles.vendorName} numberOfLines={1}>{vendorName}</Text>
                <Ionicons name="checkmark-circle" size={14} color="#008CFF" />
              </View>
              <Text style={styles.onlineText}>● En línea ahora</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.backBtn}>
            <Ionicons name="call-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* PRODUCT CONTEXT CHIP */}
      <View style={styles.productChip}>
        <Ionicons name="cube-outline" size={12} color={colors.primary} />
        <Text style={styles.productChipText} numberOfLines={1}>
          Consultando: {productName}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* MESSAGES */}
        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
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
          />
        )}

        {/* QUICK REPLIES */}
        <View style={styles.quickRow}>
          <FlatList
            data={QUICK_REPLIES}
            keyExtractor={(q) => q}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickList}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.quickChip} onPress={() => sendMessage(item)}>
                <Text style={styles.quickChipText}>{item}</Text>
              </TouchableOpacity>
            )}
          />
        </View>

        {/* INPUT BAR */}
        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TouchableOpacity style={styles.attachBtn}>
            <Ionicons name="attach" size={22} color={colors.textMuted} />
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Escribe un mensaje..."
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={500}
            returnKeyType="default"
          />

          <TouchableOpacity
            style={[styles.sendBtn, text.trim() && styles.sendBtnActive]}
            onPress={() => sendMessage()}
            disabled={!text.trim()}
          >
            <Ionicons name="send" size={18} color={text.trim() ? '#fff' : colors.textMuted} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  headerSafe: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 4,
  },
  backBtn: {
    width: 44, height: 56,
    alignItems: 'center', justifyContent: 'center',
  },
  vendorInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginLeft: 4,
  },
  headerAvatar: {
    width: 38, height: 38,
    borderRadius: 19,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  vendorName: { fontSize: 15, fontWeight: '800', color: colors.text, maxWidth: 180 },
  onlineText: { fontSize: 11, color: colors.success, fontWeight: '600', marginTop: 1 },

  productChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.primaryEdge,
  },
  productChipText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
    flex: 1,
  },

  listContent: { padding: 16, paddingBottom: 8, gap: 12 },

  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowMe: { justifyContent: 'flex-end' },
  msgRowVendor: { justifyContent: 'flex-start' },

  vendorAvatar: {
    width: 28, height: 28,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primaryEdge,
  },

  bubble: {
    maxWidth: '75%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleVendor: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleMe: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  bubbleTextMe: { color: '#fff' },
  bubbleTime: { fontSize: 10, color: colors.textMuted, marginTop: 4, textAlign: 'right' },
  bubbleTimeMe: { color: 'rgba(255,255,255,0.7)' },

  typingRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 4 },
  typingBubble: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  typingDots: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  typingDot: {
    width: 7, height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.textMuted,
  },

  quickRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  quickList: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  quickChip: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryEdge,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 50,
  },
  quickChipText: { fontSize: 12, color: colors.primary, fontWeight: '700' },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 8,
    paddingTop: 10,
    gap: 8,
  },
  attachBtn: {
    width: 38, height: 38,
    alignItems: 'center', justifyContent: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.text,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 38, height: 38,
    borderRadius: 19,
    backgroundColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 1,
  },
  sendBtnActive: { backgroundColor: colors.primary },
});

export default VendorChatScreen;
