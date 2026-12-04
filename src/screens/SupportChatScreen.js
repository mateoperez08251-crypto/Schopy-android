import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Keyboard,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Image,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { askClaude } from '../utils/claudeApi';
import { buildSystemPrompt, MAX_BOT_RESPONSES } from '../config/claudeConfig';
import { QUICK_REPLIES } from '../config/supportKnowledge';
import { ChatRepository } from '../repositories/ChatRepository';
import { validateMediaAsset } from '../utils/validators';
import { logSecurityEvent, SecurityEventType } from '../middleware/security';
import { sanitizeRouteText, sanitizeRouteId } from '../utils/safeLinking';
import AIBadge from '../components/AIBadge';

const SupportChatScreen = ({ navigation, route }) => {
  const rawParams = route.params || {};
  const ticket = rawParams.ticket && typeof rawParams.ticket === 'object'
    ? { ...rawParams.ticket, id: sanitizeRouteId(rawParams.ticket.id) }
    : null;
  const preMessage = sanitizeRouteText(rawParams.preMessage, 300);
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [escalated, setEscalated] = useState(!!ticket);
  const [modalVisible, setModalVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [ratingVisible, setRatingVisible] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [cameraSheetVisible, setCameraSheetVisible] = useState(false);
  const [gallerySheetVisible, setGallerySheetVisible] = useState(false);
  const [showChips, setShowChips] = useState(true);
  const flatListRef = useRef(null);
  const historyRef = useRef([]);
  const botResponseCount = useRef(0);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) =>
      setKeyboardHeight(e.endCoordinates.height)
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardHeight(0)
    );
    return () => { show.remove(); hide.remove(); };
  }, []);

  const orders = useStore((s) => s.orders || []);
  const user = useStore((s) => s.user);

  const validOrders = orders.filter(o => {
    if (!o.createdAt) return false;
    try {
      const orderDate = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
      const diffDays = (new Date() - orderDate) / (1000 * 60 * 60 * 24);
      return diffDays <= 30;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (ticket && ticket.messages) {
      // Load existing ticket messages
      const loadedMessages = ticket.messages.map((m, index) => ({
        id: index.toString(),
        text: m.text,
        isUser: m.role === 'user',
        timestamp: m.timestamp || new Date().toISOString(),
      }));
      setMessages(loadedMessages);
      setLoading(false);
      
      // Load history for Claude if needed
      historyRef.current = ticket.messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));
    } else {
      setTimeout(() => {
        setMessages([{
          id: '1',
          text: `KLK${user?.name ? ` ${user.name.split(' ')[0]}` : ''}! 👋 Soy Schopy, tu asistente. Dimelo, ¿en qué te puedo ayudá hoy?`,
          isUser: false,
          timestamp: new Date().toISOString(),
        }]);
        setLoading(false);
        if (preMessage) {
          // Rellena el borrador sin auto-enviar para prevenir inyeccion de prompts/tickets por URL/deep-link
          setInputText(preMessage);
        }
      }, 400);
    }
  }, []);

  const escalateToHuman = async (currentMessages) => {
    const escalationMsg = {
      id: (Date.now() + 2).toString(),
      text: '🙋 Te estoy conectando con un agente humano. En breve alguien del equipo de Schopy continuará ayudándote.',
      isUser: false,
      isEscalation: true,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, escalationMsg]);
    setEscalated(true);

    // Guardar el ticket en Firestore para que el agente lo vea
    try {
      await ChatRepository.createTicket({
        userId:    user?.uid   || null,
        userEmail: user?.email || null,
        userName:  user?.name  || 'Anónimo',
        messages: currentMessages.map((m) => ({
          role: m.isUser ? 'user' : 'assistant',
          text: m.text,
          timestamp: m.timestamp,
        })),
        status: 'pending_agent',
      });
    } catch (err) {
      console.warn('[SupportChat] Error guardando ticket:', err?.message);
    }
  };

  const requestCameraPermission = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a la cámara.');
      return false;
    }
    return true;
  };

  const requestGalleryPermission = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a la galería.');
      return false;
    }
    return true;
  };

  const launchCameraCapture = async (type) => {
    setCameraSheetVisible(false);
    const ok = await requestCameraPermission();
    if (!ok) return;
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: type === 'video' ? ['videos'] : ['images'],
      quality: 0.7,
      videoMaxDuration: 60,
    });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      const check = validateMediaAsset(asset, { allowVideo: type === 'video' });
      if (!check.ok) {
        logSecurityEvent(SecurityEventType.INVALID_UPLOAD, { screen: 'SupportChat', reason: check.error });
        Alert.alert('Archivo no permitido', check.error);
        return;
      }
      sendMediaMessage(asset.uri, type);
    }
  };

  const launchGalleryPicker = async (type) => {
    setGallerySheetVisible(false);
    const ok = await requestGalleryPermission();
    if (!ok) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: type === 'video' ? ['videos'] : ['images'],
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      const check = validateMediaAsset(asset, { allowVideo: type === 'video' });
      if (!check.ok) {
        logSecurityEvent(SecurityEventType.INVALID_UPLOAD, { screen: 'SupportChat', reason: check.error });
        Alert.alert('Archivo no permitido', check.error);
        return;
      }
      sendMediaMessage(asset.uri, type);
    }
  };

  const sendMediaMessage = (uri, type) => {
    const isVideo = type === 'video';
    const msg = {
      id: Date.now().toString(),
      imageUri: isVideo ? null : uri,
      videoUri: isVideo ? uri : null,
      text: isVideo ? '[Video enviado]' : '[Imagen enviada]',
      isUser: true,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, msg]);
    sendToBot(isVideo ? '[El usuario envió un video]' : '[El usuario envió una imagen]');
  };

  const submitRating = async () => {
    if (selectedRating === 0) return;
    try {
      await ChatRepository.saveRating({
        userId:   user?.uid  || null,
        userName: user?.name || 'Anónimo',
        rating:   selectedRating,
      });
    } catch (err) {
      console.warn('[SupportChat] Error guardando rating:', err?.message);
    }
    setRatingSubmitted(true);
    setRatingVisible(false);
  };

  const sendToBot = async (text) => {
    historyRef.current = [...historyRef.current, { role: 'user', content: text }];
    setSending(true);
    try {
      const systemPrompt = buildSystemPrompt(orders, user);
      const reply = await askClaude(historyRef.current, systemPrompt);
      historyRef.current = [...historyRef.current, { role: 'assistant', content: reply }];
      botResponseCount.current += 1;

      const botMsg = {
        id: (Date.now() + 1).toString(),
        text: reply,
        isUser: false,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => {
        const next = [...prev, botMsg];
        if (botResponseCount.current >= MAX_BOT_RESPONSES) {
          escalateToHuman(next);
        }
        return next;
      });
    } catch (err) {
      console.error('[SupportChat] Error:', err?.message);
      historyRef.current = historyRef.current.slice(0, -1);
      
      if (err?.message?.includes('iniciar sesión')) {
        setMessages((prev) => [...prev, {
          id: (Date.now() + 1).toString(),
          text: err.message,
          isUser: false,
          timestamp: new Date().toISOString(),
        }]);
      } else {
        // En vez de mostrar un error de conexión, escalamos automáticamente a humano
        setMessages((prev) => {
          setTimeout(() => escalateToHuman(prev), 0);
          return prev;
        });
      }
    } finally {
      setSending(false);
    }
  };

  const sendUserMessage = (text) => {
    if (!text?.trim() || sending) return;
    setShowChips(false);
    setMessages((prev) => [...prev, {
      id: Date.now().toString(),
      text: text.trim(),
      isUser: true,
      timestamp: new Date().toISOString(),
    }]);
    sendToBot(text.trim());
  };

  const sendMessage = () => {
    const text = inputText.trim();
    if (!text || sending) return;
    setInputText('');
    sendUserMessage(text);
  };

  const handleSelectOrder = (order) => {
    setModalVisible(false);
    const itemCount = Array.isArray(order.items) ? order.items.length : (order.qty || '?');
    const text = `Quiero ayuda con el pedido #${order.id.slice(-6)} (${itemCount} artículos - $${order.total?.toFixed(2) ?? '0.00'}).`;
    setMessages((prev) => [...prev, {
      id: Date.now().toString(),
      text,
      isUser: true,
      timestamp: new Date().toISOString(),
    }]);
    sendToBot(text);
  };

  const renderMessage = ({ item }) => {
    const isUser = item.isUser;
    if (item.isEscalation) {
      return (
        <View style={styles.escalationRow}>
          <View style={styles.escalationBubble}>
            <Ionicons name="people" size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.escalationText}>{item.text}</Text>
          </View>
        </View>
      );
    }
    return (
      <View style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowAdmin]}>
        {!isUser && (
          <View style={styles.avatar}>
            <Ionicons name="headset" size={16} color="#fff" />
          </View>
        )}
        {item.videoUri ? (
          <View style={[styles.imageBubble, styles.videoBubble]}>
            <Ionicons name="play-circle" size={48} color="#fff" />
            <Text style={styles.videoLabel}>Video enviado</Text>
          </View>
        ) : item.imageUri ? (
          <Image
            source={{ uri: item.imageUri }}
            style={styles.imageBubble}
            resizeMode="cover"
            accessible={true}
            accessibilityRole="image"
            accessibilityLabel="Imagen adjunta en chat de soporte"
            alt="Imagen adjunta en chat de soporte"
          />
        ) : (
          <View style={[styles.messageBubble, isUser ? styles.messageBubbleUser : styles.messageBubbleAdmin]}>
            {!isUser && !item.isEscalation && (
              <AIBadge label="Asistente IA" style={{ marginBottom: 6 }} />
            )}
            <Text style={[styles.messageText, isUser ? styles.messageTextUser : styles.messageTextAdmin]}>
              {item.text}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Soporte en línea</Text>
          <Text style={styles.headerSubtitle}>Típicamente responde en minutos</Text>
        </View>
        <TouchableOpacity
          style={styles.ratingBtn}
          onPress={() => setRatingVisible(true)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={ratingSubmitted ? 'star' : 'star-outline'}
            size={24}
            color={ratingSubmitted ? '#F59E0B' : colors.textMuted}
          />
        </TouchableOpacity>
      </View>

      <View style={[styles.container, { paddingBottom: keyboardHeight }]}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            style={{ flex: 1 }}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.chatList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          />
        )}

        {/* Quick reply chips — más pequeños y estéticos */}
        {showChips && messages.length === 1 && !escalated && (
          <View style={{ maxHeight: 48, marginBottom: 8 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
              keyboardShouldPersistTaps="handled"
            >
              {QUICK_REPLIES.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  style={styles.chip}
                  onPress={() => sendUserMessage(r.label)}
                  activeOpacity={0.7}
                >
                  <Ionicons name={r.icon} size={14} color={colors.primary} />
                  <Text style={styles.chipText}>{r.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Input Area */}
        {escalated && (
          <View style={styles.escalatedBar}>
            <Ionicons name="checkmark-circle" size={18} color="#10B981" />
            <Text style={styles.escalatedText}>Agente humano asignado — revisa tu chat pronto</Text>
          </View>
        )}
        <View style={[styles.inputContainer, { paddingBottom: insets.bottom || spacing.sm }]}>
          <View style={styles.attachGroup}>
            <TouchableOpacity
              style={styles.attachBtn}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.6}
            >
              <Ionicons name="cube-outline" size={20} color={colors.text} />
            </TouchableOpacity>
            <View style={styles.attachDivider} />
            <TouchableOpacity
              style={styles.attachBtn}
              onPress={() => setCameraSheetVisible(true)}
              activeOpacity={0.6}
            >
              <Ionicons name="camera-outline" size={20} color={colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.attachBtn}
              onPress={() => setGallerySheetVisible(true)}
              activeOpacity={0.6}
            >
              <Ionicons name="image-outline" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="Escribe un mensaje..."
            placeholderTextColor={colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!inputText.trim() || sending) && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!inputText.trim() || sending}
          >
            {sending
              ? <ActivityIndicator size="small" color="#fff" />
              : <Ionicons name="send" size={20} color="#fff" />
            }
          </TouchableOpacity>
        </View>
      </View>

      {/* Camera Sheet */}
      <Modal visible={cameraSheetVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cámara</Text>
              <TouchableOpacity onPress={() => setCameraSheetVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.mediaOption} onPress={() => launchCameraCapture('photo')} activeOpacity={0.7}>
              <View style={styles.mediaOptionIcon}>
                <Ionicons name="camera" size={26} color={colors.primary} />
              </View>
              <Text style={styles.mediaOptionText}>Tomar foto</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaOption} onPress={() => launchCameraCapture('video')} activeOpacity={0.7}>
              <View style={styles.mediaOptionIcon}>
                <Ionicons name="videocam" size={26} color={colors.primary} />
              </View>
              <Text style={styles.mediaOptionText}>Tomar video</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Gallery Sheet */}
      <Modal visible={gallerySheetVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Galería</Text>
              <TouchableOpacity onPress={() => setGallerySheetVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.mediaOption} onPress={() => launchGalleryPicker('photo')} activeOpacity={0.7}>
              <View style={styles.mediaOptionIcon}>
                <Ionicons name="images" size={26} color={colors.primary} />
              </View>
              <Text style={styles.mediaOptionText}>Seleccionar foto</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaOption} onPress={() => launchGalleryPicker('video')} activeOpacity={0.7}>
              <View style={styles.mediaOptionIcon}>
                <Ionicons name="film" size={26} color={colors.primary} />
              </View>
              <Text style={styles.mediaOptionText}>Seleccionar video</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Rating Modal */}
      <Modal visible={ratingVisible} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Calificar soporte</Text>
              <TouchableOpacity onPress={() => setRatingVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>¿Cómo fue tu experiencia con Schopy hoy?</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setSelectedRating(star)} activeOpacity={0.7}>
                  <Ionicons
                    name={star <= selectedRating ? 'star' : 'star-outline'}
                    size={40}
                    color="#F59E0B"
                    style={{ marginHorizontal: 6 }}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.submitRatingBtn, selectedRating === 0 && styles.sendBtnDisabled]}
              onPress={submitRating}
              disabled={selectedRating === 0}
            >
              <Text style={styles.submitRatingText}>Enviar calificación</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Orders Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar Pedido</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>Solo se muestran pedidos de los últimos 30 días elegibles para reclamación.</Text>
            
            {validOrders.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="bag-remove-outline" size={48} color={colors.border} />
                <Text style={styles.emptyText}>No tienes pedidos recientes elegibles.</Text>
              </View>
            ) : (
              <FlatList
                data={validOrders}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ gap: 12, paddingVertical: 12 }}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.orderCard} onPress={() => handleSelectOrder(item)}>
                    {item.imageUrl || item.image ? (
                      <Image
                        source={{ uri: item.imageUrl || item.image }}
                        style={styles.orderImage}
                        accessible={true}
                        accessibilityRole="image"
                        accessibilityLabel={`Producto del pedido ${item.id}`}
                        alt={`Producto del pedido ${item.id}`}
                      />
                    ) : (
                      <View style={[styles.orderImage, { backgroundColor: colors.border }]} />
                    )}
                    <View style={styles.orderInfo}>
                      <Text style={styles.orderIdText}>Pedido #{item.id.slice(-6)}</Text>
                      <Text style={styles.orderDateText}>{item.date}</Text>
                      <Text style={styles.orderTotalText}>Total: ${item.total?.toFixed(2)}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const getStyles = (colors) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#10B981', // green indicating online/fast response
    fontWeight: '500',
    marginTop: 2,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatList: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    alignItems: 'flex-end',
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowAdmin: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  messageBubbleUser: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  messageBubbleAdmin: {
    backgroundColor: colors.surfaceDim,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  messageTextUser: {
    color: '#fff',
  },
  messageTextAdmin: {
    color: colors.text,
  },
  inputContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 20,
    minHeight: 40,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 14,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 4,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
    marginBottom: 4,
  },
  sendBtnDisabled: {
    backgroundColor: colors.border,
  },
  attachGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  attachBtn: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachDivider: {
    width: 1,
    height: 16,
    backgroundColor: colors.border,
    marginHorizontal: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.md,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  modalSub: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    color: colors.textMuted,
    fontSize: 14,
  },
  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  orderImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  escalationRow: {
    alignItems: 'center',
    marginBottom: spacing.md,
    marginHorizontal: spacing.sm,
  },
  escalationBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: '90%',
  },
  escalationText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    flexWrap: 'wrap',
  },
  escalatedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  escalatedText: {
    fontSize: 13,
    color: '#10B981',
    fontWeight: '500',
    flex: 1,
  },
  chipsScroll: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.primary + '12',
    borderWidth: 0,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  orderInfo: {
    flex: 1,
  },
  orderIdText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  orderDateText: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  orderTotalText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  ratingBtn: {
    padding: 8,
    marginRight: -4,
  },
  imageBubble: {
    width: 200,
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
  },
  videoBubble: {
    backgroundColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  videoLabel: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },
  mediaOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  mediaOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mediaOptionText: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 20,
  },
  submitRatingBtn: {
    backgroundColor: colors.primary,
    borderRadius: 50,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitRatingText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
});

export default SupportChatScreen;
