import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';
import ProductCard from '../components/ProductCard';
import { validateMediaAsset } from '../utils/validators';
import { logSecurityEvent, SecurityEventType } from '../middleware/security';

const VISUAL_CATEGORIES = ['Todo', 'Moda', 'Electrónica', 'Hogar', 'Belleza', 'Deportes'];

const CameraSearchScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const products = useStore((s) => s.products) || [];
  const [flashOn, setFlashOn] = useState(false);
  const [cameraFacing, setCameraFacing] = useState('back');
  const [capturedUri, setCapturedUri] = useState(null);
  const [visualHint, setVisualHint] = useState('');
  const [activeCat, setActiveCat] = useState('Todo');

  const matches = useMemo(() => {
    const q = visualHint.trim().toLowerCase();
    return products
      .filter((p) => {
        if (
          activeCat !== 'Todo' &&
          p.category &&
          !p.category.toLowerCase().includes(activeCat.toLowerCase())
        ) {
          return false;
        }
        if (q) {
          return (
            String(p.name || '').toLowerCase().includes(q) ||
            String(p.category || '').toLowerCase().includes(q) ||
            String(p.brand || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .slice(0, 6);
  }, [products, activeCat, visualHint]);

  const handleCapture = useCallback(async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permiso requerido',
          'Activa el permiso de cámara para buscar con fotos.'
        );
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.7,
        cameraType:
          cameraFacing === 'front'
            ? ImagePicker.CameraType?.front
            : ImagePicker.CameraType?.back,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        const check = validateMediaAsset(asset, { allowVideo: false });
        if (!check.ok) {
          logSecurityEvent(SecurityEventType.INVALID_UPLOAD, {
            screen: 'CameraSearch',
            reason: check.error,
          });
          Alert.alert('Archivo inválido', check.error);
          return;
        }
        setCapturedUri(asset.uri);
        showToast('Buscando coincidencias en catálogo RD', 'info');
      }
    } catch {
      Alert.alert(
        'Cámara no disponible',
        'Puedes elegir una imagen desde tu galería o filtrar por categoría.'
      );
    }
  }, [cameraFacing, showToast]);

  const handlePickGallery = useCallback(async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permiso requerido',
          'Activa acceso a tu galería para buscar productos.'
        );
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        const check = validateMediaAsset(asset, { allowVideo: false });
        if (!check.ok) {
          logSecurityEvent(SecurityEventType.INVALID_UPLOAD, {
            screen: 'CameraSearch',
            reason: check.error,
          });
          Alert.alert('Archivo inválido', check.error);
          return;
        }
        setCapturedUri(asset.uri);
        showToast('Buscando coincidencias en catálogo RD', 'info');
      }
    } catch {
      Alert.alert('Error', 'No se pudo abrir la galería.');
    }
  }, [showToast]);

  const handleFlipCamera = useCallback(() => {
    const next = cameraFacing === 'back' ? 'front' : 'back';
    setCameraFacing(next);
    showToast(
      next === 'front' ? 'Cámara frontal lista' : 'Cámara trasera lista',
      'info'
    );
  }, [cameraFacing, showToast]);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Modal Header limpio sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Cerrar búsqueda por cámara"
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Buscar por cámara
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              Apunta a un producto o código
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.circleBtn,
            flashOn && {
              borderColor: colors.primary,
              backgroundColor: colors.primarySoft,
            },
          ]}
          onPress={() => setFlashOn((f) => !f)}
          accessibilityRole="button"
          accessibilityLabel="Activar flash"
          activeOpacity={0.8}
        >
          <Ionicons
            name={flashOn ? 'flash' : 'flash-off'}
            size={18}
            color={flashOn ? colors.primary : colors.text}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
      >
        {/* Camera Viewfinder */}
        <View style={styles.viewfinder}>
          {capturedUri ? (
            <Image
              source={{ uri: capturedUri }}
              style={styles.previewImg}
              accessible={true}
              accessibilityRole="image"
              accessibilityLabel="Foto capturada para búsqueda visual"
              alt="Foto capturada para búsqueda visual"
            />
          ) : null}

          <View style={styles.topStatusWrap}>
            <View style={styles.topPill}>
              <View style={styles.liveDot} />
              <Text style={styles.topPillText}>
                {capturedUri ? 'Producto detectado' : 'Listo para escanear'}
              </Text>
            </View>
          </View>

          {/* Center Focus Reticle */}
          <View style={styles.reticleBox} pointerEvents="none">
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
            <View style={styles.centerDot} />
          </View>

          {/* Bottom Capture Controls */}
          <View style={styles.controlsBar}>
            <TouchableOpacity style={styles.sideCtrl} onPress={handlePickGallery}>
              <View style={styles.sideIcon}>
                <Ionicons name="images-outline" size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.sideLabel}>Galería</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shutterBtn}
              onPress={handleCapture}
              accessibilityRole="button"
              accessibilityLabel="Capturar y buscar"
              activeOpacity={0.85}
            >
              <Ionicons name="camera" size={28} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.sideCtrl} onPress={handleFlipCamera}>
              <View style={styles.sideIcon}>
                <Ionicons name="camera-reverse-outline" size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.sideLabel}>Voltear</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Refinar búsqueda visual */}
        <View style={styles.refineSection}>
          <View style={styles.refineRow}>
            <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
            <TextInput
              style={styles.refineInput}
              value={visualHint}
              onChangeText={setVisualHint}
              placeholder="Describe color o tipo (ej. tenis blancos)..."
              placeholderTextColor={colors.textMuted}
            />
            {visualHint.length > 0 && (
              <TouchableOpacity onPress={() => setVisualHint('')}>
                <Ionicons name="close-circle" size={17} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catsRow}
          >
            {VISUAL_CATEGORIES.map((cat) => {
              const active = activeCat === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, active && styles.catChipActive]}
                  onPress={() => setActiveCat(cat)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[styles.catChipText, active && styles.catChipTextActive]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Coincidencias en Schopy (borde a borde, 2 columnas, gap: 0) */}
        <View style={styles.matchesHeader}>
          <Text style={styles.matchesTitle}>Coincidencias en Schopy</Text>
          <Text style={styles.matchesCount}>{`${matches.length} similares`}</Text>
        </View>

        <View style={styles.edgeGrid}>
          {matches.map((item) => (
            <View key={item.id} style={styles.edgeCell}>
              <ProductCard
                product={item}
                edgeToEdge={true}
                onPress={() => navigation.push('Detail', { id: item.id })}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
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
      gap: 12,
    },
    circleBtn: {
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
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },
    headerSub: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 1,
    },
    content: {
      paddingTop: 16,
      gap: 14,
    },

    viewfinder: {
      marginHorizontal: 20,
      aspectRatio: 4 / 5,
      borderRadius: radius.card,
      backgroundColor: '#18181B',
      overflow: 'hidden',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: colors.border,
    },
    previewImg: {
      ...StyleSheet.absoluteFillObject,
      width: '100%',
      height: '100%',
    },
    topStatusWrap: {
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
    },
    topPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(24, 24, 27, 0.82)',
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    liveDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.success,
    },
    topPillText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },

    reticleBox: {
      alignSelf: 'center',
      width: 200,
      height: 200,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    corner: {
      position: 'absolute',
      width: 24,
      height: 24,
      borderColor: '#FFFFFF',
    },
    cornerTL: {
      top: 0,
      left: 0,
      borderTopWidth: 2.5,
      borderLeftWidth: 2.5,
      borderTopLeftRadius: 8,
    },
    cornerTR: {
      top: 0,
      right: 0,
      borderTopWidth: 2.5,
      borderRightWidth: 2.5,
      borderTopRightRadius: 8,
    },
    cornerBL: {
      bottom: 0,
      left: 0,
      borderBottomWidth: 2.5,
      borderLeftWidth: 2.5,
      borderBottomLeftRadius: 8,
    },
    cornerBR: {
      bottom: 0,
      right: 0,
      borderBottomWidth: 2.5,
      borderRightWidth: 2.5,
      borderBottomRightRadius: 8,
    },
    centerDot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: colors.primary,
      borderWidth: 2,
      borderColor: '#FFFFFF',
    },

    controlsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      backgroundColor: 'rgba(18, 18, 18, 0.82)',
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    sideCtrl: {
      alignItems: 'center',
      gap: 4,
    },
    sideIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255, 255, 255, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sideLabel: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '600',
    },
    shutterBtn: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.primary,
      borderWidth: 3.5,
      borderColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },

    refineSection: {
      paddingHorizontal: 20,
      gap: 10,
    },
    refineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      minHeight: 44,
    },
    refineInput: {
      flex: 1,
      fontSize: 13.5,
      color: colors.text,
      paddingVertical: 8,
    },
    catsRow: {
      gap: 8,
    },
    catChip: {
      paddingHorizontal: 14,
      minHeight: 34,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    catChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    catChipText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    catChipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    matchesHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
    },
    matchesTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },
    matchesCount: {
      fontSize: 12.5,
      fontWeight: '700',
      color: colors.primary,
    },
    edgeGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 0,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    edgeCell: {
      width: '50%',
    },
  });

export default CameraSearchScreen;
