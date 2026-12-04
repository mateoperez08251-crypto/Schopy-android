import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { MAX_TEXT_FIELD } from '../utils/validators';
import ActivityCards from '../components/ActivityCards';
import WalletCards from '../components/WalletCards';
import QuickSupport from '../components/QuickSupport';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
const Haptics = { impactAsync: () => {}, selectionAsync: () => {}, notificationAsync: () => {}, ImpactFeedbackStyle: {}, NotificationFeedbackType: {} };

const { width } = Dimensions.get('window');

const MOCK_BRANDS = [
  { id: '1', name: 'Nike', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&q=80' },
  { id: '2', name: 'Adidas', image: 'https://images.unsplash.com/photo-1518002171953-a080ee817e1f?w=100&q=80' },
  { id: '3', name: 'Zara', image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=100&q=80' },
  { id: '4', name: 'H&M', image: 'https://images.unsplash.com/photo-1489987707023-afc66fce7c09?w=100&q=80' },
  { id: '5', name: 'Puma', image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=100&q=80' },
];

const MOCK_SIZES = [
  { id: 's1', label: 'Camisas', value: 'M' },
  { id: 's2', label: 'Pantalón', value: '32' },
  { id: 's3', label: 'Calzado', value: '42' },
];

const ORDER_STATUSES = [
  { id: 'all', label: 'Todos', icon: 'apps-outline' },
  { id: 'processing', label: 'Procesando', icon: 'time-outline' },
  { id: 'shipping', label: 'Enviando', icon: 'rocket-outline' },
  { id: 'delivered', label: 'Entregado', icon: 'checkmark-done-outline' },
  { id: 'returns', label: 'Devoluciones', icon: 'refresh-outline' },
  { id: 'cancelled', label: 'Cancelados', icon: 'close-circle-outline' },
];

const StatusChip = ({ icon, label, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity onPress={(e) => {
      Haptics.selectionAsync();
      if (onPress) onPress(e);
    }} activeOpacity={0.85} style={styles.statusChip}>
      <View style={styles.statusIconWrap}>
        <Ionicons name={icon} size={14} color={colors.primary} />
      </View>
      <Text style={styles.statusLabel}>{label}</Text>
    </TouchableOpacity>
  );
};

const AccountScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const favoritesCount = useStore((s) => s.products.filter((p) => p.inWishlist).length);
  const followedStoresCount = useStore((s) => s.followedStores?.length || 0);
  const reviewsCount = 0;
  const userProfile = useStore((s) => s.userProfile);
  const subscribeProfile = useStore((s) => s.subscribeProfile);
  const unsubscribeProfile = useStore((s) => s.unsubscribeProfile);
  
  const addressesCount = useStore((s) => s.addresses?.length || 0);
  const subscribeAddresses = useStore((s) => s.subscribeAddresses);
  const unsubscribeAddresses = useStore((s) => s.unsubscribeAddresses);

  useEffect(() => {
    subscribeProfile();
    if(subscribeAddresses) subscribeAddresses();
    return () => {
      unsubscribeProfile();
      if(unsubscribeAddresses) unsubscribeAddresses();
    };
  }, []);


  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'buenos días ☀️';
    if (hour < 18) return 'buenas tardes ☕';
    return 'buenas noches 🌙';
  };
  const greeting = getGreeting();

  const points = useStore((s) => s.userPoints || 0);
  let tierTitle = "Miembro Platanito";
  let tierHint = "Sigue comprando para subir de nivel";
  let tierProgress = 30; // porcentaje
  if (points >= 1000) {
    tierTitle = "Miembro Cepa";
    tierProgress = 100;
    tierHint = "¡Eres un dominicano de pura cepa!";
  } else if (points >= 500) {
    tierTitle = "Miembro Plátano";
    tierProgress = (points / 1000) * 100;
    tierHint = `Te faltan ${1000 - points} pts para ser Miembro Cepa`;
  } else {
    tierTitle = "Miembro Platanito";
    tierProgress = (points / 500) * 100;
    tierHint = `Te faltan ${500 - points} pts para ser Miembro Plátano`;
  }

  const user = useStore((s) => s.user);
  const updateUserName = useStore((s) => s.updateUserName);

  const displayName =
    (user && user.name) ||
    (user && user.email ? user.email.split('@')[0] : 'Usuario');
  const displayEmail = (user && user.email) || '';
  const avatarUri = (user && user.picture) || null;

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(displayName);
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);
  const [isEmailVisible, setIsEmailVisible] = useState(false);

  const maskEmail = (email) => {
    if (!email) return '';
    const parts = email.split('@');
    if (parts.length !== 2) return email;
    const name = parts[0];
    if (name.length <= 3) return name + '***@' + parts[1];
    return name.slice(0, 3) + '***@' + parts[1];
  };

  useEffect(() => {
    if (editOpen) {
      setEditName(displayName);
      setEditError('');
    }
  }, [editOpen, displayName]);

  const handleSaveName = async () => {
    if (saving) return;
    setEditError('');
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError('Ingresa un nombre.');
      return;
    }
    if (trimmed === displayName) {
      setEditOpen(false);
      return;
    }
    setSaving(true);
    try {
      const result = await updateUserName(trimmed);
      if (!result.ok) {
        setEditError(result.error || 'No se pudo actualizar.');
        return;
      }
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={19} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Hola {displayName.split(' ')[0]}, {greeting}</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('Config')}
          >
            <Ionicons name="settings-outline" size={19} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── PREMIUM PROFILE HEADER ── */}
        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View style={styles.avatarWrap}>
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatar}
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel={`Avatar de ${displayName}`}
                  alt={`Avatar de ${displayName}`}
                />
              ) : (
                <View style={[styles.avatar, { backgroundColor: colors.surfaceDim || '#eee' }]} />
              )}
              <View style={styles.avatarGlow} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {displayName}
              </Text>
              <View style={styles.emailRow}>
                <Text style={styles.email} numberOfLines={1}>
                  {isEmailVisible ? displayEmail : maskEmail(displayEmail)}
                </Text>
                <TouchableOpacity onPress={() => setIsEmailVisible(!isEmailVisible)} hitSlop={8} style={styles.eyeBtn}>
                  <Ionicons name={isEmailVisible ? "eye-off-outline" : "eye-outline"} size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity
              hitSlop={8}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setEditOpen(true);
              }}
              style={styles.editBtn}
            >
              <Ionicons name="create-outline" size={18} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── GAMIFICACIÓN (TIER DOMINICANO) ── */}
        <View style={styles.tierContainer}>
          <View style={styles.tierHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="trophy" size={20} color="#FFD700" />
              <Text style={styles.tierTitle}>{tierTitle}</Text>
            </View>
            <Text style={styles.tierPoints}>{points} pts</Text>
          </View>
          <View style={styles.tierProgressBg}>
            <View style={[styles.tierProgressFill, { width: `${tierProgress}%` }]} />
          </View>
          <Text style={styles.tierHint}>{tierHint}</Text>
        </View>

        {/* ── ESTADÍSTICAS DE AHORRO ── */}
        <View style={styles.savingsWidget}>
          <View style={styles.savingsIconWrap}>
            <Ionicons name="trending-down-outline" size={20} color={colors.success} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.savingsTitle}>¡Has ahorrado $45.00 este mes!</Text>
            <Text style={styles.savingsSub}>Usando cupones y ofertas especiales</Text>
          </View>
        </View>



        {/* ── MIS TALLAS ── */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabelNoMargin}>Mis Tallas</Text>
          <TouchableOpacity onPress={() => navigation.navigate('MySizes')}>
            <Text style={styles.editLink}>Configurar</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.sizesPreview}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('MySizes')}
        >
          <View style={styles.sizePreviewItem}>
            <Ionicons name="shirt-outline" size={16} color={colors.primary} />
            <Text style={styles.sizePreviewVal}>{userProfile?.sizes?.shirts?.value || 'M'}</Text>
          </View>
          <View style={styles.sizePreviewDivider} />
          <View style={styles.sizePreviewItem}>
            <Ionicons name="browsers-outline" size={16} color={colors.primary} />
            <Text style={styles.sizePreviewVal}>{userProfile?.sizes?.pants?.value || '32'}</Text>
          </View>
          <View style={styles.sizePreviewDivider} />
          <View style={styles.sizePreviewItem}>
            <Ionicons name="footsteps-outline" size={16} color={colors.primary} />
            <Text style={styles.sizePreviewVal}>
              {userProfile?.sizes?.shoes?.value || '10'} {userProfile?.sizes?.shoes?.system || 'US'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
        </TouchableOpacity>

        {/* ── LIBRETA DE DIRECCIONES ── */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Addresses')}
          style={styles.addressBookBtn}
        >
          <View style={styles.addressBookIconWrap}>
            <Ionicons name="map" size={22} color="#fff" />
          </View>
          <View style={styles.addressBookTextCont}>
            <Text style={styles.addressBookTitle}>Libreta de Direcciones</Text>
            <Text style={styles.addressBookSub}>Gestiona tus lugares de entrega</Text>
          </View>
          {addressesCount > 0 && (
            <View style={styles.addressBookBadge}>
              <Text style={styles.addressBookBadgeText}>{addressesCount}</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>Mis pedidos</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusRow}
        >
          {ORDER_STATUSES.map(s => {
            return (
              <StatusChip
                key={s.id}
                icon={s.icon}
                label={s.label}
                onPress={() => navigation.navigate('Orders', { status: s.id })}
              />
            );
          })}
        </ScrollView>

        <Text style={styles.sectionLabel}>Billetera de Beneficios</Text>
        <WalletCards
          couponsCount={3}
          points={1250}
          onCoupons={() => navigation.navigate('Coupons')}
          onPoints={() => { }}
        />

        <Text style={styles.sectionLabel}>Mi actividad</Text>
        <ActivityCards
          favoritesCount={favoritesCount}
          reviewsCount={reviewsCount}
          followedStoresCount={followedStoresCount}
          onFavorites={() => navigation.navigate('Wishlist')}
          onReviews={() => navigation.navigate('MyReviews')}
          onFollowedStores={() => navigation.navigate('FollowedStores')}
        />



        <Text style={styles.sectionLabel}>Soporte rápido</Text>
        <QuickSupport
          onTrack={() => navigation.navigate('Orders', { status: 'shipping' })}
          onIssue={() => navigation.navigate('Support')}
          onChat={() => navigation.navigate('Support')}
        />
      </ScrollView>
      <Modal
        visible={editOpen}
        transparent
        animationType="fade"
        onRequestClose={() => (saving ? null : setEditOpen(false))}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.modalBackdropTouch}
            onPress={() => (saving ? null : setEditOpen(false))}
          />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Editar nombre</Text>
            <Text style={styles.modalHint}>
              Cómo quieres que aparezca tu nombre en la cuenta.
            </Text>
            <View style={styles.modalField}>
              <Ionicons
                name="person-outline"
                size={17}
                color={colors.textMuted}
              />
              <TextInput
                value={editName}
                onChangeText={(v) => {
                  setEditName(v);
                  if (editError) setEditError('');
                }}
                placeholder="Tu nombre"
                placeholderTextColor={colors.textMuted}
                style={styles.modalInput}
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={MAX_TEXT_FIELD}
                editable={!saving}
              />
            </View>
            {editError ? (
              <Text style={styles.modalError}>{editError}</Text>
            ) : null}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnGhost]}
                activeOpacity={0.85}
                onPress={() => setEditOpen(false)}
                disabled={saving}
              >
                <Text style={styles.modalBtnGhostLabel}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  styles.modalBtnPrimary,
                  saving && styles.modalBtnDisabled,
                ]}
                activeOpacity={0.85}
                onPress={handleSaveName}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalBtnPrimaryLabel}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadowSoft,
    shadowOpacity: 1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  headerActions: { flexDirection: 'row', gap: spacing.sm },
  title: { color: colors.text, fontWeight: '600', fontSize: 18, letterSpacing: -0.2 },
  content: { padding: 20 },
  profileCard: {
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.primaryTint,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: colors.primary,
  },
  avatarGlow: {
    position: 'absolute',
    top: -4,
    left: -4,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryGlow,
    zIndex: -1,
  },
  name: { color: colors.text, fontWeight: '700', fontSize: 17, letterSpacing: -0.2 },
  emailRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  email: { color: colors.textMuted, fontSize: 13, fontWeight: '500' },
  eyeBtn: { paddingHorizontal: 6 },
  sectionLabel: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 15,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    letterSpacing: -0.1,
  },
  statusRow: { paddingVertical: 4, paddingRight: spacing.sm },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
    gap: 6,
  },
  statusIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusLabel: { color: colors.text, fontWeight: '600', fontSize: 13 },
  sectionHint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: -spacing.sm,
    marginBottom: spacing.md,
    fontWeight: '500',
  },
  reviewsRow: { marginTop: spacing.lg },
  reviewsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadowSoft,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  reviewsIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewsTitle: { color: colors.text, fontWeight: '600', fontSize: 14, letterSpacing: -0.1 },
  reviewsSub: { color: colors.textMuted, fontSize: 12, marginTop: 3, fontWeight: '500' },
  editBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primaryEdge,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalBackdropTouch: { ...StyleSheet.absoluteFillObject },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.sm,
    shadowColor: colors.shadow,
    shadowOpacity: 0.15,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  },
  modalTitle: { color: colors.text, fontWeight: '700', fontSize: 18, letterSpacing: -0.2 },
  modalHint: { color: colors.textMuted, fontSize: 13, fontWeight: '500' },
  modalField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceDim,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  modalInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 12,
  },
  modalError: { color: colors.dangerStrong, fontSize: 12, fontWeight: '600' },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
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
  modalBtnDisabled: { opacity: 0.6 },

  tierContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: radius.card,
    padding: spacing.lg,
    marginTop: spacing.lg,
  },
  tierHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  tierTitle: { color: '#FFD700', fontWeight: '800', fontSize: 16, letterSpacing: -0.2 },
  tierPoints: { color: '#fff', fontWeight: '600', fontSize: 14 },
  tierProgressBg: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden',
    marginVertical: spacing.xs,
  },
  tierProgressFill: {
    height: '100%',
    backgroundColor: '#FFD700',
    borderRadius: 3,
  },
  tierHint: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4, fontWeight: '500' },

  savingsWidget: {
    flexDirection: 'row',
    backgroundColor: colors.successSoft,
    padding: spacing.md,
    borderRadius: radius.card,
    marginTop: spacing.md,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.successEdge,
  },
  savingsIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadowSoft,
    shadowOpacity: 1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  savingsTitle: { color: colors.successStrong, fontWeight: '700', fontSize: 14, letterSpacing: -0.2 },
  savingsSub: { color: colors.successStrong, fontSize: 12, opacity: 0.8, marginTop: 2, fontWeight: '500' },



  sizesScroll: { gap: spacing.sm, paddingVertical: 4 },
  sizeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  sizeLabel: { color: colors.textMuted, fontSize: 13, fontWeight: '500' },
  sizeValue: { color: colors.primary, fontSize: 14, fontWeight: '700' },

  brandsScroll: { gap: spacing.md, paddingVertical: 4 },
  brandAvatarWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: colors.primarySoft,
    padding: 2,
  },
  brandAvatar: { width: '100%', height: '100%', borderRadius: 30, backgroundColor: colors.surfaceDim },

  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionLabelNoMargin: { color: colors.text, fontWeight: '600', fontSize: 15, letterSpacing: -0.1 },
  editLink: { color: colors.primary, fontSize: 13, fontWeight: '700' },

  sizesPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  sizePreviewItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sizePreviewVal: { fontSize: 14, fontWeight: '700', color: colors.text },
  sizePreviewDivider: { width: 1, height: 16, backgroundColor: colors.border },

  addressBookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.card,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadowSoft,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  addressBookIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  addressBookTextCont: { flex: 1 },
  addressBookTitle: { color: colors.text, fontWeight: '700', fontSize: 15, letterSpacing: -0.1 },
  addressBookSub: { color: colors.textMuted, fontSize: 12, marginTop: 2, fontWeight: '500' },
  addressBookBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    minWidth: 26,
    alignItems: 'center',
  },
  addressBookBadgeText: { color: colors.primary, fontWeight: '800', fontSize: 12 },
});

export default AccountScreen;
