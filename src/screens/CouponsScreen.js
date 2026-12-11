import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';
import { auth } from '../config/firebaseConfig';
import { listAvailableCouponsApi, quoteOrderApi } from '../middleware/apiMiddleware';

const mapCouponToUiCard = (rule) => {
  const value = rule.freeShipping
    ? 'ENVÍO GRATIS'
    : rule.percent > 0
      ? `${Math.round(rule.percent * 100)}% OFF`
      : `RD$ ${Number(rule.amount || 0).toLocaleString('en-US')}`;
  const cat = rule.freeShipping ? 'envio' : rule.vendorId && rule.vendorId !== 'global' ? 'marca' : 'tienda';
  const expiresMs = Number(rule.expiresAtMs || 0);
  const now = Date.now();
  const expiring = expiresMs > now && expiresMs - now <= 7 * 24 * 60 * 60 * 1000;
  const conditions = [];
  if (rule.minOrderAmount > 0) {
    conditions.push(`Compra mínima: RD$ ${Number(rule.minOrderAmount).toLocaleString('en-US')}`);
  }
  if (rule.maxDiscountAmount > 0) {
    conditions.push(`Tope máximo: RD$ ${Number(rule.maxDiscountAmount).toLocaleString('en-US')}`);
  }
  if (rule.excludedCategories?.length > 0) {
    conditions.push(`Excluye: ${rule.excludedCategories.join(', ')}`);
  }
  if (conditions.length === 0) {
    conditions.push('Válido en tu carrito de compras en RD$');
  }

  return {
    id: rule.id || rule.code,
    code: rule.code,
    rule,
    value,
    subtitle:
      rule.minOrderAmount > 0
        ? `Mín. RD$ ${Number(rule.minOrderAmount).toLocaleString('en-US')}`
        : 'Válido en artículos participantes',
    cat,
    expiring,
    badge: expiring ? 'Por vencer' : 'Activo',
    expiryText: rule.expiresAt ? `Vence ${rule.expiresAt}` : 'Vigente',
    icon: rule.freeShipping ? 'car-outline' : 'pricetag-outline',
    tone: expiring ? 'danger' : 'primary',
    conditions,
  };
};

const resolveTier = (points) => {
  if (points >= 5000) return 'Platino';
  if (points >= 2000) return 'Oro';
  if (points >= 500) return 'Plata';
  return 'Bronce';
};

const CouponsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const orders = useStore((s) => s.orders || []);
  const userPoints = useStore((s) => s.userPoints || 0);
  const applyDiscount = useStore((s) => s.applyDiscount);
  const setCouponQuote = useStore((s) => s.setCouponQuote);
  const getCartItems = useStore((s) => s.getCartItems);

  const [coupons, setCoupons] = useState([]);
  const [loadingCoupons, setLoadingCoupons] = useState(true);
  const [validatingCode, setValidatingCode] = useState(false);
  const [tab, setTab] = useState('disponibles');
  const [catFilter, setCatFilter] = useState('todos');
  const [codeInput, setCodeInput] = useState('');
  const [expandedIds, setExpandedIds] = useState({});

  useEffect(() => {
    let cancelled = false;
    listAvailableCouponsApi()
      .then((resp) => {
        if (!cancelled && resp?.ok && Array.isArray(resp.coupons)) {
          setCoupons(resp.coupons.map(mapCouponToUiCard).filter(Boolean));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingCoupons(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tierName = resolveTier(Number(userPoints || 0));

  const totalSaved = useMemo(
    () => orders.reduce((acc, o) => acc + (Number(o.discount) || 0), 0),
    [orders]
  );

  const usedCoupons = useMemo(
    () =>
      orders
        .filter((o) => Boolean(o.couponCode))
        .map((o) => ({
          id: o.id,
          code: String(o.couponCode).toUpperCase(),
          discount: Number(o.discount || 0),
          shortOrderId: String(o.id || '').slice(0, 8).toUpperCase(),
          order: o,
        })),
    [orders]
  );

  const expiringCoupons = useMemo(
    () => coupons.filter((c) => c.expiring),
    [coupons]
  );

  const visibleAvailable = useMemo(() => {
    const base = tab === 'vencer' ? expiringCoupons : coupons;
    if (tab !== 'disponibles' || catFilter === 'todos') return base;
    return base.filter((c) => c.cat === catFilter);
  }, [tab, catFilter, coupons, expiringCoupons]);

  const toggleDetails = useCallback((id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleCopyCode = useCallback(
    (code) => {
      showToast(`Código copiado: ${code}`, 'success');
    },
    [showToast]
  );

  const handleUseInCart = useCallback(
    (code) => {
      const card = coupons.find((c) => c.code === code);
      const res = applyDiscount?.(code, card?.rule || null);
      if (res?.ok) {
        showToast(`Cupón ${code} aplicado al carrito`, 'success');
      } else {
        setCouponQuote?.(code, card?.rule || null, 0);
        showToast(res?.error || `Código ${code} listo para validar en checkout`, 'info');
      }
      navigation.navigate('Tabs', { screen: 'Cart' });
    },
    [coupons, applyDiscount, setCouponQuote, navigation, showToast]
  );

  const handleRedeemCode = useCallback(async () => {
    const clean = codeInput.trim().toUpperCase();
    if (clean.length < 3 || validatingCode) {
      showToast('Ingresa un código válido', 'error');
      return;
    }

    setValidatingCode(true);
    try {
      const token = auth?.currentUser ? await auth.currentUser.getIdToken().catch(() => null) : null;
      const cartItems = getCartItems?.() || [];
      const resp = await quoteOrderApi(
        {
          items: cartItems.map((it) => ({
            id: it.id,
            price: it.price,
            quantity: it.quantity,
            vendorId: it.vendorId || null,
            category: it.category || '',
          })),
          couponCode: clean,
        },
        token
      );

      if (!resp?.couponRule) {
        showToast(resp?.couponError || 'El cupón no existe o está inactivo.', 'error');
        return;
      }

      const card = mapCouponToUiCard(resp.couponRule);
      setCoupons((prev) => {
        const filtered = prev.filter((c) => c.code !== clean);
        return [card, ...filtered];
      });
      if (resp.couponValid) {
        setCouponQuote?.(resp.couponCode || clean, resp.couponRule, resp.discount || 0);
        showToast(`Cupón ${clean} válido y guardado`, 'success');
      } else {
        setCouponQuote?.(clean, resp.couponRule, 0);
        showToast(resp.couponError || `Cupón ${clean} guardado`, 'info');
      }
      setCodeInput('');
      setTab('disponibles');
    } catch {
      showToast('No se pudo validar el código en el servidor.', 'error');
    } finally {
      setValidatingCode(false);
    }
  }, [codeInput, validatingCode, getCartItems, setCouponQuote, showToast]);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Contextual Header sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Volver a mi perfil"
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Mis cupones
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {`${coupons.length} disponibles · ${usedCoupons.length} usados`}
            </Text>
          </View>
        </View>

        <View style={styles.clubPill}>
          <Ionicons name="ribbon" size={14} color={colors.gold} />
          <Text style={styles.clubPillText}>{`Club ${tierName}`}</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
        ]}
      >
        {/* Dynamic Savings Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryLeft}>
            <Text style={styles.summaryOverline}>Ahorro acumulado</Text>
            <Text style={styles.summaryAmount}>
              {`RD$ ${totalSaved.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
            </Text>
            <Text style={styles.summaryMeta}>
              {`En ${orders.length} ${orders.length === 1 ? 'compra' : 'compras'}`}
            </Text>
          </View>

          <View style={styles.summaryMiniBox}>
            <View style={styles.miniStatRow}>
              <Text style={styles.miniStatKey}>Activos</Text>
              <Text style={[styles.miniStatVal, { color: colors.primary }]}>
                {coupons.length}
              </Text>
            </View>
            <View style={styles.miniStatRow}>
              <Text style={styles.miniStatKey}>Por vencer</Text>
              <Text style={[styles.miniStatVal, { color: colors.danger }]}>
                {expiringCoupons.length}
              </Text>
            </View>
          </View>
        </View>

        {/* Redeem Coupon Input Bar */}
        <View style={styles.redeemBar}>
          <TextInput
            value={codeInput}
            onChangeText={setCodeInput}
            placeholder="Ej: SAVE10 o SCHOPY10"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            style={styles.redeemInput}
            maxLength={24}
          />
          <TouchableOpacity
            style={styles.redeemBtn}
            onPress={handleRedeemCode}
            activeOpacity={0.85}
            disabled={validatingCode}
          >
            {validatingCode ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.redeemBtnText}>Canjear</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* 3-Segment Tabs */}
        <View style={styles.tabsBar}>
          {[
            { id: 'disponibles', label: `Disponibles (${coupons.length})` },
            { id: 'vencer', label: `Por vencer (${expiringCoupons.length})` },
            { id: 'usados', label: `Usados (${usedCoupons.length})` },
          ].map((t) => {
            const active = tab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setTab(t.id)}
                activeOpacity={0.85}
              >
                <Text
                  style={[styles.tabText, active && styles.tabTextActive]}
                  numberOfLines={1}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Category Chips when Disponibles */}
        {tab === 'disponibles' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catsRow}
          >
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'tienda', label: 'Toda la tienda' },
              { id: 'envio', label: 'Envío' },
              { id: 'marca', label: 'Tiendas RD' },
            ].map((cat) => {
              const active = catFilter === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catChip, active && styles.catChipActive]}
                  onPress={() => setCatFilter(cat.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[styles.catChipText, active && styles.catChipTextActive]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Coupons List */}
        {tab === 'usados' ? (
          usedCoupons.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="ticket-outline" size={24} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Sin cupones usados</Text>
              <Text style={styles.emptySub}>
                Cuando apliques un cupón en tus compras aparecerá el historial aquí.
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {usedCoupons.map((u) => (
                <TouchableOpacity
                  key={u.id}
                  style={styles.usedCard}
                  onPress={() => navigation.navigate('OrderDetail', { order: u.order })}
                  activeOpacity={0.85}
                >
                  <View style={styles.usedLeft}>
                    <View style={styles.usedIconBox}>
                      <Ionicons
                        name="ticket-outline"
                        size={19}
                        color={colors.textMuted}
                      />
                    </View>
                    <View style={styles.usedTextCol}>
                      <Text style={styles.usedTitle} numberOfLines={1}>
                        {u.discount > 0
                          ? `RD$ ${u.discount.toLocaleString('en-US')} · ${u.code}`
                          : u.code}
                      </Text>
                      <Text style={styles.usedSub} numberOfLines={1}>
                        {`Usado en Orden #${u.shortOrderId} · Ver detalle`}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.usedBadge}>
                    <Text style={styles.usedBadgeText}>Usado</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )
        ) : loadingCoupons ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.emptySub}>Cargando cupones activos…</Text>
          </View>
        ) : visibleAvailable.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="pricetag-outline" size={24} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Sin cupones en esta categoría</Text>
            <Text style={styles.emptySub}>
              Prueba otro filtro o canjea un código promocional arriba.
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {visibleAvailable.map((c) => {
              const expanded = Boolean(expandedIds[c.id]);
              const isDanger = c.tone === 'danger';
              const isPrimary = c.tone === 'primary';

              return (
                <View
                  key={c.id}
                  style={[
                    styles.couponCard,
                    isPrimary && { borderColor: colors.primaryEdge },
                  ]}
                >
                  {/* Top Banner */}
                  <View
                    style={[
                      styles.couponTop,
                      isPrimary && {
                        backgroundColor: colors.primaryTint,
                        borderBottomColor: colors.primaryEdge,
                      },
                      isDanger && {
                        backgroundColor: colors.dangerSoft,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.couponTopLeft}>
                      <View
                        style={[
                          styles.couponIconBox,
                          isPrimary && { backgroundColor: colors.primary },
                          isDanger && { backgroundColor: colors.danger },
                          !isPrimary &&
                            !isDanger && { backgroundColor: colors.warningSoft },
                        ]}
                      >
                        <Ionicons
                          name={c.icon}
                          size={20}
                          color={isPrimary || isDanger ? '#FFFFFF' : colors.warning}
                        />
                      </View>
                      <View style={styles.couponHeadText}>
                        <Text
                          style={[
                            styles.couponValue,
                            isPrimary && { color: colors.primary },
                            isDanger && { color: colors.dangerStrong },
                          ]}
                        >
                          {c.value}
                        </Text>
                        <Text style={styles.couponSub} numberOfLines={1}>
                          {c.subtitle}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.statusPill,
                        isPrimary && { backgroundColor: colors.successSoft },
                        isDanger && { backgroundColor: colors.danger },
                        !isPrimary &&
                          !isDanger && { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusPillText,
                          isPrimary && { color: colors.success },
                          isDanger && { color: '#FFFFFF' },
                          !isPrimary &&
                            !isDanger && { color: colors.primaryDark },
                        ]}
                      >
                        {c.badge}
                      </Text>
                    </View>
                  </View>

                  {/* Body */}
                  <View style={styles.couponBody}>
                    <View style={styles.codeExpiryRow}>
                      <Text style={styles.codeText}>{`Código: ${c.code}`}</Text>
                      <Text
                        style={[
                          styles.expiryText,
                          isDanger && { color: colors.danger, fontWeight: '600' },
                        ]}
                      >
                        {c.expiryText}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.detailsToggle}
                      onPress={() => toggleDetails(c.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.detailsToggleText}>Ver condiciones</Text>
                      <Ionicons
                        name={expanded ? 'chevron-up' : 'chevron-down'}
                        size={15}
                        color={colors.primary}
                      />
                    </TouchableOpacity>

                    {expanded && (
                      <View style={styles.conditionsBox}>
                        {c.conditions.map((line) => (
                          <Text key={line} style={styles.conditionLine}>
                            {`• ${line}`}
                          </Text>
                        ))}
                      </View>
                    )}

                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        style={styles.copyBtn}
                        onPress={() => handleCopyCode(c.code)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="copy-outline" size={15} color={colors.text} />
                        <Text style={styles.copyBtnText}>Copiar código</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.useBtn}
                        onPress={() => handleUseInCart(c.code)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="bag-outline" size={15} color="#FFFFFF" />
                        <Text style={styles.useBtnText}>Usar en carrito</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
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
      paddingBottom: 10,
      gap: 10,
    },
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    backBtn: {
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
    clubPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.warningSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    clubPillText: {
      color: colors.warning,
      fontSize: 11.5,
      fontWeight: '700',
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 6,
      gap: 14,
    },

    summaryCard: {
      backgroundColor: colors.primaryTint,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.card,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    summaryLeft: {
      flex: 1,
      gap: 2,
    },
    summaryOverline: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    summaryAmount: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '800',
    },
    summaryMeta: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    summaryMiniBox: {
      width: 132,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 10,
      gap: 6,
    },
    miniStatRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    miniStatKey: {
      color: colors.textMuted,
      fontSize: 12,
    },
    miniStatVal: {
      fontSize: 13,
      fontWeight: '800',
    },

    redeemBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 8,
    },
    redeemInput: {
      flex: 1,
      minHeight: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      color: colors.text,
      fontSize: 13.5,
    },
    redeemBtn: {
      minHeight: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      paddingHorizontal: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    redeemBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },

    tabsBar: {
      flexDirection: 'row',
      gap: 4,
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 4,
    },
    tabPill: {
      flex: 1,
      minHeight: 34,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 6,
    },
    tabPillActive: {
      backgroundColor: colors.primary,
    },
    tabText: {
      color: colors.textSecondary,
      fontSize: 11.5,
      fontWeight: '600',
    },
    tabTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    catsRow: {
      gap: 8,
    },
    catChip: {
      paddingHorizontal: 12,
      minHeight: 32,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    catChipActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryEdge,
    },
    catChipText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    catChipTextActive: {
      color: colors.primaryDark,
      fontWeight: '700',
    },

    listGap: {
      gap: 12,
    },
    couponCard: {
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
    couponTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.surfaceDim,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      borderStyle: 'dashed',
      gap: 10,
    },
    couponTopLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    couponIconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    couponHeadText: {
      flex: 1,
    },
    couponValue: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '800',
    },
    couponSub: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 1,
    },
    statusPill: {
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    statusPillText: {
      fontSize: 11,
      fontWeight: '700',
    },

    couponBody: {
      padding: 16,
      gap: 10,
    },
    codeExpiryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    codeText: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    expiryText: {
      color: colors.textMuted,
      fontSize: 12,
    },
    detailsToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      alignSelf: 'flex-start',
    },
    detailsToggleText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '700',
    },
    conditionsBox: {
      backgroundColor: colors.surfaceDim,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 10,
      gap: 4,
    },
    conditionLine: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 17,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 8,
      paddingTop: 2,
    },
    copyBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 38,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    copyBtnText: {
      color: colors.text,
      fontSize: 12.5,
      fontWeight: '600',
    },
    useBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 38,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    useBtnText: {
      color: '#FFFFFF',
      fontSize: 12.5,
      fontWeight: '700',
    },

    usedCard: {
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    usedLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    usedIconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    usedTextCol: {
      flex: 1,
      gap: 2,
    },
    usedTitle: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    usedSub: {
      color: colors.textMuted,
      fontSize: 12,
    },
    usedBadge: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    usedBadgeText: {
      color: colors.textMuted,
      fontSize: 11,
      fontWeight: '600',
    },

    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 24,
      alignItems: 'center',
      gap: 8,
    },
    emptyIconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 15.5,
      fontWeight: '700',
    },
    emptySub: {
      color: colors.textMuted,
      fontSize: 12.5,
      textAlign: 'center',
    },
  });

export default CouponsScreen;
