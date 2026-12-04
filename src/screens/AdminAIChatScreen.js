import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../config/firebaseConfig';
import { withAdminGuard } from '../middleware/authGuard';
import { publishAdminBannerApi } from '../middleware/apiMiddleware';
import { sanitize } from '../middleware/security';
import { sanitizeUrl } from '../utils/validators';
import AIBadge from '../components/AIBadge';

const AdminAIChatScreen = ({ navigation }) => {
  const [messages, setMessages] = useState([
    { id: 1, role: 'ai', text: 'Hola, soy el asistente de Schopy. ¿Qué banner te gustaría crear hoy?' }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef();

  const addMessage = (role, text, image = null) => {
    setMessages(prev => [...prev, { id: Date.now(), role, text, image }]);
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;
    
    const userMsg = inputText;
    setInputText('');
    addMessage('user', userMsg);
    setLoading(true);

    // --- SIMULACIÓN DE IA ---
    // En producción aquí llamarías a tu API (OpenAI o Fal.ai)
    setTimeout(async () => {
      if (userMsg.toLowerCase().includes('banner') || userMsg.toLowerCase().includes('imagen')) {
        const mockGeneratedUrl = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=800'; // Mock
        
        addMessage('ai', 'He diseñado este banner basado en tu petición. ¿Quieres que lo publique ahora en la App de Schopy?', mockGeneratedUrl);
      } else {
        addMessage('ai', 'Entendido. Si quieres crear un nuevo banner visual para la tienda, solo pídeme qué tipo de productos quieres resaltar.');
      }
      setLoading(false);
    }, 1500);
  };

  const publishToApp = async (imageUrl, title) => {
    const safeUrl = sanitizeUrl(imageUrl);
    const safeTitle = sanitize(title || 'Nueva Colección', 120);
    if (!safeUrl) {
      addMessage('ai', '❌ URL de imagen inválida (solo HTTPS permitido).');
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      addMessage('ai', '❌ Sesión de administrador no válida.');
      return;
    }

    setLoading(true);
    try {
      const idToken = await user.getIdToken(true);
      const res = await publishAdminBannerApi(idToken, {
        imageUrl: safeUrl,
        title: safeTitle,
        subtitle: 'Generado por IA',
      });

      if (res.ok) {
        addMessage('ai', '✅ ¡Listo! El banner ya está en vivo en la pantalla de inicio de todos los usuarios de Schopy.');
      } else {
        addMessage('ai', `❌ ${res.error || 'Acceso denegado.'}`);
      }
    } catch {
      addMessage('ai', '❌ Error al publicar en el servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={24} color="#111" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>SchopyAdmin AI</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView 
        ref={scrollRef}
        style={styles.chatArea}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map(m => (
          <View key={m.id} style={[styles.msgWrapper, m.role === 'user' ? styles.msgUser : styles.msgAi]}>
            <View style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleAi]}>
              {m.role === 'ai' && <AIBadge label="Generado con IA" style={{ marginBottom: 6 }} />}
              <Text style={[styles.msgText, m.role === 'user' ? styles.textUser : styles.textAi]}>{m.text}</Text>
              
              {m.image && (
                <View style={styles.imageContainer}>
                  <Image
                    source={{ uri: m.image }}
                    style={styles.previewImg}
                    accessible={true}
                    accessibilityRole="image"
                    accessibilityLabel="Vista previa de banner generado con IA"
                    alt="Vista previa de banner generado con IA"
                  />
                  <TouchableOpacity 
                    style={styles.publishBtn}
                    onPress={() => publishToApp(m.image, 'Oferta Especial')}
                  >
                    <Ionicons name="rocket" size={16} color="#fff" />
                    <Text style={styles.publishBtnText}>PUBLICAR EN LA APP</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        ))}
        {loading && <ActivityIndicator style={{ marginVertical: 10 }} color="#FF6B00" />}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.inputArea}>
          <TextInput 
            style={styles.input}
            placeholder="Habla con la IA de Schopy..."
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <TouchableOpacity style={styles.sendBtn} onPress={handleSend}>
            <Ionicons name="send" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#EEE' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#111' },
  chatArea: { flex: 1, padding: 16 },
  msgWrapper: { marginBottom: 16, flexDirection: 'row' },
  msgUser: { justifyContent: 'flex-end' },
  msgAi: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '85%', padding: 14, borderRadius: 20 },
  bubbleUser: { backgroundColor: '#FF6B00', borderBottomRightRadius: 4 },
  bubbleAi: { backgroundColor: '#fff', borderBottomLeftRadius: 4, elevation: 1 },
  msgText: { fontSize: 14, lineHeight: 20 },
  textUser: { color: '#fff' },
  textAi: { color: '#111' },
  imageContainer: { marginTop: 12, borderRadius: 10, overflow: 'hidden' },
  previewImg: { width: 240, height: 160, backgroundColor: '#EEE' },
  publishBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#1E8F24', padding: 12 },
  publishBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  inputArea: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#EEE', gap: 10 },
  input: { flex: 1, backgroundColor: '#F0F2F5', borderRadius: 25, paddingHorizontal: 20, paddingVertical: 10, maxHeight: 100, fontSize: 14 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
});

export default withAdminGuard(AdminAIChatScreen);
