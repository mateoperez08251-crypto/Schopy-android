import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';
import { MAX_TEXT_FIELD } from '../utils/validators';
import { PROVINCIAS, detectarProvincia } from '../constants/provincias';
import AuroraDeleteModal from '../components/AuroraDeleteModal';

const emptyForm = {
  id: null,
  label: '',
  city: '',
  sector: '',
  line: '',
  reference: '',
  phone: '',
  provinciaId: null,
  lat: null,
  lng: null,
};

const AddressesScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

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
  }, [subscribeAddresses, unsubscribeAddresses]);

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [showProvList, setShowProvList] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  const [showMapModal, setShowMapModal] = useState(false);
  const mapCoordsRef = useRef({ latitude: 19.4588, longitude: -70.6626 });
  const [initialMapCoords, setInitialMapCoords] = useState({
    latitude: 19.4588,
    longitude: -70.6626,
  });
  const mapWebViewRef = useRef(null);

  const openNew = useCallback(() => {
    setEditing((prev) => (prev === 'new' ? null : 'new'));
    setForm(emptyForm);
    setError('');
    setShowProvList(false);
  }, []);

  const openEdit = useCallback((addr) => {
    setEditing('edit');
    setForm({
      id: addr.id,
      label: addr.label || '',
      city: addr.city || '',
      sector: addr.sector || '',
      line: addr.line || '',
      reference: addr.reference || '',
      phone: addr.phone || '',
      provinciaId: addr.provinciaId || detectarProvincia(addr.city),
      lat: addr.lat || null,
      lng: addr.lng || null,
    });
    setError('');
    setShowProvList(false);
  }, []);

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

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });

      const coords = location
        ? {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          }
        : { latitude: 19.4588, longitude: -70.6626 };

      mapCoordsRef.current = coords;
      setInitialMapCoords(coords);
      setShowMapModal(true);
    } catch {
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
          mapCoordsRef.current = { latitude: lat, longitude: lng };
        }
      }
    } catch {}
  };

  const handleConfirmMapLocation = async () => {
    setShowMapModal(false);
    setGpsLoading(true);
    try {
      const currentCoords = mapCoordsRef.current;
      const geocoded = await Location.reverseGeocodeAsync({
        latitude: currentCoords.latitude,
        longitude: currentCoords.longitude,
      });

      let street = '';
      let sector = '';
      let city = '';

      if (geocoded && geocoded.length > 0) {
        const addr = geocoded[0];
        if (addr.street) street = addr.street;
        if (addr.streetNumber) {
          street = street ? `${street} #${addr.streetNumber}` : `#${addr.streetNumber}`;
        }
        if (!street && addr.name) street = addr.name;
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
    } catch {
      setForm((f) => ({
        ...f,
        lat: mapCoordsRef.current.latitude,
        lng: mapCoordsRef.current.longitude,
      }));
    } finally {
      setGpsLoading(false);
    }
  };

  const handleRecenterMap = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
      if (location && mapWebViewRef.current) {
        const safeLat = Number.isFinite(location.coords.latitude)
          ? Math.max(-90, Math.min(90, location.coords.latitude))
          : 19.4588;
        const safeLng = Number.isFinite(location.coords.longitude)
          ? Math.max(-180, Math.min(180, location.coords.longitude))
          : -70.6626;
        mapWebViewRef.current.injectJavaScript(`
          if (typeof map !== 'undefined') {
            map.setView([${safeLat}, ${safeLng}], 17);
          }
          true;
        `);
        mapCoordsRef.current = { latitude: safeLat, longitude: safeLng };
      }
    } catch {}
  };

  const handleSelectProvincia = (prov) => {
    setForm((f) => ({ ...f, city: prov.nombre, provinciaId: prov.id }));
    setShowProvList(false);
  };

  const handleSelectPrimary = useCallback(
    (item) => {
      setAddress(item.id);
      showToast('Dirección principal actualizada', 'success');
    },
    [setAddress, showToast]
  );

  const handleSave = async () => {
    const label = form.label.trim();
    const city = form.city.trim();
    const line = form.line.trim();
    if (!label || !city || !line) {
      setError('Completa nombre, provincia y calle exacta.');
      return;
    }

    const provinciaId = form.provinciaId || detectarProvincia(city);
    const payload = {
      label,
      city,
      sector: form.sector.trim(),
      line,
      reference: form.reference.trim(),
      phone: form.phone.trim(),
      provinciaId,
      lat: form.lat || null,
      lng: form.lng || null,
    };

    try {
      if (editing === 'new') {
        await addAddress(payload);
        showToast('Dirección guardada', 'success');
      } else {
        await updateAddressItem(form.id, payload);
        showToast('Dirección actualizada', 'success');
      }
      setEditing(null);
      setForm(emptyForm);
    } catch {
      setError('Error al guardar la dirección.');
    }
  };

  const alertDelete = (item) => {
    setItemToDelete(item);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      try {
        await removeAddress(itemToDelete.id);
        showToast('Dirección eliminada', 'info');
      } catch {
        setError('Error al eliminar la dirección.');
      }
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
      {/* Modal Header limpio sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
            accessibilityLabel="Cerrar y volver a Configuración"
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Direcciones de entrega
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              República Dominicana
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.newPillBtn}
          onPress={openNew}
          activeOpacity={0.8}
          accessibilityLabel={editing ? 'Cerrar formulario' : 'Nueva dirección'}
        >
          <Ionicons
            name={editing ? 'close' : 'add'}
            size={17}
            color={colors.primaryDark}
          />
          <Text style={styles.newPillText}>{editing ? 'Cerrar' : 'Nueva'}</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 20) + 24 },
          ]}
        >
          {/* Saved Addresses List */}
          {addresses.length === 0 && editing === null ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="location-outline" size={26} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Sin direcciones guardadas</Text>
              <Text style={styles.emptySub}>
                Agrega tu dirección en República Dominicana para recibir tus envíos más rápido.
              </Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={openNew} activeOpacity={0.85}>
                <Text style={styles.emptyBtnText}>Agregar dirección</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.listGap}>
              {addresses.map((item, idx) => {
                const isPrimary = defaultAddress
                  ? defaultAddress.id === item.id
                  : idx === 0;
                const isOffice = String(item.label || '')
                  .toLowerCase()
                  .includes('ofic');
                const titleLine = [item.label || 'Dirección', item.sector || item.city]
                  .filter(Boolean)
                  .join(' · ');
                const streetLine = [item.line, item.reference].filter(Boolean).join(', ');
                const metaLine =
                  [item.city, item.phone].filter(Boolean).join(' · ') ||
                  'Recibe: Nombre y teléfono de entrega';

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.addrCard, isPrimary && styles.addrCardActive]}
                    activeOpacity={0.85}
                    onPress={() => handleSelectPrimary(item)}
                  >
                    <View style={styles.addrTopRow}>
                      <View
                        style={[
                          styles.addrIconCircle,
                          isPrimary && styles.addrIconCircleActive,
                        ]}
                      >
                        <Ionicons
                          name={isOffice ? 'business-outline' : 'home-outline'}
                          size={19}
                          color={isPrimary ? colors.primary : colors.textSecondary}
                        />
                      </View>

                      <View style={styles.addrInfoCol}>
                        <View style={styles.addrTitleRow}>
                          <Text style={styles.addrTitle} numberOfLines={1}>
                            {titleLine}
                          </Text>
                          {isPrimary && (
                            <View style={styles.primaryPill}>
                              <Text style={styles.primaryPillText}>Principal</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.addrStreet} numberOfLines={2}>
                          {streetLine}
                        </Text>
                        <Text style={styles.addrMeta} numberOfLines={1}>
                          {metaLine}
                        </Text>
                      </View>

                      <Ionicons
                        name={isPrimary ? 'radio-button-on' : 'radio-button-off'}
                        size={22}
                        color={isPrimary ? colors.primary : colors.textMuted}
                      />
                    </View>

                    <View style={styles.addrFooterActions}>
                      <TouchableOpacity
                        style={styles.addrActionLink}
                        onPress={() => openEdit(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="create-outline" size={14} color={colors.primary} />
                        <Text style={styles.addrEditText}>Editar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.addrActionLink}
                        onPress={() => alertDelete(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="trash-outline" size={14} color={colors.danger} />
                        <Text style={styles.addrDeleteText}>Eliminar</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Add / Edit Inline Form */}
          {editing !== null && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>
                {editing === 'new' ? 'Nueva dirección en RD' : 'Editar dirección'}
              </Text>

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
                <Text style={styles.gpsBtnText}>
                  {gpsLoading ? 'Cargando mapa…' : 'Seleccionar ubicación en mapa'}
                </Text>
                {form.lat ? (
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                ) : null}
              </TouchableOpacity>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Nombre (ej. Casa, Trabajo)</Text>
                <TextInput
                  value={form.label}
                  onChangeText={(v) => {
                    setForm((f) => ({ ...f, label: v }));
                    if (error) setError('');
                  }}
                  placeholder="Ej. Casa, Oficina"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  maxLength={40}
                />
              </View>

              <View style={styles.row2}>
                <View style={styles.flex1}>
                  <Text style={styles.fieldLabel}>Provincia</Text>
                  <TouchableOpacity
                    style={styles.selectBox}
                    activeOpacity={0.8}
                    onPress={() => setShowProvList((s) => !s)}
                  >
                    <Text
                      style={[
                        styles.selectText,
                        !form.city && { color: colors.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {form.city || 'Selecciona'}
                    </Text>
                    <Ionicons
                      name={showProvList ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.flex1}>
                  <Text style={styles.fieldLabel}>Sector</Text>
                  <TextInput
                    value={form.sector}
                    onChangeText={(v) => {
                      setForm((f) => ({ ...f, sector: v }));
                      if (error) setError('');
                    }}
                    placeholder="Ej. Piantini"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    maxLength={MAX_TEXT_FIELD}
                  />
                </View>
              </View>

              {showProvList && (
                <View style={styles.provList}>
                  <ScrollView
                    style={{ maxHeight: 160 }}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {PROVINCIAS.map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        style={styles.provItem}
                        activeOpacity={0.75}
                        onPress={() => handleSelectProvincia(p)}
                      >
                        <Text style={styles.provItemText}>{p.nombre}</Text>
                        {form.provinciaId === p.id && (
                          <Ionicons name="checkmark" size={16} color={colors.primary} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Calle, número y referencia</Text>
                <TextInput
                  value={form.line}
                  onChangeText={(v) => {
                    setForm((f) => ({ ...f, line: v }));
                    if (error) setError('');
                  }}
                  placeholder="Ej. Av. Sarasota #24, Torre Sol"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  maxLength={MAX_TEXT_FIELD}
                />
              </View>

              <View style={styles.row2}>
                <View style={styles.flex1}>
                  <Text style={styles.fieldLabel}>Apto / Referencia</Text>
                  <TextInput
                    value={form.reference}
                    onChangeText={(v) => setForm((f) => ({ ...f, reference: v }))}
                    placeholder="Opcional"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    maxLength={MAX_TEXT_FIELD}
                  />
                </View>

                <View style={styles.flex1}>
                  <Text style={styles.fieldLabel}>Teléfono</Text>
                  <TextInput
                    value={form.phone}
                    onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))}
                    placeholder="Opcional"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    keyboardType="phone-pad"
                    maxLength={20}
                  />
                </View>
              </View>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                activeOpacity={0.85}
              >
                <Text style={styles.saveBtnText}>Guardar dirección</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelFormBtn}
                onPress={() => {
                  setEditing(null);
                  setError('');
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelFormText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Hardened Leaflet Map Modal (Preserved Security Attributes) */}
      <Modal
        visible={showMapModal}
        animationType="slide"
        onRequestClose={() => setShowMapModal(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
          <View style={styles.mapHeader}>
            <TouchableOpacity
              onPress={() => setShowMapModal(false)}
              style={styles.mapHeaderBack}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.mapHeaderTitle}>Ubicación de entrega</Text>
            <View style={{ width: 32 }} />
          </View>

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
            source={{
              html: `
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
    window.onerror = function(message, source, lineno) {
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
    setTimeout(function() { map.invalidateSize(); }, 250);
    map.on('moveend', () => {
      const center = map.getCenter();
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'location_changed', lat: center.lat, lng: center.lng }));
      }
    });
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
</html>`,
            }}
          />

          <TouchableOpacity
            style={[styles.recenterBtn, { bottom: 112 }]}
            onPress={handleRecenterMap}
          >
            <Ionicons name="locate" size={24} color={colors.primary} />
          </TouchableOpacity>

          <View style={styles.mapFooter}>
            <Text style={styles.mapFooterHint}>
              Mueve el mapa para centrar el pin en tu casa o negocio
            </Text>
            <TouchableOpacity
              style={styles.confirmMapBtn}
              onPress={handleConfirmMapLocation}
            >
              <Text style={styles.confirmMapBtnLabel}>Confirmar ubicación</Text>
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
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      backgroundColor: colors.surface,
      gap: 10,
    },
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    closeBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: {
      flex: 1,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    newPillBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      minHeight: 36,
    },
    newPillText: {
      color: colors.primaryDark,
      fontSize: 12.5,
      fontWeight: '700',
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 16,
      gap: 14,
    },
    listGap: {
      gap: 10,
    },
    addrCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 10,
    },
    addrCardActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryTint,
    },
    addrTopRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    addrIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    addrIconCircleActive: {
      backgroundColor: colors.primarySoft,
    },
    addrInfoCol: {
      flex: 1,
      gap: 3,
    },
    addrTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    addrTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      flexShrink: 1,
    },
    primaryPill: {
      backgroundColor: colors.primarySoft,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    primaryPillText: {
      color: colors.primaryDark,
      fontSize: 10.5,
      fontWeight: '700',
    },
    addrStreet: {
      color: colors.textSecondary,
      fontSize: 12.5,
      lineHeight: 17,
    },
    addrMeta: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
    addrFooterActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 16,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 10,
    },
    addrActionLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    addrEditText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '700',
    },
    addrDeleteText: {
      color: colors.danger,
      fontSize: 12,
      fontWeight: '700',
    },

    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 24,
      alignItems: 'center',
      gap: 10,
    },
    emptyIconCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    emptySub: {
      color: colors.textMuted,
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 18,
    },
    emptyBtn: {
      marginTop: 4,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 20,
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyBtnText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },

    formCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    formTitle: {
      color: colors.text,
      fontSize: 15.5,
      fontWeight: '700',
    },
    gpsBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.md,
      paddingHorizontal: 14,
      minHeight: 44,
    },
    gpsBtnText: {
      flex: 1,
      color: colors.primaryDark,
      fontSize: 13,
      fontWeight: '700',
    },
    fieldGroup: {
      gap: 5,
    },
    row2: {
      flexDirection: 'row',
      gap: 10,
    },
    flex1: {
      flex: 1,
      gap: 5,
    },
    fieldLabel: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    input: {
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceDim,
      paddingHorizontal: 12,
      minHeight: 44,
      color: colors.text,
      fontSize: 13.5,
    },
    selectBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceDim,
      paddingHorizontal: 12,
      minHeight: 44,
      gap: 4,
    },
    selectText: {
      flex: 1,
      color: colors.text,
      fontSize: 13.5,
    },
    provList: {
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    provItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    provItemText: {
      color: colors.text,
      fontSize: 13.5,
    },
    errorText: {
      color: colors.danger,
      fontSize: 12.5,
      fontWeight: '600',
    },
    saveBtn: {
      marginTop: 2,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    cancelFormBtn: {
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelFormText: {
      color: colors.textSecondary,
      fontSize: 13.5,
      fontWeight: '600',
    },

    mapHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    mapHeaderBack: { padding: 4 },
    mapHeaderTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
    recenterBtn: {
      position: 'absolute',
      right: 20,
      backgroundColor: colors.surface,
      width: 50,
      height: 50,
      borderRadius: 25,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 5,
    },
    mapFooter: {
      padding: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      backgroundColor: colors.surface,
    },
    mapFooterHint: {
      color: colors.textMuted,
      fontSize: 13,
      textAlign: 'center',
      marginBottom: spacing.md,
    },
    confirmMapBtn: {
      backgroundColor: colors.primary,
      minHeight: 48,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    confirmMapBtnLabel: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 15,
    },
  });

export default AddressesScreen;
