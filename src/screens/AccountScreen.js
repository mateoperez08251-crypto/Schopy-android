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
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { layout, radius } from '../theme/spacing';
import { useToast } from '../components/Toast';

const TIERS = [
  { key: 'Bronce', min: 0, shortMin: '0', multiplier: '1x pts' },
  { key: 'Plata', min: 500, shortMin: '500', multiplier: '1.2x pts' },
  { key: 'Oro', min: 2000, shortMin: '2k', multiplier: '1.5x pts' },
  { key: 'Platino', min: 5000, shortMin: '5k', multiplier: '2x pts' },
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

const computeTierProgressPct = (points) => {
  if (points <= 0) return 0;
  if (points >= 5000) return 100;
  if (points < 500) return (points / 500) * 33.33;
  if (points < 2000) return 33.33 + ((points - 500) / 1500) * 33.33;
  return 66.66 + ((points - 2000) / 3000) * 33.34;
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

  const updateUserName = useStore((s) => s.updateUserName);

  const [benefitsOpen, setBenefitsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [nameError, setNameError] = useState('');
  const [savingName, setSavingName] = useState(false);

  const points = Math.max(0, Number(userPoints || 0));
  const { current: currentTier, next: nextTier } = resolveTierInfo(points);
  const tierName = currentTier.key;
  const saldoRd = Math.floor(points / 5);
  const progressPct = computeTierProgressPct(points);
  const remainingPts = nextTier ? Math.max(0, nextTier.min - points) : 0;

  const accentText = colors.primaryAccent || colors.primary;
  const accentStrong = colors.primaryAccent || colors.primaryDark;
  const onPrimaryColor = colors.onPrimary || '#FFFFFF';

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
    setNameError('');
    setEditOpen(true);
  }, [user]);

  const handleSaveName = useCallback(async () => {
    const clean = draftName.trim();
    if (clean.length < 2) {
      setNameError('Ingresa al menos 2 caracteres.');
      return;
    }
    setNameError('');
    setSavingName(true);
    try {
      const res = await updateUserName?.(clean);
      if (res === false || res?.ok === false) {
        setNameError(res?.error || 'No se pudo actualizar el nombre.');
      } else {
        showToast('Nombre actualizado', 'success');
        setEditOpen(false);
      }
    } catch {
      setNameError('Error al actualizar el nombre. Intenta de nuevo.');
    } finally {
      setSavingName(false);
    }
  }, [draftName, updateUserName, showToast]);

  const quickActionRows = useMemo(() => {
    const list = [
      {
        id: 'orders',
        title: 'Mis pedidos',
        meta:
          activeCount > 0
            ? `${activeCount} en ruta RD`
            : `${orders.length} pedido${orders.length === 1 ? '' : 's'}`,
        highlight: activeCount > 0,
        icon: 'car-outline',
        route: 'Orders',
      },
      {
        id: 'wishlist',
        title: 'Favoritos',
        meta: `${wishlistIds.length} guardado${wishlistIds.length === 1 ? '' : 's'}`,
        highlight: false,
        icon: 'heart-outline',
        route: 'Wishlist',
      },
      {
        id: 'coupons',
        title: 'Cupones',
        meta: 'Disponibles',
        highlight: false,
        icon: 'ticket-outline',
        route: 'Coupons',
      },
      {
        id: 'stores',
        title: 'Tiendas',
        meta: `${followedStores.length} seguida${followedStores.length === 1 ? '' : 's'}`,
        highlight: false,
        icon: 'storefront-outline',
        route: 'FollowedStores',
      },
      {
        id: 'recent',
        title: 'Historial',
        meta: `${recentlyViewed.length} visto${recentlyViewed.length === 1 ? '' : 's'}`,
        highlight: false,
        icon: 'time-outline',
        route: 'RecentlyViewed',
      },
      {
        id: 'returns',
        title: 'Devoluciones',
        meta: 'Garantía 30d',
        highlight: false,
        icon: 'return-down-back-outline',
        route: 'ReturnRequestScreen',
      },
    ];
    return [list.slice(0, 2), list.slice(2, 4), list.slice(4, 6)];
  }, [activeCount, orders.length, wishlistIds.length, followedStores.length, recentlyViewed.length]);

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
        icon: 'settings-outline',
        route: 'Config',
      },
      {
        id: 'sizes',
        title: 'Mis tallas (RD)',
        sub: sizeSummary,
        icon: 'shirt-outline',
        route: 'MySizes',
      },
      {
        id: 'reviews',
        title: 'Mis reseñas',
        sub: 'Opiniones y calificaciones',
        icon: 'chatbox-ellipses-outline',
        route: 'MyReviews',
      },
    ],
    [sizeSummary]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header sereno sin logo ni texto repetido */}
      <View style={styles.header}>
        <Text style={styles.headerTitle} accessibilityRole="header">
          Mi perfil
        </Text>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.helpPill}
            onPress={() => navigation.navigate('Support')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Centro de ayuda"
          >
            <Ionicons
              name="help-circle-outline"
              size={17}
              color={accentStrong}
              importantForAccessibility="no"
            />
            <Text style={[styles.helpPillText, { color: accentStrong }]}>Ayuda</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.8}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            accessibilityRole="button"
            accessibilityLabel={
              hasUnreadNotifications
                ? 'Notificaciones, tienes avisos sin leer'
                : 'Notificaciones'
            }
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
          { paddingBottom: Math.max(insets.bottom, 16) + (layout.bottomNavHeight || 76) + 20 },
        ]}
      >
        {/* Identidad abierta directamente sobre el lienzo */}
        <View style={styles.identitySection}>
          {avatarUri ? (
            <Image
              source={{ uri: avatarUri }}
              alt={`Foto de perfil de ${displayName}`}
              accessibilityLabel={`Foto de perfil de ${displayName}`}
              style={styles.avatarImg}
              accessible={true}
              accessibilityRole="image"
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={[styles.avatarInitials, { color: accentStrong }]}>
                {getInitials(displayName)}
              </Text>
            </View>
          )}

          <View style={styles.identityInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.displayName} numberOfLines={1}>
                {displayName}
              </Text>
              <TouchableOpacity
                style={styles.editNameBtn}
                onPress={openEditModal}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Editar nombre visible"
              >
                <Ionicons name="create-outline" size={18} color={accentText} />
              </TouchableOpacity>
            </View>
            <Text style={styles.subIdentity} numberOfLines={1}>
              {subIdentity}
            </Text>
          </View>
        </View>

        {/* Bloque compacto Schopy Club integrado al fondo (sin cuadro encerrado) */}
        <View style={styles.clubSection}>
          <View style={styles.clubTopRow}>
            <View style={styles.clubSummaryCol}>
              <View style={styles.pointsHeroRow}>
                <Text style={styles.pointsHeroValue}>
                  {points.toLocaleString('en-US')}
                </Text>
                <Text style={[styles.pointsHeroUnit, { color: accentText }]}>pts</Text>
                <Text style={styles.clubTierText} numberOfLines={1}>
                  {`· Club ${tierName}`}
                </Text>
              </View>
              <Text style={styles.clubSummarySub} numberOfLines={1}>
                {`≈ RD$ ${saldoRd.toLocaleString('en-US')} saldo · ${
                  nextTier
                    ? `Faltan ${remainingPts.toLocaleString('en-US')} pts para ${nextTier.key}`
                    : 'Nivel máximo Platino'
                }`}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.redeemBtn}
              onPress={() => navigation.navigate('PointsRedeem')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Canjear puntos"
            >
              <Ionicons
                name="gift-outline"
                size={15}
                color={onPrimaryColor}
                importantForAccessibility="no"
              />
              <Text style={styles.redeemBtnText}>Canjear</Text>
            </TouchableOpacity>
          </View>

          {/* Barra delgada calibrada a tramos reales (0 -> 500 -> 2k -> 5k) */}
          <View style={styles.progressWrap}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
              <View style={[styles.trackTick, { left: '33.33%' }]} />
              <View style={[styles.trackTick, { left: '66.66%' }]} />
            </View>

            <View style={styles.milestonesRow}>
              {TIERS.map((t, idx) => {
                const isCurrent = t.key === tierName;
                const colStyle =
                  idx === 0
                    ? styles.milestoneColStart
                    : idx === 1
                    ? styles.milestoneColSecond
                    : idx === 2
                    ? styles.milestoneColThird
                    : styles.milestoneColEnd;
                return (
                  <View key={t.key} style={colStyle}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.milestoneLabel,
                        isCurrent && { color: accentText, fontWeight: '700' },
                      ]}
                    >
                      {t.min > 0 ? `${t.key} ${t.shortMin}` : t.key}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Fila abierta compacta de métricas + toggle Niveles */}
          <View style={styles.statsStrip}>
            <View style={styles.statsGroup}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel} numberOfLines={1}>
                  Ahorrado
                </Text>
                <Text
                  style={styles.statValue}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {`RD$ ${totalSaved.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
                </Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <Text style={styles.statLabel} numberOfLines={1}>
                  Envíos
                </Text>
                <Text
                  style={[styles.statValue, { color: colors.success }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {`${freeShippingCount} gratis`}
                </Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <Text style={styles.statLabel} numberOfLines={1}>
                  Acumulas
                </Text>
                <Text
                  style={[styles.statValue, { color: accentText }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {currentTier.multiplier}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.benefitsToggle}
              onPress={() => setBenefitsOpen((prev) => !prev)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityState={{ expanded: benefitsOpen }}
              accessibilityLabel={benefitsOpen ? 'Ocultar niveles del club' : 'Ver niveles del club'}
            >
              <Text style={[styles.benefitsToggleText, { color: accentStrong }]}>
                Niveles
              </Text>
              <Ionicons
                name={benefitsOpen ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={accentStrong}
                importantForAccessibility="no"
              />
            </TouchableOpacity>
          </View>

          {benefitsOpen && (
            <View style={styles.benefitsDrawer}>
              {TIERS.map((t) => {
                const active = t.key === tierName;
                return (
                  <View key={t.key} style={styles.benefitRow}>
                    <Text
                      style={[
                        styles.benefitTierName,
                        active && { color: accentText, fontWeight: '700' },
                      ]}
                    >
                      {`${t.key} (${t.min.toLocaleString('en-US')}+ pts)`}
                    </Text>
                    <Text style={styles.benefitLine}>
                      {t.key === 'Platino'
                        ? `${t.multiplier} · Envío gratis sin mínimo`
                        : t.multiplier}
                    </Text>
                  </View>
                );
              })}
              <Text style={styles.benefitFootnote}>
                Equivalencia de canje: 5 pts = RD$ 1
              </Text>
            </View>
          )}
        </View>

        {/* Accesos Rápidos (tiles sobrios en pares iguales sin círculos arcoíris) */}
        <Text style={styles.sectionTitle}>Accesos rápidos</Text>

        <View style={styles.quickGridWrap}>
          {quickActionRows.map((pair, rowIdx) => (
            <View key={rowIdx} style={styles.quickRow}>
              {pair.map((qa) => (
                <TouchableOpacity
                  key={qa.id}
                  style={styles.quickTile}
                  onPress={() => navigation.navigate(qa.route)}
                  activeOpacity={0.82}
                  accessibilityRole="button"
                  accessibilityLabel={`${qa.title}: ${qa.meta}`}
                >
                  <Ionicons
                    name={qa.icon}
                    size={20}
                    color={qa.highlight ? accentText : colors.textSecondary}
                    importantForAccessibility="no"
                  />
                  <View style={styles.quickTextCol}>
                    <Text style={styles.quickTitle} numberOfLines={1}>
                      {qa.title}
                    </Text>
                    <Text
                      style={[styles.quickMeta, qa.highlight && { color: accentText }]}
                      numberOfLines={1}
                    >
                      {qa.meta}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>

        {/* Cuenta y herramientas */}
        <Text style={styles.sectionTitle}>Cuenta y herramientas</Text>

        <View style={styles.toolsList}>
          {tools.map((tool, index) => (
            <TouchableOpacity
              key={tool.id}
              style={[styles.toolRow, index > 0 && styles.toolRowDivider]}
              onPress={() => navigation.navigate(tool.route)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${tool.title}: ${tool.sub}`}
            >
              <Ionicons
                name={tool.icon}
                size={20}
                color={colors.textSecondary}
                importantForAccessibility="no"
              />
              <View style={styles.toolTextCol}>
                <Text style={styles.toolTitle}>{tool.title}</Text>
                <Text style={styles.toolSub} numberOfLines={1}>
                  {tool.sub}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={17}
                color={colors.textMuted}
                importantForAccessibility="no"
              />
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
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Editar nombre visible</Text>

            <View style={styles.modalFieldGroup}>
              <View style={styles.modalLabelRow}>
                <Text style={styles.modalInputLabel}>Nombre visible</Text>
                <Text style={styles.modalCounter}>
                  {`${draftName.trim().length}/60`}
                </Text>
              </View>
              <TextInput
                value={draftName}
                onChangeText={(txt) => {
                  setDraftName(txt);
                  if (nameError) setNameError('');
                }}
                placeholder="Tu nombre"
                placeholderTextColor={colors.textMuted}
                style={[styles.modalInput, nameError ? styles.modalInputError : null]}
                maxLength={60}
                autoFocus
                accessibilityLabel="Nombre visible"
              />
              {nameError ? <Text style={styles.modalErrorText}>{nameError}</Text> : null}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditOpen(false)}
                disabled={savingName}
                accessibilityRole="button"
                accessibilityState={{ disabled: savingName }}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveName}
                disabled={savingName}
                accessibilityRole="button"
                accessibilityState={{ disabled: savingName }}
              >
                {savingName ? (
                  <ActivityIndicator size="small" color={onPrimaryColor} />
                ) : (
                  <Text style={styles.modalSaveText}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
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
      paddingBottom: 10,
      backgroundColor: colors.background,
      gap: 12,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    helpPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      minHeight: 44,
    },
    helpPillText: {
      fontSize: 13,
      fontWeight: '700',
    },
    notifBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceDim,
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
      paddingTop: 8,
      gap: 14,
    },

    /* Identidad abierta sobre el lienzo */
    identitySection: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 4,
    },
    avatarImg: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: colors.surfaceDim,
    },
    avatarFallback: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitials: {
      fontSize: 18,
      fontWeight: '800',
    },
    identityInfo: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    displayName: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
      letterSpacing: -0.2,
      flexShrink: 1,
    },
    editNameBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    subIdentity: {
      color: colors.textMuted,
      fontSize: 13,
    },

    /* Bloque compacto Schopy Club integrado al fondo */
    clubSection: {
      backgroundColor: 'transparent',
      borderWidth: 0,
      borderRadius: 0,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.borderLight,
      paddingVertical: 12,
      gap: 10,
    },
    clubTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    clubSummaryCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    pointsHeroRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      flexWrap: 'wrap',
      gap: 5,
    },
    pointsHeroValue: {
      color: colors.text,
      fontSize: 24,
      fontWeight: '800',
      letterSpacing: -0.6,
      fontVariant: ['tabular-nums'],
    },
    pointsHeroUnit: {
      fontSize: 13,
      fontWeight: '700',
    },
    clubTierText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
    },
    clubSummarySub: {
      color: colors.textMuted,
      fontSize: 12,
      fontVariant: ['tabular-nums'],
    },
    redeemBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 44,
      paddingHorizontal: 14,
    },
    redeemBtnText: {
      color: colors.onPrimary || '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
    progressWrap: {
      gap: 5,
    },
    progressTrack: {
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.border,
      overflow: 'hidden',
      position: 'relative',
    },
    progressFill: {
      height: '100%',
      borderRadius: 3,
      backgroundColor: colors.primary,
    },
    trackTick: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: 2,
      marginLeft: -1,
      backgroundColor: colors.background,
    },
    milestonesRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    milestoneColStart: {
      width: '17%',
      alignItems: 'flex-start',
    },
    milestoneColSecond: {
      width: '31%',
      alignItems: 'center',
    },
    milestoneColThird: {
      width: '28%',
      alignItems: 'center',
    },
    milestoneColEnd: {
      width: '24%',
      alignItems: 'flex-end',
    },
    milestoneLabel: {
      color: colors.textMuted,
      fontSize: 11.5,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },

    /* Fila abierta compacta de métricas + trigger Niveles */
    statsStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    statsGroup: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
    },
    statItem: {
      flex: 1,
      gap: 1,
      paddingHorizontal: 4,
    },
    statDivider: {
      width: 1,
      height: 24,
      backgroundColor: colors.borderLight,
    },
    statLabel: {
      color: colors.textMuted,
      fontSize: 11.5,
      fontWeight: '500',
    },
    statValue: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    benefitsToggle: {
      minHeight: 44,
      paddingLeft: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    benefitsToggleText: {
      fontSize: 12.5,
      fontWeight: '700',
    },
    benefitsDrawer: {
      backgroundColor: 'transparent',
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 8,
      gap: 6,
    },
    benefitRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    benefitTierName: {
      color: colors.text,
      fontSize: 12.5,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },
    benefitLine: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    benefitFootnote: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },

    /* Secciones inferiores */
    sectionTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
      marginTop: 4,
      marginBottom: -6,
    },
    quickGridWrap: {
      gap: 10,
    },
    quickRow: {
      flexDirection: 'row',
      gap: 10,
    },
    quickTile: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.md,
      paddingHorizontal: 14,
      paddingVertical: 14,
      minHeight: 62,
    },
    quickTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    quickTitle: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    quickMeta: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '500',
      fontVariant: ['tabular-nums'],
    },

    toolsList: {
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.card,
      overflow: 'hidden',
    },
    toolRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingHorizontal: 16,
      paddingVertical: 15,
      minHeight: 56,
    },
    toolRowDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    toolTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    toolTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    toolSub: {
      color: colors.textMuted,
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
    modalFieldGroup: {
      gap: 6,
    },
    modalLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    modalInputLabel: {
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    modalCounter: {
      color: colors.textMuted,
      fontSize: 12,
      fontVariant: ['tabular-nums'],
    },
    modalInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      backgroundColor: colors.surfaceDim,
      paddingHorizontal: 14,
      minHeight: 46,
      color: colors.text,
      fontSize: 14.5,
    },
    modalInputError: {
      borderColor: colors.danger,
    },
    modalErrorText: {
      color: colors.danger,
      fontSize: 12,
      fontWeight: '600',
    },
    modalBtns: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
    },
    modalCancelBtn: {
      paddingHorizontal: 16,
      minHeight: 44,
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
      minHeight: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalSaveText: {
      color: colors.onPrimary || '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },
  });

export default AccountScreen;
