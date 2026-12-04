import React, { useState, useEffect } from 'react';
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
import { safeOpenExternalUrl } from '../utils/safeLinking';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import LogoutSheet from '../components/LogoutSheet';
import DataPrivacySheet from '../components/DataPrivacySheet';
import CookiesPrivacySheet from '../components/CookiesPrivacySheet';

const LANGUAGE_LABELS = {
  es: 'Español',
  en: 'English',
  fr: 'Français',
  pt: 'Português',
};

// ─── Componente fila simple ────────────────────────────────────────────────
const SettingRow = (
  { icon, label, sub, value, onPress, danger, iconColor, iconBg, isLast, rightElement }
) => {
  const {
    colors: colors
  } = useTheme();
  const rowStyles = getRowStyles(colors);

  return (
    <TouchableOpacity
      style={[rowStyles.row, !isLast && rowStyles.rowSep]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      <View style={[rowStyles.rowIcon, iconBg ? { backgroundColor: iconBg } : null]}>
        <Ionicons
          name={icon}
          size={18}
          color={iconColor || (danger ? colors.dangerStrong : colors.text)}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[rowStyles.rowLabel, danger && { color: colors.dangerStrong }]}>{label}</Text>
        {sub ? <Text style={rowStyles.rowSub}>{sub}</Text> : null}
      </View>
      {rightElement ?? (
        <>
          {value ? <Text style={rowStyles.rowValue}>{value}</Text> : null}
          {onPress && <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />}
        </>
      )}
    </TouchableOpacity>
  );
};

const getRowStyles = colors => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    gap: spacing.md,
  },
  rowSep: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { color: colors.text, fontWeight: '600', fontSize: 14 },
  rowSub: { color: colors.textMuted, fontSize: 12, marginTop: 1 },
  rowValue: { color: colors.textMuted, fontSize: 13, fontWeight: '500', marginRight: 4 },
});

// ─── Changelog ────────────────────────────────────────────────────────────
const CHANGELOG = [
  { version: '1.2.0', date: '28 abr 2025', notes: 'Detalle de pedido con rastreo, PDF y artículos recomendados.' },
  { version: '1.1.0', date: '20 abr 2025', notes: 'Modo oscuro, privacidad de datos y nuevas opciones de configuración.' },
  { version: '1.0.0', date: '10 abr 2025', notes: 'Lanzamiento inicial de Schopy.' },
];

const ChangelogModal = ({ visible, onClose }) => {
  const {
    colors: colors
  } = useTheme();
  const clStyles = getClStyles(colors);

  if (!visible) return null;
  return (
    <View style={clStyles.overlay}>
      <View style={clStyles.sheet}>
        <View style={clStyles.header}>
          <Text style={clStyles.title}>Novedades de la app</Text>
          <TouchableOpacity onPress={onClose} style={clStyles.closeBtn}>
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
        {CHANGELOG.map((item, i) => {
          return (
            <View key={item.version} style={[clStyles.item, i < CHANGELOG.length - 1 && clStyles.itemSep]}>
              <View style={clStyles.itemHeader}>
                <View style={clStyles.vPill}>
                  <Text style={clStyles.vPillText}>v{item.version}</Text>
                </View>
                <Text style={clStyles.date}>{item.date}</Text>
              </View>
              <Text style={clStyles.notes}>{item.notes}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const getClStyles = colors => StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
    zIndex: 999,
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontWeight: '700', fontSize: 16, color: colors.text },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  item: { paddingVertical: 12 },
  itemSep: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  itemHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  vPill: { backgroundColor: colors.primarySoft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  vPillText: { color: colors.primary, fontWeight: '700', fontSize: 11 },
  date: { color: colors.textMuted, fontSize: 12 },
  notes: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
});

// ─── Delete Account Confirmation ──────────────────────────────────────────
const DeleteAccountSheet = ({ visible, onClose, onConfirm }) => {
  const {
    colors: colors
  } = useTheme();
  const daStyles = getDaStyles(colors);

  if (!visible) return null;
  return (
    <View style={daStyles.overlay}>
      <View style={daStyles.sheet}>
        <View style={daStyles.iconBox}>
          <Ionicons name="warning-outline" size={32} color={colors.dangerStrong} />
        </View>
        <Text style={daStyles.title}>Eliminar cuenta</Text>
        <Text style={daStyles.body}>
          Esta acción es irreversible. Se eliminarán todos tus datos, pedidos, direcciones y preferencias permanentemente.
        </Text>
        <TouchableOpacity style={daStyles.dangerBtn} onPress={onConfirm} activeOpacity={0.85}>
          <Text style={daStyles.dangerLabel}>Sí, eliminar mi cuenta</Text>
        </TouchableOpacity>
        <TouchableOpacity style={daStyles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
          <Text style={daStyles.cancelLabel}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const getDaStyles = colors => StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
    zIndex: 999,
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    alignItems: 'center',
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontWeight: '800', fontSize: 18, color: colors.text, marginBottom: 8 },
  body: { textAlign: 'center', fontSize: 14, color: colors.textMuted, lineHeight: 20, marginBottom: 24 },
  dangerBtn: {
    width: '100%',
    backgroundColor: colors.dangerStrong,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  dangerLabel: { color: '#fff', fontWeight: '800', fontSize: 14 },
  cancelBtn: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelLabel: { color: colors.textMuted, fontWeight: '600', fontSize: 14 },
});

// ─── Screen principal ──────────────────────────────────────────────────────
const ConfigScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();
  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const logout = useStore((s) => s.logout);
  const deleteAccount = useStore((s) => s.deleteAccount);
  const exportMyData = useStore((s) => s.exportMyData);
  const clearPersonalTrackingData = useStore((s) => s.clearPersonalTrackingData);
  const user = useStore((s) => s.user);
  const language = useStore((s) => s.language);
  const currency = useStore((s) => s.currency);
  const addressesCount = useStore((s) => s.addresses.length);
  const darkMode = useStore((s) => s.darkMode);
  const setDarkMode = useStore((s) => s.setDarkMode);
  const cacheSize = useStore((s) => s.cacheSize);
  const clearCache = useStore((s) => s.clearCache);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [privacyVisible, setPrivacyVisible] = useState(false);
  const [cookiesVisible, setCookiesVisible] = useState(false);

  useEffect(() => {
    if (user?.id) {
      const { subscribeAddresses, unsubscribeAddresses } = useStore.getState();
      subscribeAddresses();
      return () => unsubscribeAddresses();
    }
  }, [user?.id]);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const displayName = (user && user.name) || (user && user.email ? user.email.split('@')[0] : 'Usuario');
  const displayEmail = (user && user.email) || '';
  const avatarUri = (user && user.picture) || null;

  const handleConfirmLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  const handleShareApp = async () => {
    try {
      await Share.share({
        message: 'Descarga Schopy, la mejor app de compras online. https://schopy.app',
        title: 'Schopy — Descúbrela',
      });
    } catch {}
  };

  const handleRateApp = async () => {
    // Android Play Store link validado contra esquema permitido
    const opened = await safeOpenExternalUrl('market://details?id=com.schopy.app');
    if (!opened) {
      await safeOpenExternalUrl('https://play.google.com/store/apps/details?id=com.schopy.app');
    }
  };

  const handleClearCache = () => {
    Alert.alert(
      'Borrar caché',
      `Se liberarán ${cacheSize} de almacenamiento temporal. ¿Continuar?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: () => {
            clearCache();
            Alert.alert('Listo', 'Caché borrado correctamente.');
          },
        },
      ]
    );
  };

  const handleDeleteAccount = async () => {
    setDeleteOpen(false);
    const res = await deleteAccount();
    if (res.ok) {
      Alert.alert('Cuenta eliminada', 'Tu cuenta y tus datos personales fueron eliminados.');
    } else {
      Alert.alert('No se pudo eliminar', res.error || 'Vuelve a iniciar sesión e inténtalo de nuevo.');
    }
  };

  const handleExportData = async () => {
    const res = await exportMyData();
    if (!res.ok) {
      Alert.alert('Error al exportar', res.error || 'No se pudo generar tu copia de datos.');
      return;
    }
    const payloadStr = JSON.stringify(res.exportData, null, 2);
    try {
      await Share.share({
        title: 'Copia de mis datos — Schopy',
        message: payloadStr,
      });
    } catch {
      Alert.alert('Copia generada', 'Tus datos se prepararon correctamente en formato JSON.');
    }
  };

  const handleClearPersonalData = () => {
    Alert.alert(
      'Borrar historial y personalización',
      'Se eliminará tu historial de búsquedas, productos vistos e intereses almacenados en este dispositivo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar datos',
          style: 'destructive',
          onPress: () => {
            clearPersonalTrackingData();
            Alert.alert('Listo', 'Tus datos de personalización fueron eliminados.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Configuración</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 62 + Math.max(insets.bottom, 12) + spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile card */}
        <TouchableOpacity
          style={styles.profileCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ProfileSettings')}
        >
          {avatarUri ? (
            <Image
              source={{ uri: avatarUri }}
              style={styles.profileAvatar}
              accessible={true}
              accessibilityRole="image"
              accessibilityLabel={`Foto de perfil de ${displayName}`}
              alt={`Foto de perfil de ${displayName}`}
            />
          ) : (
            <View style={[styles.profileAvatar, { backgroundColor: colors.surfaceDim || '#eee' }]} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName} numberOfLines={1}>{displayName}</Text>
            <Text style={styles.profileEmail} numberOfLines={1}>{displayEmail}</Text>
          </View>
          <View style={styles.profileEditBtn}>
            <Ionicons name="create-outline" size={16} color="#fff" />
          </View>
        </TouchableOpacity>

        {/* ── CUENTA ── */}
        <Text style={styles.sectionLabel}>Cuenta</Text>
        <View style={styles.list}>
          <SettingRow
            icon="person-outline"
            label="Mi perfil"
            sub="Nombre, foto y datos personales"
            onPress={() => navigation.navigate('ProfileSettings')}
          />
          <SettingRow
            icon="location-outline"
            label="Direcciones de envío"
            sub={`${addressesCount} guardada${addressesCount === 1 ? '' : 's'}`}
            onPress={() => navigation.navigate('Addresses')}
          />
          <SettingRow
            icon="receipt-outline"
            label="Historial de compras"
            sub="Todos tus pedidos"
            onPress={() => navigation.navigate('Tabs', { screen: 'Orders' })}
            isLast
          />
        </View>

        {/* ── PREFERENCIAS ── */}
        <Text style={styles.sectionLabel}>Preferencias</Text>
        <View style={styles.list}>
          <SettingRow
            icon="notifications-outline"
            label="Notificaciones"
            sub="Push, correo y promociones"
            onPress={() => navigation.navigate('NotificationsSettings')}
          />
          <SettingRow
            icon="shield-checkmark-outline"
            label="Seguridad de la cuenta"
            sub="Contraseña, biometría y 2FA"
            onPress={() => navigation.navigate('SecuritySettings')}
          />
          <SettingRow
            icon="globe-outline"
            label="Idioma y moneda"
            value={`${LANGUAGE_LABELS[language] || language} · ${currency}`}
            onPress={() => navigation.navigate('LanguageCurrency')}
          />
          <SettingRow
            icon={darkMode ? 'moon' : 'sunny-outline'}
            label="Modo oscuro"
            sub={darkMode ? 'Activado' : 'Desactivado'}
            iconBg={darkMode ? '#1E1E2E' : '#FFFBF0'}
            iconColor={darkMode ? '#A78BFA' : '#F5A623'}
            isLast
            rightElement={
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        {/* ── PERSONALIZACIÓN ── */}
        <Text style={styles.sectionLabel}>Personalización</Text>
        <View style={styles.list}>
          <SettingRow
            icon="text-outline"
            label="Tamaño de texto"
            sub="Ajusta la legibilidad"
            value="Normal"
            onPress={() => Alert.alert('Próximamente', 'Esta función estará disponible pronto.')}
          />
          <SettingRow
            icon="color-palette-outline"
            label="Tema de la app"
            sub="Color principal del diseño"
            value="Naranja"
            onPress={() => Alert.alert('Próximamente', 'Esta función estará disponible pronto.')}
            isLast
          />
        </View>

        <Text style={styles.sectionLabel}>Privacidad y Datos</Text>
        <View style={styles.list}>
          <SettingRow
            icon="eye-outline"
            label="Mis datos personales y retención"
            sub="Consulta qué guardamos y por cuánto tiempo"
            onPress={() => setPrivacyVisible(true)}
          />
          <SettingRow
            icon="document-lock-outline"
            label="Política de Privacidad"
            sub="Tiempos de retención y derechos ARCO"
            onPress={() => navigation.navigate('PrivacyPolicy')}
          />
          <SettingRow
            icon="shield-outline"
            label="Política de Reembolso y Garantía"
            sub="Devoluciones, plazos y Ley 358-05"
            onPress={() => navigation.navigate('GuaranteePolicy')}
          />
          <SettingRow
            icon="analytics-outline"
            label="Cookies y rastreadores"
            sub="Bloqueados por defecto · Gestionar permisos"
            onPress={() => setCookiesVisible(true)}
          />
          <SettingRow
            icon="download-outline"
            label="Descargar copia de mis datos"
            sub="Exportación en formato JSON"
            onPress={handleExportData}
          />
          <SettingRow
            icon="trash-outline"
            label="Borrar historial y personalización"
            sub="Elimina búsquedas, vistos e intereses"
            onPress={handleClearPersonalData}
            isLast
          />
        </View>

        {/* ── APLICACIÓN ── */}
        <Text style={styles.sectionLabel}>Aplicación</Text>
        <View style={styles.list}>
          <SettingRow
            icon="star-outline"
            label="Calificar Schopy"
            sub="Ayúdanos con tu reseña en la tienda"
            iconBg="#FFFBF0"
            iconColor="#F5A623"
            onPress={handleRateApp}
          />
          <SettingRow
            icon="share-social-outline"
            label="Compartir la app"
            sub="Recomiéndala a tus amigos"
            onPress={handleShareApp}
          />
          <SettingRow
            icon="gift-outline"
            label="Novedades"
            sub="Qué hay de nuevo en esta versión"
            value="v1.2.0"
            onPress={() => setChangelogOpen(true)}
          />
          <SettingRow
            icon="trash-bin-outline"
            label="Borrar caché"
            sub={`Almacenamiento temporal: ${cacheSize}`}
            onPress={handleClearCache}
          />
          <SettingRow
            icon="information-circle-outline"
            label="Acerca de Schopy"
            value="v1.2.0"
            onPress={() => Alert.alert('Schopy v1.2.0', 'Hecho con amor para los mejores compradores.\n© 2025 Schopy Inc.')}
          />
          <SettingRow
            icon="document-text-outline"
            label="Términos y privacidad"
            onPress={() => navigation.navigate('Terms')}
          />
          <SettingRow
            icon="help-circle-outline"
            label="Centro de ayuda"
            onPress={() => navigation.navigate('Support')}
            isLast
          />
        </View>

        {/* ── ZONA PELIGROSA ── */}
        <Text style={styles.sectionLabel}>Zona de peligro</Text>
        <View style={styles.list}>
          <SettingRow
            icon="person-remove-outline"
            label="Eliminar cuenta"
            sub="Acción irreversible · Borra todos tus datos"
            danger
            onPress={() => setDeleteOpen(true)}
            isLast
          />
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          activeOpacity={0.85}
          onPress={() => setLogoutOpen(true)}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.dangerStrong} />
          <Text style={styles.logoutLabel}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Sheets / Modals */}
      <LogoutSheet
        visible={logoutOpen}
        loading={loggingOut}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={handleConfirmLogout}
      />
      <ChangelogModal visible={changelogOpen} onClose={() => setChangelogOpen(false)} />
      <DeleteAccountSheet
        visible={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
      />
      <DataPrivacySheet
        visible={privacyVisible}
        onClose={() => setPrivacyVisible(false)}
        onOpenPolicy={() => navigation.navigate('PrivacyPolicy')}
      />
      <CookiesPrivacySheet visible={cookiesVisible} onClose={() => setCookiesVisible(false)} />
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
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontWeight: '800', fontSize: 17 },
  content: { padding: spacing.md },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  profileAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2.5,
    borderColor: colors.primary,
  },
  profileName: { color: colors.text, fontWeight: '800', fontSize: 16 },
  profileEmail: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  profileEditBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    color: colors.textMuted,
    fontWeight: '700',
    fontSize: 11,
    marginTop: spacing.md,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.lg,
    paddingVertical: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#FFD7D7',
    backgroundColor: '#FFF5F5',
  },
  logoutLabel: { color: colors.dangerStrong, fontWeight: '800', fontSize: 14, letterSpacing: 0.3 },
});

export default ConfigScreen;
