import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';

const REDEEMED_STORAGE_KEY = 'schopy_redeemed_rewards_v1';

const REWARDS = [
  {
    id: 'rw_welcome',
    title: 'Cupón Bienvenida 10%',
    subtitle: 'Válido en pedidos seleccionados en RD',
    cost: 0,
    code: 'SAVE10',
    icon: 'ticket-outline',
    tone: 'primary',
  },
  {
    id: 'rw_ship',
    title: 'Envío gratis RD',
    subtitle: 'Envío nacional sin mínimo de compra',
    cost: 350,
    code: 'ENVIO-ORO',
    icon: 'car-outline',
    tone: 'success',
  },
  {
    id: 'rw_100',
    title: 'Cupón RD$ 100',
    subtitle: 'Válido en pedidos desde RD$ 800',
    cost: 500,
    code: 'CLUB-RD100',
    icon: 'pricetag-outline',
    tone: 'primary',
  },
  {
    id: 'rw_250',
    title: 'Cupón RD$ 250',
    subtitle: 'En cualquier tienda verificada',
    cost: 1200,
    code: 'CLUB-RD250',
    icon: 'wallet-outline',
    tone: 'warning',
  },
  {
    id: 'rw_500',
    title: 'Bono RD$ 500 Moda',
    subtitle: 'Colección urbana y calzado RD',
    cost: 2500,
    code: 'MODA-500',
    icon: 'sparkles-outline',
    tone: 'warning',
  },
];

const resolveTier = (points) => {
  if (points >= 5000) return 'Platino';
  if (points >= 2000) return 'Oro';
  if (points >= 500) return 'Plata';
  return 'Bronce';
};

const PointsRedeemScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const userPoints = useStore((s) => s.userPoints) || 0;
  const applyDiscount = useStore((s) => s.applyDiscount);

  const [redeemedList, setRedeemedList] = useState([]);
  const [sessionSpent, setSessionSpent] = useState(0);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(REDEEMED_STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRedeemedList(parsed);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const availablePoints = Math.max(0, Number(userPoints || 0) - sessionSpent);
  const tierName = resolveTier(availablePoints);
  const equivDop = Math.floor(availablePoints / 5);

  const handleRedeem = useCallback(
    (reward) => {
      if (availablePoints < reward.cost) {
        Alert.alert(
          'Puntos insuficientes',
          `Necesitas ${reward.cost} pts para canjear "${reward.title}". Tienes ${availablePoints} pts disponibles.`
        );
        return;
      }

      if (reward.code === 'SAVE10' && typeof applyDiscount === 'function') {
        applyDiscount('SAVE10');
      }

      const already = redeemedList.some((r) => r.id === reward.id);
      if (!already) {
        const entry = {
          id: reward.id,
          code: reward.code,
          title: reward.title,
          cost: reward.cost,
        };
        const nextList = [entry, ...redeemedList];
        setRedeemedList(nextList);
        if (reward.cost > 0) setSessionSpent((s) => s + reward.cost);
        AsyncStorage.setItem(REDEEMED_STORAGE_KEY, JSON.stringify(nextList)).catch(
          () => {}
        );
      }

      showToast(`Cupón canjeado: ${reward.code}`, 'success');
    },
    [availablePoints, applyDiscount, redeemedList, showToast]
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Modal Header limpio sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Cerrar y volver al perfil"
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Canjear puntos
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {`Schopy Club · Nivel ${tierName}`}
            </Text>
          </View>
        </View>

        <View style={styles.tierBadge}>
          <Ionicons name="ribbon" size={14} color={colors.gold} />
          <Text style={styles.tierText}>{tierName}</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
        ]}
      >
        {/* Points Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceLeft}>
            <Text style={styles.balanceLabel}>Balance disponible</Text>
            <Text style={styles.balanceValue}>
              {`${availablePoints.toLocaleString('en-US')} pts`}
            </Text>
            <Text style={styles.balanceEquiv}>
              {`Equivale a RD$ ${equivDop.toLocaleString('en-US')} en cupones`}
            </Text>
          </View>
          <View style={styles.giftCircle}>
            <Ionicons name="gift-outline" size={24} color={colors.primary} />
          </View>
        </View>

        {/* Available Rewards */}
        <Text style={styles.sectionTitle}>Elige tu recompensa</Text>

        <View style={styles.listGap}>
          {REWARDS.map((rw) => {
            const unlocked = availablePoints >= rw.cost;
            const redeemed = redeemedList.some((r) => r.id === rw.id);
            const missing = Math.max(0, rw.cost - availablePoints);

            const iconBg = !unlocked
              ? colors.surface
              : rw.tone === 'success'
              ? colors.successSoft
              : rw.tone === 'warning'
              ? colors.warningSoft
              : colors.primarySoft;

            const iconColor = !unlocked
              ? colors.textMuted
              : rw.tone === 'success'
              ? colors.success
              : rw.tone === 'warning'
              ? colors.warning
              : colors.primary;

            return (
              <View
                key={rw.id}
                style={[styles.rewardCard, !unlocked && styles.rewardCardLocked]}
              >
                <View style={[styles.rewardIconBox, { backgroundColor: iconBg }]}>
                  <Ionicons
                    name={unlocked ? rw.icon : 'lock-closed-outline'}
                    size={21}
                    color={iconColor}
                  />
                </View>

                <View style={styles.rewardBody}>
                  <Text style={styles.rewardTitle} numberOfLines={1}>
                    {rw.title}
                  </Text>
                  <Text style={styles.rewardSub} numberOfLines={1}>
                    {unlocked
                      ? rw.subtitle
                      : `Te faltan ${missing.toLocaleString('en-US')} pts`}
                  </Text>
                  <Text
                    style={[
                      styles.rewardCost,
                      !unlocked && { color: colors.textSecondary },
                    ]}
                  >
                    {rw.cost === 0
                      ? 'Gratis para miembros'
                      : `${rw.cost.toLocaleString('en-US')} pts`}
                  </Text>
                </View>

                {unlocked ? (
                  <TouchableOpacity
                    style={[styles.redeemBtn, redeemed && styles.redeemBtnDone]}
                    onPress={() => handleRedeem(rw)}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.redeemBtnText,
                        redeemed && { color: colors.success },
                      ]}
                    >
                      {redeemed ? 'Listo' : 'Canjear'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.lockedPill}>
                    <Text style={styles.lockedPillText}>Bloqueado</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Redeemed Codes List */}
        <View style={styles.redeemedCard}>
          <View style={styles.redeemedHeader}>
            <Text style={styles.redeemedHeading}>Tus códigos canjeados</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Coupons')}>
              <Text style={styles.viewCouponsLink}>Ver cupones</Text>
            </TouchableOpacity>
          </View>

          {redeemedList.length === 0 ? (
            <Text style={styles.emptyRedeemedText}>
              Aún no has canjeado códigos con tus puntos.
            </Text>
          ) : (
            <View style={styles.redeemedStack}>
              {redeemedList.map((item) => (
                <View key={item.id} style={styles.redeemedRow}>
                  <View style={styles.redeemedTextCol}>
                    <Text style={styles.redeemedCode}>{item.code}</Text>
                    <Text style={styles.redeemedSub}>{item.title}</Text>
                  </View>
                  <View style={styles.redeemedBadge}>
                    <Text style={styles.redeemedBadgeText}>Activo</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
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
    headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    closeBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: { flex: 1 },
    headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    headerSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
    tierBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.warningSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    tierText: { fontSize: 11.5, fontWeight: '700', color: colors.warning },

    content: { paddingHorizontal: 20, paddingTop: 16, gap: 14 },
    balanceCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.primaryTint,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.card,
      padding: 16,
      gap: 12,
    },
    balanceLeft: { flex: 1, gap: 2 },
    balanceLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
    balanceValue: { fontSize: 24, fontWeight: '800', color: colors.primary },
    balanceEquiv: { fontSize: 12, color: colors.success, fontWeight: '600' },
    giftCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    listGap: { gap: 10 },
    rewardCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: radius.card,
      padding: 16,
    },
    rewardCardLocked: {
      backgroundColor: colors.surfaceDim,
    },
    rewardIconBox: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rewardBody: { flex: 1, gap: 2 },
    rewardTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    rewardSub: { fontSize: 12, color: colors.textMuted },
    rewardCost: { fontSize: 12.5, fontWeight: '700', color: colors.primary, marginTop: 2 },
    redeemBtn: {
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      minHeight: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    redeemBtnDone: {
      backgroundColor: colors.successSoft,
      borderWidth: 1,
      borderColor: colors.success,
    },
    redeemBtnText: { fontSize: 12.5, fontWeight: '700', color: '#FFFFFF' },
    lockedPill: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    lockedPillText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },

    redeemedCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 10,
    },
    redeemedHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    redeemedHeading: { fontSize: 14.5, fontWeight: '700', color: colors.text },
    viewCouponsLink: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
    emptyRedeemedText: { fontSize: 12.5, color: colors.textMuted },
    redeemedStack: { gap: 8 },
    redeemedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    redeemedTextCol: { flex: 1, gap: 1 },
    redeemedCode: { fontSize: 13, fontWeight: '700', color: colors.text },
    redeemedSub: { fontSize: 11.5, color: colors.textMuted },
    redeemedBadge: {
      backgroundColor: colors.successSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    redeemedBadgeText: { fontSize: 10.5, fontWeight: '700', color: colors.success },
  });

export default PointsRedeemScreen;
