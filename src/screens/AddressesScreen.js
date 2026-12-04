import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Polyline, Rect, Line, Circle } from 'react-native-svg';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';
import { MAX_TEXT_FIELD } from '../utils/validators';
import { PROVINCIAS, detectarProvincia, provinciaNombre } from '../constants/provincias';
import { captureLocation } from '../utils/geo';
import NeoButton from '../components/NeoButton';
import AuroraDeleteModal from '../components/AuroraDeleteModal';

const emptyForm = {
  id: null,
  label: '',
  city: '',
  sector: '',
  line: '',
  reference: '',
  provinciaId: null,
  lat: null,
  lng: null,
};

const AddressesScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const addresses = useStore((s) => s.addresses);
  const defaultAddress = useStore((s) => s.address);
  const setAddress = useStore((s) => s.setAddress);
  const addAddress = useStore((s) => s.addAddress);
  const updateAddressItem = useStore((s) => s.updateAddressItem);
  const removeAddress = useStore((s) => s.removeAddress);
  const subscribeAddresses = useStore((s) => s.subscribeAddresses);
  const unsubscribeAddresses = useStore((s) => s.unsubscribeAddresses);

  useEffect(() => {
    subscribeAddresses();
    return () => unsubscribeAddresses();
  }, []);

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [showProvList, setShowProvList] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Map selector states
  const [showMapModal, setShowMapModal] = useState(false);
  const mapCoordsRef = useRef({ latitude: 19.4588, longitude: -70.6626 });
  const [initialMapCoords, setInitialMapCoords] = useState({ latitude: 19.4588, longitude: -70.6626 });
  const mapWebViewRef = useRef(null);

  const openNew = () => {
    setEditing('new');
    setForm(emptyForm);
    setError('');
  };

  const openEdit = (addr) => {
    setEditing('edit');
    setForm({
      id: addr.id,
      label: addr.label,
      city: addr.city,
      sector: addr.sector || '',
      line: addr.line,
      reference: addr.reference || '',
      provinciaId: addr.provinciaId || detectarProvincia(addr.city),
      lat: addr.lat || null,
      lng: addr.lng || null,
    });
    setError('');
  };

  const handleOpenMap = async () => {
    setGpsLoading(true);
    setError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Permiso de ubicación denegado.');
        setGpsLoading(false);
        return;
      }

      // Force precise current location instead of relying on stale cache
      const location = await Location.getCurrentPositionAsync({ 
        accuracy: Location.Accuracy.Highest 
      });

      if (location) {
        const coords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude
        };
        mapCoordsRef.current = coords;
        setInitialMapCoords(coords);
        setShowMapModal(true);
      } else {
        const coords = { latitude: 19.4588, longitude: -70.6626 };
        mapCoordsRef.current = coords;
        setInitialMapCoords(coords);
        setShowMapModal(true);
      }
    } catch (e) {
      console.warn(e);
      const coords = { latitude: 19.4588, longitude: -70.6626 };
      mapCoordsRef.current = coords;
      setInitialMapCoords(coords);
      setShowMapModal(true);
    } finally {
      setGpsLoading(false);
    }
  };

  const handleMapMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'location_changed') {
        const lat = Number(data.lat);
        const lng = Number(data.lng);
        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat >= -90 &&
          lat <= 90 &&
          lng >= -180 &&
          lng <= 180
        ) {
          // Update ref WITHOUT triggering a re-render of the WebView!
          mapCoordsRef.current = {
            latitude: lat,
            longitude: lng,
          };
        }
      } else if (data.type === 'error') {
        if (typeof __DEV__ !== 'undefined' && __DEV__) {
          console.warn('WebView Internal Error:', data.message, 'on line:', data.line);
        }
      }
    } catch (e) {
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        console.error('Error parsing map message:', e);
      }
    }
  };

  const handleConfirmMapLocation = async () => {
    setShowMapModal(false);
    setGpsLoading(true);
    try {
      const currentCoords = mapCoordsRef.current;
      
      // Use native OS reverse geocoding (Google Play Services on Android, Apple Maps on iOS)
      const geocoded = await Location.reverseGeocodeAsync({
        latitude: currentCoords.latitude,
        longitude: currentCoords.longitude
      });

      let street = '';
      let sector = '';
      let city = '';

      if (geocoded && geocoded.length > 0) {
        const addr = geocoded[0];
        
        // Assemble street name and number
        if (addr.street) street = addr.street;
        if (addr.streetNumber) street = street ? `${street} #${addr.streetNumber}` : `#${addr.streetNumber}`;
        if (!street && addr.name) street = addr.name; // fallback to POI name
        
        sector = addr.district || addr.subregion || '';
        city = addr.city || addr.region || '';
      }

      setForm((f) => ({
        ...f,
        city: city || f.city,
        sector: sector || f.sector || '',
        line: street || f.line || '',
        provinciaId: detectarProvincia(city) || f.provinciaId,
        lat: currentCoords.latitude,
        lng: currentCoords.longitude,
      }));
    } catch (err) {
      console.warn("Geocoding failed:", err);
      setForm((f) => ({ ...f, lat: mapCoordsRef.current.latitude, lng: mapCoordsRef.current.longitude }));
    } finally {
      setGpsLoading(false);
    }
  };

  const handleRecenterMap = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({ 
        accuracy: Location.Accuracy.Highest 
      });
      if (location && mapWebViewRef.current) {
        const safeLat = Number.isFinite(location.coords.latitude)
          ? Math.max(-90, Math.min(90, location.coords.latitude))
          : 19.4588;
        const safeLng = Number.isFinite(location.coords.longitude)
          ? Math.max(-180, Math.min(180, location.coords.longitude))
          : -70.6626;
        // Use injectJavaScript to reliably communicate with Leaflet on Android WebViews
        mapWebViewRef.current.injectJavaScript(`
          if (typeof map !== 'undefined') {
            map.setView([${safeLat}, ${safeLng}], 17);
          }
          true;
        `);
        mapCoordsRef.current = { latitude: safeLat, longitude: safeLng };
      }
    } catch (e) {
      console.warn('Recenter map failed:', e);
    }
  };

  const handleSelectProvincia = (prov) => {
    setForm((f) => ({ ...f, city: prov.nombre, provinciaId: prov.id }));
    setShowProvList(false);
  };

  const handleSave = async () => {
    const label = form.label.trim();
    const city = form.city.trim();
    const line = form.line.trim();
    if (!label || !city || !line) {
      setError('Completa los campos obligatorios.');
      return;
    }

    const provinciaId = form.provinciaId || detectarProvincia(city);
    const payload = {
      label,
      city,
      sector: form.sector.trim(),
      line,
      reference: form.reference.trim(),
      provinciaId,
      lat: form.lat || null,
      lng: form.lng || null,
    };

    try {
      if (editing === 'new') {
        await addAddress(payload);
      } else {
        await updateAddressItem(form.id, payload);
      }
      setEditing(null);
    } catch (e) {
      setError('Error al guardar la dirección.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await removeAddress(id);
    } catch (e) {
      setError('Error al eliminar la dirección.');
    }
  };

  const alertDelete = (item) => {
    setItemToDelete(item);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      await handleDelete(itemToDelete.id);
    }
    setDeleteModalVisible(false);
    setItemToDelete(null);
  };

  const cancelDelete = () => {
    setDeleteModalVisible(false);
    setItemToDelete(null);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Mis Direcciones</Text>
        <View style={{ width: 44 }} />
      </View>

      <FlatList
        data={addresses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: 100 }]}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.labelBadge}>
                <Ionicons name="location-outline" size={14} color={colors.primary} />
                <Text style={styles.labelText}>{item.label}</Text>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M12 20h9" />
                    <Path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </Svg>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => alertDelete(item)} style={styles.actionBtnTrash}>
                  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="3 6 5 6 21 6" />
                    <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <Line x1="10" y1="11" x2="10" y2="17" />
                    <Line x1="14" y1="11" x2="14" y2="17" />
                  </Svg>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.addressLine}>{item.line}</Text>
            {item.sector ? <Text style={styles.addressSubText}>Sector: {item.sector}</Text> : null}
            <Text style={styles.addressSubText}>{item.city}</Text>
            {item.reference ? (
              <Text style={[styles.addressSubText, { fontStyle: 'italic', marginTop: 4 }]}>
                Ref: {item.reference}
              </Text>
            ) : null}
          </View>
        )}
      />

      <View style={styles.fabContainer}>
        <NeoButton title="Agregar Dirección" onPress={openNew} />
      </View>

      <Modal
        visible={editing !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditing(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setEditing(null)}
          />
          <View style={styles.shippingContainer}>
            <Text style={styles.shippingTitle}>
              {editing === 'new' ? 'Nueva Dirección de Envío' : 'Editar Dirección'}
            </Text>

            <ScrollView 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: spacing.md }}
              keyboardShouldPersistTaps="handled"
            >
              <TouchableOpacity
                style={styles.gpsBtn}
                activeOpacity={0.8}
                onPress={handleOpenMap}
                disabled={gpsLoading}
              >
                <Ionicons
                  name={gpsLoading ? 'hourglass-outline' : 'map-outline'}
                  size={18}
                  color={colors.primary}
                />
                <Text style={styles.gpsBtnLabel}>
                  {gpsLoading ? 'Cargando mapa…' : 'Seleccionar ubicación en mapa'}
                </Text>
                {form.lat ? (
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                ) : null}
              </TouchableOpacity>

              <View style={styles.shippingInputGroup}>
                <Text style={styles.shippingLabel}>Nombre completo / Etiqueta</Text>
                <TextInput
                  value={form.label}
                  onChangeText={(v) => { setForm((f) => ({ ...f, label: v })); if (error) setError(''); }}
                  placeholder="Ej. Casa de Juan"
                  placeholderTextColor="#9ca3af"
                  style={styles.shippingInput}
                  maxLength={40}
                />
              </View>

              <View style={styles.shippingInputGroup}>
                <Text style={styles.shippingLabel}>Dirección exacta</Text>
                <TextInput
                  value={form.line}
                  onChangeText={(v) => { setForm((f) => ({ ...f, line: v })); if (error) setError(''); }}
                  placeholder="Calle 27 #45"
                  placeholderTextColor="#9ca3af"
                  style={[styles.shippingInput, styles.shippingTextArea]}
                  multiline
                  maxLength={MAX_TEXT_FIELD}
                />
              </View>

              <View style={styles.shippingRow}>
                <View style={styles.shippingFlex1}>
                  <Text style={styles.shippingLabel}>Ciudad / Provincia</Text>
                  <TouchableOpacity
                    style={styles.shippingSelectContainer}
                    activeOpacity={0.7}
                    onPress={() => setShowProvList((s) => !s)}
                  >
                    <Text style={[styles.shippingSelectInput, { color: form.city ? '#000' : '#9ca3af' }]}>
                      {form.city || 'Selecciona'}
                    </Text>
                    <Text style={styles.shippingSelectArrow}>{showProvList ? '▲' : '▼'}</Text>
                  </TouchableOpacity>
                  {showProvList ? (
                    <View style={styles.provList}>
                      <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                        {PROVINCIAS.map((p) => (
                          <TouchableOpacity
                            key={p.id}
                            style={styles.provItem}
                            activeOpacity={0.7}
                            onPress={() => handleSelectProvincia(p)}
                          >
                            <Text style={styles.provItemText}>{p.nombre}</Text>
                            {form.provinciaId === p.id ? <Ionicons name="checkmark" size={16} color={colors.primary} /> : null}
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}
                </View>

                <View style={styles.shippingFlex1}>
                  <Text style={styles.shippingLabel}>Sector / Barrio</Text>
                  <TextInput
                    value={form.sector}
                    onChangeText={(v) => { setForm((f) => ({ ...f, sector: v })); if (error) setError(''); }}
                    placeholder="Ej. Piantini"
                    placeholderTextColor="#9ca3af"
                    style={styles.shippingInput}
                    maxLength={MAX_TEXT_FIELD}
                  />
                </View>
              </View>

              <View style={styles.shippingRow}>
                <View style={styles.shippingFlex1}>
                  <Text style={styles.shippingLabel}>Referencia / Apto</Text>
                  <TextInput
                    value={form.reference}
                    onChangeText={(v) => { setForm((f) => ({ ...f, reference: v })); if (error) setError(''); }}
                    placeholder="Frente al parque"
                    placeholderTextColor="#9ca3af"
                    style={styles.shippingInput}
                    maxLength={MAX_TEXT_FIELD}
                  />
                </View>
                <View style={styles.shippingFlex1}>
                  <Text style={styles.shippingLabel}>País</Text>
                  <View style={styles.shippingSelectContainer}>
                    <TextInput value="Rep. Dominicana" editable={false} style={[styles.shippingSelectInput, { color: '#000' }]} />
                  </View>
                </View>
              </View>

              {error ? <Text style={styles.modalError}>{error}</Text> : null}

              <View style={styles.shippingSubmitContainer}>
                <TouchableOpacity
                  style={[styles.shippingSubmitBtn, { borderColor: '#d1d5db' }]}
                  activeOpacity={0.85}
                  onPress={() => setEditing(null)}
                >
                  <Text style={styles.shippingSubmitText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.shippingSubmitBtn, { backgroundColor: '#111827', borderColor: '#111827' }]}
                  activeOpacity={0.85}
                  onPress={handleSave}
                >
                  <Text style={[styles.shippingSubmitText, { color: '#fff' }]}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={showMapModal} animationType="slide" onRequestClose={() => setShowMapModal(false)}>
        <SafeAreaView style={{ flex: 1 }}>
          <WebView
            ref={mapWebViewRef}
            style={{ flex: 1 }}
            originWhitelist={['https://*', 'about:blank']}
            allowFileAccess={false}
            allowUniversalAccessFromFileURLs={false}
            allowFileAccessFromFileURLs={false}
            mixedContentMode="never"
            javaScriptCanOpenWindowsAutomatically={false}
            onShouldStartLoadWithRequest={(req) =>
              req.url === 'about:blank' ||
              req.url.startsWith('https://unpkg.com/') ||
              req.url.startsWith('https://mt1.google.com/') ||
              req.url.startsWith('https://raw.githubusercontent.com/')
            }
            onMessage={handleMapMessage}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            source={{ html: `
<!DOCTYPE html>
<html>
<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://unpkg.com; style-src 'unsafe-inline' https://unpkg.com; img-src https://mt1.google.com https://raw.githubusercontent.com data:;">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="anonymous" />
  <style>
    * { margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; background: #f8fafc; }
    .pin-container {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -100%);
      z-index: 1000;
      pointer-events: none;
    }
    .pin {
      width: 32px;
      height: 32px;
      background: url('https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png') no-repeat center;
      background-size: contain;
    }
  </style>
  <script>
    window.onerror = function(message, source, lineno, colno, error) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: message, line: lineno }));
      }
      return true;
    };
  </script>
</head>
<body>
  <div id="map"></div>
  <div class="pin-container">
    <div class="pin"></div>
  </div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin="anonymous"></script>
  <script>
    const initLat = ${Number.isFinite(Number(initialMapCoords.latitude)) ? Math.max(-90, Math.min(90, Number(initialMapCoords.latitude))) : 19.4588};
    const initLng = ${Number.isFinite(Number(initialMapCoords.longitude)) ? Math.max(-180, Math.min(180, Number(initialMapCoords.longitude))) : -70.6626};
    const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([initLat, initLng], 17);
    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', { maxZoom: 20 }).addTo(map);
    
    setTimeout(function() {
      map.invalidateSize();
    }, 250);

    map.on('moveend', () => {
      const center = map.getCenter();
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'location_changed', lat: center.lat, lng: center.lng }));
      }
    });

    // Add listener for recenter event from React Native
    window.addEventListener("message", function(event) {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'set_center' && data.lat && data.lng) {
          map.setView([data.lat, data.lng], 17);
        }
      } catch (e) {}
    });
  </script>
</body>
</html>
            ` }}
          />

          {/* Recenter Button over the Map */}
          <TouchableOpacity 
            style={[styles.recenterBtn, { bottom: 100 }]} // Adjust bottom to be above the footer
            onPress={handleRecenterMap}
          >
            <Ionicons name="locate" size={24} color={colors.primary} />
          </TouchableOpacity>
          
          <View style={styles.mapFooter}>
            <Text style={styles.mapFooterHint}>Mueve el mapa para centrar el pin en tu casa o negocio</Text>
            <TouchableOpacity style={styles.confirmMapBtn} onPress={handleConfirmMapLocation}>
              <Text style={styles.confirmMapBtnLabel}>Confirmar Ubicación</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      <AuroraDeleteModal 
        visible={deleteModalVisible}
        itemName={itemToDelete?.label || 'esta dirección'}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBtnPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 18 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  empty: { alignItems: 'center', paddingTop: spacing.xxl, gap: spacing.sm },
  emptyLabel: { color: colors.textMuted, fontSize: 14 },
  emptyBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  emptyBtnLabel: { color: '#fff', fontWeight: '700' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.sm,
    marginBottom: spacing.xs || 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  labelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  labelText: { color: colors.primary, fontWeight: '800', fontSize: 11, letterSpacing: 0.3 },
  addressLine: { color: '#1f2937', fontSize: 14, fontWeight: '700', marginTop: 4, lineHeight: 20 },
  addressSubText: { color: '#6b7280', fontSize: 13, marginTop: 2, fontWeight: '500' },
  defaultBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  defaultBadgeText: { color: '#fff', fontWeight: '700', fontSize: 11 },
  line: { color: colors.text, fontSize: 14, fontWeight: '600' },
  city: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  actionGhost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  actionGhostLabel: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    padding: spacing.sm,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    marginLeft: spacing.xs,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  actionBtnTrash: {
    padding: spacing.sm,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    marginLeft: spacing.sm,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  fabContainer: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xxl + 20,
    zIndex: 10,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xxl + 20, // ensure it floats above bottom tabs
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay || 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    maxHeight: '90%',
    shadowColor: colors.shadow || '#000',
    shadowOpacity: 0.15,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  },
  modalTitle: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 18,
    marginBottom: spacing.sm,
    letterSpacing: -0.2,
  },
  fieldLabel: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    letterSpacing: -0.1,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceDim || '#FAFAFA',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border || '#EFEFEF',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 12,
  },
  modalError: {
    color: colors.danger || colors.dangerStrong || '#ef4444',
    fontSize: 12,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnGhost: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalBtnGhostLabel: { color: colors.text, fontWeight: '600', fontSize: 14 },
  modalBtnPrimary: { 
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  modalBtnPrimaryLabel: { color: '#fff', fontWeight: '700', fontSize: 14 },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    marginBottom: spacing.sm,
  },
  gpsBtnLabel: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
    flex: 1,
  },
  provList: {
    marginTop: spacing.xs,
    backgroundColor: '#FAFAFA',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#EFEFEF',
    overflow: 'hidden',
  },
  provItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFEFEF',
  },
  provItemText: { fontSize: 14, color: colors.text, flex: 1 },
  shippingContainer: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 16,
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    width: '100%',
  },
  shippingTitle: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 18,
    marginBottom: 16,
  },
  shippingInputGroup: {
    marginTop: 16,
  },
  shippingLabel: {
    color: '#000',
    marginBottom: 4,
    fontSize: 14,
  },
  shippingInput: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 6,
    borderColor: '#d1d5db',
    borderWidth: 1,
    color: '#000',
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  shippingTextArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  shippingRow: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 8,
  },
  shippingFlex1: {
    flex: 1,
  },
  shippingSelectContainer: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 6,
    borderColor: '#d1d5db',
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  shippingSelectInput: {
    flex: 1,
    color: '#000',
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  shippingSelectArrow: {
    color: '#9ca3af',
    fontSize: 12,
  },
  shippingSubmitContainer: {
    marginTop: 24,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  shippingSubmitBtn: {
    backgroundColor: '#fff',
    borderRadius: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: 1,
  },
  shippingSubmitText: {
    color: '#000',
    fontWeight: '600',
    fontSize: 15,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  mapHeaderBack: {
    padding: 4,
  },
  mapHeaderTitle: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 16,
  },
  recenterBtn: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#fff',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  mapFooter: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: '#fff',
  },
  mapFooterHint: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  confirmMapBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmMapBtnLabel: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
});

export default AddressesScreen;
