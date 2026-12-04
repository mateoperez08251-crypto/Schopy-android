import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Image, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import ConfirmModal from '../components/ConfirmModal';
import * as ImagePicker from 'expo-image-picker';
import { validateMediaAsset } from '../utils/validators';
import { sanitize, logSecurityEvent, SecurityEventType } from '../middleware/security';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';

const ReturnRequestScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  
  const rawOrder = route.params?.order && typeof route.params.order === 'object' ? route.params.order : null;
  const order = rawOrder ? {
    ...rawOrder,
    id: sanitizeRouteId(rawOrder.id) || rawOrder.id,
    title: sanitizeRouteText(rawOrder.title, 120),
  } : null;
  const items = order?.items || [{ id: '1', name: order?.title || 'Producto', qty: order?.qty || 1, image: order?.image }];

  // State to hold reasons and photos for each item
  const [reasons, setReasons] = useState({});
  const [photos, setPhotos] = useState({});
  const [modalConfig, setModalConfig] = useState(null);

  const handlePickImage = async (itemId) => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permissionResult.granted === false) {
        Alert.alert('Permiso denegado', 'Se requiere acceso a la galería para adjuntar fotos.');
        return;
      }
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const check = validateMediaAsset(asset, { allowVideo: false });
        if (!check.ok) {
          logSecurityEvent(SecurityEventType.INVALID_UPLOAD, { screen: 'ReturnRequest', reason: check.error });
          Alert.alert('Archivo no permitido', check.error);
          return;
        }
        setPhotos(prev => ({ ...prev, [itemId]: asset.uri }));
      }
    } catch (e) {
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        console.log('Error picking image', e);
      }
    }
  };

  const handleSubmit = () => {
    // Basic validation + sanitización
    const sanitizedReasons = Object.values(reasons).map((r) => sanitize(r, 500));
    const hasReason = sanitizedReasons.some((r) => r.length > 0);
    if (!hasReason) {
      setModalConfig({
        title: 'Faltan datos',
        message: 'Por favor, proporciona un motivo de devolución para al menos un artículo.',
        options: [{ text: 'Entendido', style: 'primary', onPress: () => setModalConfig(null) }]
      });
      return;
    }

    setModalConfig({
      title: 'Solicitud enviada',
      message: 'Hemos recibido tu solicitud de devolución. Te contactaremos en las próximas 24 horas hábiles.',
      options: [{ text: 'Aceptar', style: 'primary', onPress: () => { setModalConfig(null); navigation.goBack(); } }]
    });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Solicitud de Devolución</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 80 }]}>
        <Text style={styles.instructions}>
          Detalla el motivo por el cual deseas devolver cada artículo. Adjuntar una foto o video agilizará el proceso.
        </Text>

        {items.map(item => (
          <View key={item.id} style={styles.itemCard}>
            <View style={styles.itemHeader}>
              {(item.image || item.imageUrl) ? (
                <Image
                  source={{ uri: item.image || item.imageUrl }}
                  style={styles.itemImage}
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel={item.name || 'Artículo para devolución'}
                  alt={item.name || 'Artículo para devolución'}
                />
              ) : (
                <View style={[styles.itemImage, { backgroundColor: colors.surfaceDim }]} />
              )}
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.itemQty}>Cantidad: {item.qty}</Text>
              </View>
            </View>

            <TextInput
              style={styles.reasonInput}
              placeholder="¿Por qué lo quieres devolver?"
              placeholderTextColor={colors.textMuted}
              multiline
              value={reasons[item.id] || ''}
              onChangeText={(text) => setReasons(prev => ({ ...prev, [item.id]: text }))}
            />

            <TouchableOpacity 
              style={styles.attachBtn} 
              onPress={() => handlePickImage(item.id)}
              activeOpacity={0.7}
            >
              <Ionicons name={photos[item.id] ? "image" : "camera-outline"} size={20} color={photos[item.id] ? colors.primary : colors.textMuted} />
              <Text style={[styles.attachText, photos[item.id] && { color: colors.primary, fontWeight: '600' }]}>
                {photos[item.id] ? 'Foto adjuntada (Toca para cambiar)' : 'Adjuntar foto o video'}
              </Text>
            </TouchableOpacity>
            
            {photos[item.id] && (
              <Image
                source={{ uri: photos[item.id] }}
                style={styles.previewImage}
                accessible={true}
                accessibilityRole="image"
                accessibilityLabel={`Evidencia fotográfica de ${item.name || 'devolución'}`}
                alt={`Evidencia fotográfica de ${item.name || 'devolución'}`}
              />
            )}
          </View>
        ))}

        {/* Policy Banner */}
        <TouchableOpacity 
          style={styles.policyBanner} 
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Policies', { section: 'returns' })}
        >
          <View style={styles.policyIcon}>
            <Ionicons name="document-text-outline" size={24} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.policyTitle}>Políticas de reembolso</Text>
            <Text style={styles.policyDesc}>Conoce los términos y condiciones para aceptar tu devolución.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.85}>
          <Text style={styles.submitBtnText}>Enviar solicitud</Text>
        </TouchableOpacity>
      </View>

      <ConfirmModal
        visible={!!modalConfig}
        title={modalConfig?.title}
        message={modalConfig?.message}
        options={modalConfig?.options || []}
        onClose={() => setModalConfig(null)}
      />
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontWeight: '700', fontSize: 16, color: colors.text },
  content: { padding: 16 },
  instructions: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 20,
    lineHeight: 20,
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  itemQty: {
    fontSize: 13,
    color: colors.textMuted,
  },
  reasonInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    color: colors.text,
    fontSize: 14,
    marginBottom: 12,
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    borderStyle: 'dashed',
    gap: 8,
  },
  attachText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginTop: 12,
  },
  policyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
  },
  policyIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  policyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  policyDesc: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});

export default ReturnRequestScreen;
