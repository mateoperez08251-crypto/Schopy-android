import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Switch,
  Alert,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { safeOpenExternalUrl } from '../utils/safeLinking';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';
import DataPrivacySheet from '../components/DataPrivacySheet';
import CookiesPrivacySheet from '../components/CookiesPrivacySheet';

const PAYMENT_STORAGE_KEY = 'schopy_payment_methods_v1';

const LANGUAGE_LABELS = {
  es: 'Español (RD)',
  en: 'English',
  fr: 'Français',
  pt: 'Português',
};

const DeleteAccountSheet = ({ visible, onClose, onConfirm, colors }) => {
  const styles = useMemo(() => getDeleteStyles(colors), [colors]);
  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        <View style={styles.iconBox}>
          <Ionicons name="warning-outline" size={30} color={colors.dangerStrong} />
        </View>
        <Text style={styles.title}>Eliminar mi cuenta</Text>
        <Text style={styles.body}>
          Esta acción es irreversible. Se eliminarán permanentemente tus datos, pedidos, direcciones y preferencias.
        </Text>
        <TouchableOpacity style={styles.dangerBtn} onPress={onConfirm} activeOpacity={0.85}>
          <Text style={styles.dangerLabel}>Sí, eliminar mi cuenta</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
          <Text style={styles.cancelLabel}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const getDeleteStyles = (colors) =>
  StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
      zIndex: 999,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      padding: 24,
      paddingBottom: 36,
      alignItems: 'center',
    },
    iconBox: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.dangerSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: { color: colors.text, fontWeight: '800', fontSize: 18, marginBottom: 8 },
    body: {
      textAlign: 'center',
      fontSize: 13.5,
      color: colors.textMuted,
      lineHeight: 20,
      marginBottom: 22,
    },
    dangerBtn: {
      width: '100%',
      backgroundColor: colors.dangerStrong,
      borderRadius: radius.pill,
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    dangerLabel: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
    cancelBtn: {
      width: '100%',
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.pill,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelLabel: { color: colors.text, fontWeight: '600', fontSize: 14 },
  });

const ConfigScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const user = useStore((s) => s.user);
  const language = useStore((s) => s.language);
  const currency = useStore((s) => s.currency);
  const addresses = useStore((s) => s.addresses);
  const defaultAddress = useStore((s) => s.address);
  const notifications = useStore((s) => s.notifications);
  const security = useStore((s) => s.security);
  const trackingConsent = useStore((s) => s.trackingConsent);
  const cacheSize = useStore((s) => s.cacheSize);

  const logout = useStore((s) => s.logout);
  const deleteAccount = useStore((s) => s.deleteAccount);
  const exportMyData = useStore((s) => s.exportMyData);
  const setNotificationPref = useStore((s) => s.setNotificationPref);
  const setSecurityPref = useStore((s) => s.setSecurityPref);
  const acceptAllCookies = useStore((s) => s.acceptAllCookies);
  const rejectOptionalCookies = useStore((s) => s.rejectOptionalCookies);
  const clearCache = useStore((s) => s.clearCache);
  const subscribeAddresses = useStore((s) => s.subscribeAddresses);
  const unsubscribeAddresses = useStore((s) => s.unsubscribeAddresses);

  const [notifOpen, setNotifOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [privacyVisible, setPrivacyVisible] = useState(false);
  const [cookiesVisible, setCookiesVisible] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [paymentSummary, setPaymentSummary] = useState('Tarjetas, Toke y Azul del Popular');

  const loadPaymentSummary = useCallback(() => {
    AsyncStorage.getItem(PAYMENT_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed?.methods) ? parsed.methods : [];
        const selId = parsed?.selectedId;
        const chosen = list.find((m) => m.id === selId) || list.find((m) => m.isDefault);
        if (chosen) {
          const title = chosen.last4 ? `${chosen.brand} •••• ${chosen.last4}` : chosen.brand;
          setPaymentSummary(title);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    subscribeAddresses();
    loadPaymentSummary();
    const unsubFocus = navigation.addListener?.('focus', loadPaymentSummary);
    return () => {
      unsubscribeAddresses();
      unsubFocus?.();
    };
  }, [subscribeAddresses, unsubscribeAddresses, loadPaymentSummary, navigation]);

  const displayName = user?.displayName || user?.name || 'Tu perfil';
  const avatarUri = user?.photoURL || user?.picture || null;

  const addressSummary = useMemo(() => {
    if (!addresses || addresses.length === 0) {
      return 'Agrega tu dirección de entrega en RD';
    }
    const primary = defaultAddress || addresses[0];
    const head = [primary.label || 'Casa', primary.sector || primary.city]
      .filter(Boolean)
      .join(' · ');
    return `${head} (${addresses.length} guardada${addresses.length === 1 ? '' : 's'})`;
  }, [addresses, defaultAddress]);

  const handleConfirmLogout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  }, [loggingOut, logout]);

  const handleClearCache = useCallback(() => {
    Alert.alert(
      'Limpiar caché',
      `Se liberarán ${cacheSize} de imágenes y búsquedas en este dispositivo. ¿Continuar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpiar',
          style: 'destructive',
          onPress: () => {
            clearCache();
            showToast('Caché limpiado correctamente', 'success');
          },
        },
      ]
    );
  }, [cacheSize, clearCache, showToast]);

  const handleExportData = useCallback(async () => {
    const res = await exportMyData();
    if (!res?.ok) {
      Alert.alert('Error al exportar', res?.error || 'No se pudo generar tu copia de datos.');
      return;
    }
    try {
      await Share.share({
        title: 'Copia de mis datos — Schopy',
        message: JSON.stringify(res.exportData, null, 2),
      });
    } catch {
      showToast('Copia de datos preparada', 'success');
    }
  }, [exportMyData, showToast]);

  const handleRateApp = useCallback(async () => {
    const opened = await safeOpenExternalUrl('market://details?id=com.schopy.app');
    if (!opened) {
      await safeOpenExternalUrl('https://play.google.com/store/apps/details?id=com.schopy.app');
    }
  }, []);

  const handleDeleteAccount = useCallback(async () => {
    setDeleteOpen(false);
    const res = await deleteAccount();
    if (res?.ok) {
      Alert.alert('Cuenta eliminada', 'Tu cuenta y tus datos personales fueron eliminados.');
    } else {
      Alert.alert(
        'No se pudo eliminar',
        res?.error || 'Vuelve a iniciar sesión e inténtalo de nuevo.'
      );
    }
  }, [deleteAccount]);

  const langLabel = LANGUAGE_LABELS[language] || 'Español (RD)';
  const currLabel = currency === 'DOP' ? 'RD$' : currency;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Contextual Header sin logo */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
          accessibilityLabel="Volver a Mi perfil"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTextCol}>
          <Text style={styles.headerTitle}>Configuración</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            Direcciones, pagos y cuenta
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
      >
        {/* 1. Perfil (solo nombre afuera; datos completos en modal) */}
        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ProfileSettings')}
        >
          <View style={styles.rowBetween}>
            <View style={styles.rowLeft}>
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatar44}
                  alt={`Foto de perfil de ${displayName}`}
                  accessibilityLabel={`Foto de perfil de ${displayName}`}
                />
              ) : (
                <View style={styles.avatarCircle}>
                  <Ionicons name="person-outline" size={21} color={colors.primary} />
                </View>
              )}
              <View style={styles.textCol}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={styles.cardSub} numberOfLines={1}>
                  Nombre, correo y teléfono
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </View>
        </TouchableOpacity>

        {/* 2. Direcciones y métodos de pago */}
        <View style={styles.cardDivided}>
          <TouchableOpacity
            style={styles.rowPad}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Addresses')}
          >
            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={[styles.circle40, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="location-outline" size={19} color={colors.primary} />
                </View>
                <View style={styles.textCol}>
                  <Text style={styles.rowLabel}>Direcciones de entrega</Text>
                  <Text style={styles.cardSub} numberOfLines={1}>
                    {addressSummary}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.rowPad}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('PaymentMethods')}
          >
            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={[styles.circle40, { backgroundColor: colors.surfaceDim }]}>
                  <Ionicons name="card-outline" size={19} color={colors.textSecondary} />
                </View>
                <View style={styles.textCol}>
                  <Text style={styles.rowLabel}>Métodos de pago</Text>
                  <Text style={styles.cardSub} numberOfLines={1}>
                    {paymentSummary}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
          </TouchableOpacity>
        </View>

        {/* 3. Notificaciones, Idioma y Caché */}
        <View style={styles.cardDivided}>
          <TouchableOpacity
            style={styles.rowPad}
            activeOpacity={0.8}
            onPress={() => setNotifOpen((prev) => !prev)}
          >
            <View style={styles.rowBetween}>
              <View style={styles.textCol}>
                <Text style={styles.rowLabel}>Opciones de notificaciones</Text>
                <Text style={styles.cardSub}>Envíos, ofertas relámpago y alertas</Text>
              </View>
              <Ionicons
                name={notifOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </View>
          </TouchableOpacity>

          {notifOpen && (
            <View style={styles.drawerWrap}>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Alertas de envíos (Caribe Express)</Text>
                <Switch
                  value={!!notifications?.orders}
                  onValueChange={(v) => setNotificationPref('orders', v)}
                  trackColor={{ false: colors.borderStrong, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Ofertas Relámpago</Text>
                <Switch
                  value={!!notifications?.promos}
                  onValueChange={(v) => setNotificationPref('promos', v)}
                  trackColor={{ false: colors.borderStrong, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          )}

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.rowPad}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('LanguageCurrency')}
          >
            <View style={styles.rowBetween}>
              <View style={styles.textCol}>
                <Text style={styles.rowLabel}>Idioma</Text>
                <Text style={styles.cardSub}>{`${langLabel} · Moneda ${currLabel}`}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.rowPad}
            activeOpacity={0.8}
            onPress={handleClearCache}
          >
            <View style={styles.rowBetween}>
              <View style={styles.textCol}>
                <Text style={styles.rowLabel}>Limpiar caché</Text>
                <Text style={styles.cardSub}>
                  {`${cacheSize} en imágenes y búsquedas`}
                </Text>
              </View>
              <Ionicons name="sparkles-outline" size={19} color={colors.primary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* 4. Privacidad, Cookies y Seguridad */}
        <View style={styles.cardDivided}>
          <View style={styles.rowPad}>
            <View style={styles.rowBetween}>
              <TouchableOpacity
                style={styles.textCol}
                activeOpacity={0.7}
                onPress={() => setCookiesVisible(true)}
              >
                <Text style={styles.rowLabel}>Cookies de análisis y publicidad</Text>
                <Text style={styles.cardSub}>
                  Opcional · Las cookies esenciales siguen activas
                </Text>
              </TouchableOpacity>
              <Switch
                value={!!trackingConsent?.analytics}
                onValueChange={(v) => (v ? acceptAllCookies() : rejectOptionalCookies())}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.rowPad}>
            <View style={styles.rowBetween}>
              <TouchableOpacity
                style={styles.textCol}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('SecuritySettings')}
              >
                <Text style={styles.rowLabel}>Verificación en 2 pasos (2FA)</Text>
                <Text
                  style={[
                    styles.cardSub,
                    security?.twoFactor && { color: colors.success, fontWeight: '600' },
                  ]}
                >
                  {security?.twoFactor ? 'Activa por SMS' : 'Desactivada · Configurar'}
                </Text>
              </TouchableOpacity>
              <Switch
                value={!!security?.twoFactor}
                onValueChange={(v) => setSecurityPref('twoFactor', v)}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.rowPad}
            activeOpacity={0.8}
            onPress={handleExportData}
          >
            <View style={styles.rowBetween}>
              <View style={styles.textCol}>
                <Text style={styles.rowLabel}>Descargar mis datos personales</Text>
                <Text style={styles.cardSub}>Copia de pedidos y consentimientos</Text>
              </View>
              <Ionicons name="download-outline" size={19} color={colors.textMuted} />
            </View>
          </TouchableOpacity>
        </View>

        {/* 5. Información legal y Valoración */}
        <View style={styles.cardDivided}>
          <View style={styles.rowPad}>
            <View style={styles.legalHeader}>
              <Text style={styles.rowLabel}>Información legal</Text>
              <View style={styles.versionPill}>
                <Text style={styles.versionText}>Versión 2.4.1 (RD)</Text>
              </View>
            </View>
            <Text style={styles.legalBody}>
              Cumplimiento Ley 358-05 (Pro Consumidor) y Ley 172-13 de Protección de Datos Personales.
            </Text>
            <View style={styles.legalLinksRow}>
              <TouchableOpacity
                style={styles.legalLinkBtn}
                onPress={() => navigation.navigate('Terms')}
                activeOpacity={0.7}
              >
                <Text style={styles.legalLinkText}>Ver Términos, Privacidad y Cookies</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setPrivacyVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.retentionLink}>Retención de datos</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.rowPad}
            activeOpacity={0.8}
            onPress={handleRateApp}
          >
            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={[styles.circle36, { backgroundColor: colors.warningSoft }]}>
                  <Ionicons name="star" size={17} color={colors.gold} />
                </View>
                <View style={styles.textCol}>
                  <Text style={styles.rowLabel}>Valora a Schopy</Text>
                  <Text style={styles.cardSub}>Califica tu experiencia en la app</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
          </TouchableOpacity>
        </View>

        {/* 6. Sesión y Cuenta (aislado al fondo) */}
        <View style={styles.sessionBlock}>
          <TouchableOpacity
            style={styles.logoutBtn}
            activeOpacity={0.85}
            onPress={() => setLogoutConfirmOpen((prev) => !prev)}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.dangerStrong} />
            <Text style={styles.logoutText}>Cerrar sesión</Text>
          </TouchableOpacity>

          {logoutConfirmOpen && (
            <View style={styles.logoutConfirmBox}>
              <Text style={styles.logoutConfirmTitle}>
                ¿Cerrar sesión en este dispositivo?
              </Text>
              <View style={styles.logoutConfirmBtns}>
                <TouchableOpacity
                  style={styles.logoutCancelBtn}
                  onPress={() => setLogoutConfirmOpen(false)}
                  disabled={loggingOut}
                >
                  <Text style={styles.logoutCancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.logoutYesBtn}
                  onPress={handleConfirmLogout}
                  disabled={loggingOut}
                >
                  <Text style={styles.logoutYesText}>
                    {loggingOut ? 'Saliendo...' : 'Sí, salir'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={styles.deleteBtn}
            activeOpacity={0.8}
            onPress={() => setDeleteOpen(true)}
          >
            <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
            <Text style={styles.deleteText}>Eliminar mi cuenta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <DeleteAccountSheet
        visible={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
        colors={colors}
      />
      <DataPrivacySheet
        visible={privacyVisible}
        onClose={() => setPrivacyVisible(false)}
        onOpenPolicy={() => navigation.navigate('PrivacyPolicy')}
      />
      <CookiesPrivacySheet
        visible={cookiesVisible}
        onClose={() => setCookiesVisible(false)}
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
      gap: 12,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 10,
    },
    backBtn: {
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
      fontSize: 22,
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 6,
      gap: 14,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    cardDivided: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      overflow: 'hidden',
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    rowPad: {
      padding: 16,
      gap: 6,
    },
    divider: {
      height: 1,
      backgroundColor: colors.borderLight,
    },
    rowBetween: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    rowLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    textCol: {
      flex: 1,
      gap: 2,
    },
    avatar44: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceDim,
    },
    avatarCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circle40: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circle36: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    rowLabel: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },
    cardSub: {
      color: colors.textMuted,
      fontSize: 12,
    },

    drawerWrap: {
      paddingHorizontal: 16,
      paddingBottom: 14,
      gap: 10,
      backgroundColor: colors.surfaceDim,
      paddingTop: 10,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    switchLabel: {
      flex: 1,
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '500',
    },

    legalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    versionPill: {
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    versionText: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '600',
    },
    legalBody: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 17,
    },
    legalLinksRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 4,
      gap: 8,
    },
    legalLinkBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    legalLinkText: {
      color: colors.primary,
      fontSize: 12.5,
      fontWeight: '700',
    },
    retentionLink: {
      color: colors.textMuted,
      fontSize: 11.5,
      textDecorationLine: 'underline',
    },

    sessionBlock: {
      gap: 10,
      paddingTop: 4,
    },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 46,
      borderRadius: radius.pill,
      backgroundColor: colors.dangerSoft,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    logoutText: {
      color: colors.dangerStrong,
      fontSize: 14.5,
      fontWeight: '700',
    },
    logoutConfirmBox: {
      backgroundColor: colors.dangerSoft,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: radius.md,
      padding: 14,
      gap: 10,
    },
    logoutConfirmTitle: {
      color: colors.dangerStrong,
      fontSize: 13,
      fontWeight: '700',
    },
    logoutConfirmBtns: {
      flexDirection: 'row',
      gap: 8,
    },
    logoutCancelBtn: {
      flex: 1,
      minHeight: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoutCancelText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    logoutYesBtn: {
      flex: 1,
      minHeight: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoutYesText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
    deleteBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 42,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    deleteText: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '600',
    },
  });

export default ConfigScreen;
