import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useToast } from '../components/Toast';

const TIERS = [
  { key: 'Bronce', min: 0, multiplier: '1x pts' },
  { key: 'Plata', min: 500, multiplier: '1.2x pts' },
  { key: 'Oro', min: 2000, multiplier: '1.5x pts' },
  { key: 'Platino', min: 5000, multiplier: '2x pts' },
];

const resolveTierInfo = (points) => {
  let current = TIERS[0];
  let next = TIERS[1];
  for (let i = 0; i < TIERS.length; i += 1) {
    if (points >= TIERS[i].min) {
      current = TIERS[i];
      next = TIERS[i + 1] || null;
    }
  }
  return { current, next };
};

const maskEmail = (email = '') => {
  const str = String(email || '').trim();
  const at = str.indexOf('@');
  if (at <= 1) return str;
  const local = str.slice(0, at);
  const domain = str.slice(at + 1);
  return `${local.slice(0, 2)}***@${domain}`;
};

const getInitials = (name = '') => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const AccountScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const user = useStore((s) => s.user);
  const userPoints = useStore((s) => s.userPoints);
  const userProfile = useStore((s) => s.userProfile);
  const followedStores = useStore((s) => s.followedStores);
  const orders = useStore((s) => s.orders);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const recentlyViewed = useStore((s) => s.recentlyViewed);
  const address = useStore((s) => s.address);
  const hasUnreadNotifications = useStore((s) => s.hasUnreadNotifications);

  const subscribeProfile = useStore((s) => s.subscribeProfile);
  const unsubscribeProfile = useStore((s) => s.unsubscribeProfile);
  const subscribeAddresses = useStore((s) => s.subscribeAddresses);
  const unsubscribeAddresses = useStore((s) => s.unsubscribeAddresses);
  const subscribeOrders = useStore((s) => s.subscribeOrders);
  const updateUserName = useStore((s) => s.updateUserName);

  const [benefitsOpen, setBenefitsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    subscribeProfile();
    subscribeAddresses();
    subscribeOrders();
    return () => {
      unsubscribeProfile();
      unsubscribeAddresses();
    };
  }, [subscribeProfile, unsubscribeProfile, subscribeAddresses, unsubscribeAddresses, subscribeOrders]);

  const points = Math.max(0, Number(userPoints || 0));
  const { current: currentTier, next: nextTier } = resolveTierInfo(points);
  const tierName = currentTier.key;
  const saldoRd = Math.floor(points / 5);
  const progressPct = Math.min(100, Math.round((points / 5000) * 100));
  const remainingPts = nextTier ? Math.max(0, nextTier.min - points) : 0;

  const { totalSaved, freeShippingCount, activeCount } = useMemo(() => {
    let saved = 0;
    let free = 0;
    let active = 0;
    for (const o of orders) {
      saved += Number(o.discount || 0);
      if (Number(o.shippingCost ?? o.shippingFee ?? 0) === 0) free += 1;
      const st = String(o.status || '').toLowerCase();
      if (
        st !== 'delivered' &&
        st !== 'entregado' &&
        st !== 'completed' &&
        st !== 'completado' &&
        st !== 'cancelled' &&
        st !== 'cancelado' &&
        st !== 'returned' &&
        st !== 'devuelto'
      ) {
        active += 1;
      }
    }
    return { totalSaved: saved, freeShippingCount: free, activeCount: active };
  }, [orders]);

  const displayName = user?.displayName || user?.name || 'Tu cuenta Schopy';
  const avatarUri = user?.photoURL || user?.picture || null;
  const subIdentity =
    [maskEmail(user?.email), address?.city].filter(Boolean).join(' · ') ||
    'Completa tu perfil · República Dominicana';

  const openEditModal = useCallback(() => {
    setDraftName(user?.displayName || user?.name || '');
    setEditOpen(true);
  }, [user]);

  const handleSaveName = useCallback(async () => {
    const clean = draftName.trim();
    if (clean.length < 2) {
      showToast('Ingresa al menos 2 caracteres', 'error');
      return;
    }
    setSavingName(true);
    try {
      const res = await updateUserName?.(clean);
      if (res === false || res?.ok === false) {
        showToast(res?.error || 'No se pudo actualizar el nombre', 'error');
      } else {
        showToast('Nombre actualizado', 'success');
        setEditOpen(false);
      }
    } catch {
      showToast('Error al actualizar el nombre', 'error');
    } finally {
      setSavingName(false);
    }
  }, [draftName, updateUserName, showToast]);

  const quickActions = useMemo(
    () => [
      {
        id: 'orders',
        title: 'Mis pedidos',
        meta: activeCount > 0 ? `${activeCount} en ruta RD` : `${orders.length} pedidos`,
        metaColor: colors.primary,
        icon: 'car-outline',
        iconBg: colors.primarySoft,
        iconColor: colors.primary,
        route: 'Orders',
      },
      {
        id: 'wishlist',
        title: 'Favoritos',
        meta: `${wishlistIds.length} guardados`,
        metaColor: colors.textMuted,
        icon: 'heart',
        iconBg: colors.dangerSoft,
        iconColor: colors.danger,
        route: 'Wishlist',
      },
      {
        id: 'coupons',
        title: 'Cupones',
        meta: 'Disponibles',
        metaColor: colors.textMuted,
        icon: 'ticket-outline',
        iconBg: colors.warningSoft,
        iconColor: colors.warning,
        route: 'Coupons',
      },
      {
        id: 'stores',
        title: 'Tiendas',
        meta: `${followedStores.length} seguidas`,
        metaColor: colors.textMuted,
        icon: 'storefront-outline',
        iconBg: colors.successSoft,
        iconColor: colors.success,
        route: 'FollowedStores',
      },
      {
        id: 'recent',
        title: 'Historial',
        meta: `${recentlyViewed.length} vistos`,
        metaColor: colors.textMuted,
        icon: 'time-outline',
        iconBg: colors.surfaceDim,
        iconColor: colors.textSecondary,
        route: 'RecentlyViewed',
      },
      {
        id: 'returns',
        title: 'Devoluciones',
        meta: 'Garantía 30d',
        metaColor: colors.textMuted,
        icon: 'return-down-back-outline',
        iconBg: colors.surfaceDim,
        iconColor: colors.textSecondary,
        route: 'ReturnRequestScreen',
      },
    ],
    [activeCount, orders.length, wishlistIds.length, followedStores.length, recentlyViewed.length, colors]
  );

  const sizeSummary = useMemo(() => {
    const s = userProfile?.sizes;
    if (!s) return 'Calzado y ropa';
    const parts = [
      s.shirts?.value ? `Ropa ${s.shirts.value}` : null,
      s.shoes?.value ? `Calzado ${s.shoes.value}` : null,
    ].filter(Boolean);
    return parts.join(' · ') || 'Calzado y ropa';
  }, [userProfile]);

  const tools = useMemo(
    () => [
      {
        id: 'config',
        title: 'Configuración',
        sub: 'Direcciones, métodos de pago y sesión',
        subColor: colors.textMuted,
        icon: 'settings-outline',
        iconBg: colors.primarySoft,
        iconColor: colors.primary,
        route: 'Config',
      },
      {
        id: 'sizes',
        title: 'Mis tallas (RD)',
        sub: sizeSummary,
        subColor: colors.textMuted,
        icon: 'shirt-outline',
        iconBg: colors.surfaceDim,
        iconColor: colors.textSecondary,
        route: 'MySizes',
      },
      {
        id: 'reviews',
        title: 'Mis reseñas',
        sub: 'Opiniones y calificaciones',
        subColor: colors.primary,
        icon: 'chatbox-ellipses-outline',
        iconBg: colors.surfaceDim,
        iconColor: colors.textSecondary,
        route: 'MyReviews',
      },
    ],
    [sizeSummary, colors]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header limpio sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Mi perfil</Text>
          <Text style={styles.headerSub}>Accesos rápidos y actividad</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.helpPill}
            onPress={() => navigation.navigate('Support')}
            activeOpacity={0.8}
            accessibilityLabel="Centro de ayuda"
          >
            <Ionicons name="help-circle-outline" size={16} color={colors.primaryDark} />
            <Text style={styles.helpPillText}>Ayuda</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.8}
            accessibilityLabel="Notificaciones"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            {hasUnreadNotifications && <View style={styles.notifDot} />}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 92 },
        ]}
      >
        {/* Identidad + Schopy Club */}
        <View style={styles.profileCard}>
          <View style={styles.identityRow}>
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={styles.avatarImg}
                alt={`Foto de perfil de ${displayName}`}
                accessibilityLabel={`Foto de perfil de ${displayName}`}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{getInitials(displayName)}</Text>
              </View>
            )}

            <View style={styles.identityInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.displayName} numberOfLines={1}>
                  {displayName}
                </Text>
                <TouchableOpacity
                  onPress={openEditModal}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel="Editar nombre"
                >
                  <Ionicons name="create-outline" size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.subIdentity} numberOfLines={1}>
                {subIdentity}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.gearBtn}
              onPress={() => navigation.navigate('Config')}
              activeOpacity={0.8}
              accessibilityLabel="Abrir configuración"
            >
              <Ionicons name="settings-outline" size={19} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Schopy Club Pass */}
          <View style={styles.clubBox}>
            <View style={styles.clubTopRow}>
              <View style={styles.clubLeftGroup}>
                <View style={styles.clubBadgeCircle}>
                  <Ionicons name="ribbon" size={17} color={colors.gold} />
                </View>
                <View>
                  <Text style={styles.clubTitle}>{`Schopy Club · ${tierName}`}</Text>
                  <Text style={styles.clubSub}>Miembro Schopy Club</Text>
                </View>
              </View>

              <View style={styles.pointsRight}>
                <Text style={styles.pointsText}>
                  {`${points.toLocaleString('en-US')} pts`}
                </Text>
                <Text style={styles.saldoText}>
                  {`≈ RD$ ${saldoRd.toLocaleString('en-US')} saldo`}
                </Text>
              </View>
            </View>

            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
              </View>

              <View style={styles.milestonesRow}>
                {TIERS.map((t, idx) => {
                  const isCurrent = t.key === tierName;
                  return (
                    <Text
                      key={t.key}
                      style={[
                        styles.milestoneLabel,
                        idx === 0 && styles.milestoneLeft,
                        idx === TIERS.length - 1 && styles.milestoneRight,
                        isCurrent && styles.milestoneActive,
                      ]}
                    >
                      {t.key}
                    </Text>
                  );
                })}
              </View>

              <Text style={styles.nextTierHint}>
                {nextTier
                  ? `Faltan ${remainingPts.toLocaleString('en-US')} pts para ${nextTier.key}${nextTier.key === 'Platino' ? ' (envío gratis sin mínimo)' : ''}`
                  : 'Nivel máximo alcanzado · Envío gratis sin mínimo'}
              </Text>
            </View>

            {/* 3-Column Club Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Ahorrado</Text>
                <Text style={styles.statValue} numberOfLines={1}>
                  {`RD$ ${totalSaved.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
                </Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Envíos gratis</Text>
                <Text style={[styles.statValue, { color: colors.success }]} numberOfLines={1}>
                  {`${freeShippingCount} pedidos`}
                </Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Acumulas</Text>
                <Text style={[styles.statValue, { color: colors.primary }]} numberOfLines={1}>
                  {currentTier.multiplier}
                </Text>
              </View>
            </View>

            {/* Action Pills */}
            <View style={styles.clubActionsRow}>
              <TouchableOpacity
                style={styles.redeemBtn}
                onPress={() => navigation.navigate('PointsRedeem')}
                activeOpacity={0.85}
              >
                <Ionicons name="gift-outline" size={15} color="#FFFFFF" />
                <Text style={styles.redeemBtnText}>Canjear pts</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.benefitsBtn}
                onPress={() => setBenefitsOpen((prev) => !prev)}
                activeOpacity={0.8}
              >
                <Ionicons name="flash-outline" size={15} color={colors.primary} />
                <Text style={styles.benefitsBtnText}>{`Beneficios ${tierName}`}</Text>
              </TouchableOpacity>
            </View>

            {benefitsOpen && (
              <View style={styles.benefitsDrawer}>
                <View style={styles.benefitRow}>
                  <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                  <Text style={styles.benefitLine}>
                    Envío gratis Caribe Express desde RD$ 990
                  </Text>
                </View>
                <View style={styles.benefitRow}>
                  <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                  <Text style={styles.benefitLine}>
                    Acceso 2h antes a Ofertas Relámpago
                  </Text>
                </View>
                <View style={styles.benefitRow}>
                  <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                  <Text style={styles.benefitLine}>
                    Soporte prioritario y devolución sin costo
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Accesos Rápidos (2 columnas horizontales) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Accesos rápidos</Text>
          <Text style={styles.sectionMeta}>Tu actividad</Text>
        </View>

        <View style={styles.quickGrid}>
          {quickActions.map((qa) => (
            <TouchableOpacity
              key={qa.id}
              style={styles.quickCard}
              onPress={() => navigation.navigate(qa.route)}
              activeOpacity={0.85}
            >
              <View style={[styles.quickIconCircle, { backgroundColor: qa.iconBg }]}>
                <Ionicons name={qa.icon} size={19} color={qa.iconColor} />
              </View>
              <View style={styles.quickTextCol}>
                <Text style={styles.quickTitle} numberOfLines={1}>
                  {qa.title}
                </Text>
                <Text style={[styles.quickMeta, { color: qa.metaColor }]} numberOfLines={1}>
                  {qa.meta}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Herramientas y Configuración */}
        <View style={styles.toolsCard}>
          {tools.map((tool, index) => (
            <TouchableOpacity
              key={tool.id}
              style={[styles.toolRow, index > 0 && styles.toolRowDivider]}
              onPress={() => navigation.navigate(tool.route)}
              activeOpacity={0.8}
            >
              <View style={[styles.toolIconCircle, { backgroundColor: tool.iconBg }]}>
                <Ionicons name={tool.icon} size={18} color={tool.iconColor} />
              </View>
              <View style={styles.toolTextCol}>
                <Text style={styles.toolTitle}>{tool.title}</Text>
                <Text style={[styles.toolSub, { color: tool.subColor }]} numberOfLines={1}>
                  {tool.sub}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Modal edición de nombre */}
      <Modal
        transparent
        animationType="fade"
        visible={editOpen}
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Editar nombre visible</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="Tu nombre"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
              maxLength={60}
              autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditOpen(false)}
                disabled={savingName}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveName}
                disabled={savingName}
              >
                {savingName ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveText}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
      paddingTop: 10,
      paddingBottom: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      gap: 12,
    },
    headerLeft: {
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
      fontSize: 12.5,
      marginTop: 2,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    helpPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      minHeight: 38,
    },
    helpPillText: {
      color: colors.primaryDark,
      fontSize: 12.5,
      fontWeight: '700',
    },
    notifBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    notifDot: {
      position: 'absolute',
      top: 10,
      right: 11,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingTop: 14,
      gap: 14,
    },
    profileCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 14,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    },
    identityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatarImg: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.surfaceDim,
    },
    avatarFallback: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitials: {
      color: colors.primaryDark,
      fontSize: 18,
      fontWeight: '800',
    },
    identityInfo: {
      flex: 1,
      gap: 3,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    displayName: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      flexShrink: 1,
    },
    subIdentity: {
      color: colors.textMuted,
      fontSize: 12,
    },
    gearBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },

    clubBox: {
      backgroundColor: colors.primaryTint,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.md,
      padding: 14,
      gap: 10,
    },
    clubTopRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 8,
    },
    clubLeftGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    clubBadgeCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.warningSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    clubTitle: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    clubSub: {
      color: colors.textMuted,
      fontSize: 11,
      marginTop: 1,
    },
    pointsRight: {
      alignItems: 'flex-end',
    },
    pointsText: {
      color: colors.primary,
      fontSize: 15,
      fontWeight: '800',
    },
    saldoText: {
      color: colors.success,
      fontSize: 11,
      fontWeight: '600',
    },
    progressWrap: {
      gap: 6,
      paddingTop: 2,
    },
    progressTrack: {
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primarySoft,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 4,
      backgroundColor: colors.primary,
    },
    milestonesRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    milestoneLabel: {
      color: colors.textMuted,
      fontSize: 11,
      fontWeight: '600',
      textAlign: 'center',
    },
    milestoneLeft: {
      textAlign: 'left',
    },
    milestoneRight: {
      textAlign: 'right',
    },
    milestoneActive: {
      color: colors.primary,
      fontWeight: '700',
    },
    nextTierHint: {
      color: colors.textSecondary,
      fontSize: 11.5,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 6,
      borderTopWidth: 1,
      borderTopColor: colors.primaryEdge,
      paddingTop: 10,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.borderLight,
      paddingHorizontal: 8,
      paddingVertical: 6,
      gap: 2,
    },
    statLabel: {
      color: colors.textMuted,
      fontSize: 10.5,
    },
    statValue: {
      color: colors.text,
      fontSize: 12.5,
      fontWeight: '700',
    },
    clubActionsRow: {
      flexDirection: 'row',
      gap: 8,
      paddingTop: 2,
    },
    redeemBtn: {
      flex: 1,
      flexDirection: 'row',
      gap: 5,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },
    redeemBtnText: {
      color: '#FFFFFF',
      fontSize: 12.5,
      fontWeight: '700',
    },
    benefitsBtn: {
      flex: 1,
      flexDirection: 'row',
      gap: 5,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },
    benefitsBtnText: {
      color: colors.primary,
      fontSize: 12.5,
      fontWeight: '700',
    },
    benefitsDrawer: {
      borderTopWidth: 1,
      borderTopColor: colors.primaryEdge,
      paddingTop: 8,
      gap: 6,
    },
    benefitRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    benefitLine: {
      flex: 1,
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 16,
    },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 2,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    sectionMeta: {
      color: colors.textMuted,
      fontSize: 12,
    },
    quickGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 10,
    },
    quickCard: {
      width: '48.5%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.borderLight,
      paddingHorizontal: 10,
      paddingVertical: 14,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    quickIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickTextCol: {
      flex: 1,
      gap: 2,
    },
    quickTitle: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    quickMeta: {
      fontSize: 11.5,
      fontWeight: '600',
    },

    toolsCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      overflow: 'hidden',
    },
    toolRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    toolRowDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    toolIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    toolTextCol: {
      flex: 1,
      gap: 2,
    },
    toolTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    toolSub: {
      fontSize: 12,
      fontWeight: '500',
    },

    modalOverlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      padding: 20,
    },
    modalCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 20,
      gap: 14,
    },
    modalTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '700',
    },
    modalInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      backgroundColor: colors.surfaceDim,
      paddingHorizontal: 14,
      minHeight: 44,
      color: colors.text,
      fontSize: 14.5,
    },
    modalBtns: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
    },
    modalCancelBtn: {
      paddingHorizontal: 16,
      minHeight: 40,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalCancelText: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '600',
    },
    modalSaveBtn: {
      paddingHorizontal: 20,
      minHeight: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalSaveText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },
  });

export default AccountScreen;
