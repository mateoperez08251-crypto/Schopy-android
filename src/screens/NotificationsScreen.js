import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';

const normalizeCat = (type = '') => {
  const t = String(type || '').toLowerCase();
  if (t.includes('order') || t.includes('ship') || t.includes('pedido')) return 'pedidos';
  if (t.includes('coupon') || t.includes('cupon')) return 'cupones';
  if (t.includes('promo') || t.includes('offer') || t.includes('flash') || t.includes('oferta')) {
    return 'ofertas';
  }
  return 'pedidos';
};

const getVisualConfig = (cat, unread, colors) => {
  switch (cat) {
    case 'ofertas':
      return {
        icon: 'flash-outline',
        bg: colors.dangerSoft,
        fg: colors.danger,
        actionText: 'Ver ofertas',
      };
    case 'cupones':
      return {
        icon: 'ticket-outline',
        bg: colors.warningSoft,
        fg: colors.warning,
        actionText: 'Ir a mis cupones',
      };
    case 'pedidos':
    default:
      return {
        icon: 'car-outline',
        bg: unread ? colors.primary : colors.successSoft,
        fg: unread ? '#FFFFFF' : colors.success,
        actionText: 'Ver pedidos',
      };
  }
};

const NotificationsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const appNotifications = useStore((s) => s.appNotifications);
  const markNotificationsAsRead = useStore((s) => s.markNotificationsAsRead);
  const subscribeNotifications = useStore((s) => s.subscribeNotifications);

  const [notifications, setNotifications] = useState(
    Array.isArray(appNotifications) ? appNotifications : []
  );
  const [filter, setFilter] = useState('todas');

  useEffect(() => {
    subscribeNotifications?.();
  }, [subscribeNotifications]);

  useEffect(() => {
    setNotifications(Array.isArray(appNotifications) ? appNotifications : []);
  }, [appNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    if (filter === 'todas') return notifications;
    return notifications.filter((n) => normalizeCat(n.type) === filter);
  }, [notifications, filter]);

  const handleMarkAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    markNotificationsAsRead?.();
    showToast('Todas marcadas como leídas', 'success');
  }, [markNotificationsAsRead, showToast]);

  const handlePressItem = useCallback(
    (item) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
      );
      const cat = normalizeCat(item.type);
      if (cat === 'ofertas') {
        navigation.navigate('FlashSalesScreen');
      } else if (cat === 'cupones') {
        navigation.navigate('Coupons');
      } else {
        navigation.navigate('Tabs', { screen: 'Orders' });
      }
    },
    [navigation]
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Contextual Header sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Volver atrás"
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Notificaciones
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {`${unreadCount} sin leer · ${notifications.length} totales`}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.markAllBtn}
          onPress={handleMarkAllRead}
          activeOpacity={0.8}
        >
          <Ionicons
            name="checkmark-done-outline"
            size={15}
            color={colors.primaryDark}
          />
          <Text style={styles.markAllText}>Marcar leídas</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsRow}
      >
        {[
          { id: 'todas', label: 'Todas' },
          { id: 'pedidos', label: 'Pedidos' },
          { id: 'ofertas', label: 'Ofertas' },
          { id: 'cupones', label: 'Cupones' },
        ].map((chip) => {
          const active = filter === chip.id;
          return (
            <TouchableOpacity
              key={chip.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setFilter(chip.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {chip.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons
                name="notifications-off-outline"
                size={26}
                color={colors.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>Sin notificaciones</Text>
            <Text style={styles.emptySub}>
              Aquí aparecerán tus actualizaciones de envíos, ofertas y cupones.
            </Text>
          </View>
        ) : (
          filtered.map((item) => {
            const cat = normalizeCat(item.type);
            const unread = !item.read;
            const cfg = getVisualConfig(cat, unread, colors);
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.notifCard, unread && styles.notifCardUnread]}
                activeOpacity={0.85}
                onPress={() => handlePressItem(item)}
              >
                <View style={[styles.iconCircle, { backgroundColor: cfg.bg }]}>
                  <Ionicons name={cfg.icon} size={19} color={cfg.fg} />
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.titleRow}>
                    <Text style={styles.notifTitle} numberOfLines={1}>
                      {item.title || 'Actualización Schopy'}
                    </Text>
                    {unread && <View style={styles.unreadDot} />}
                  </View>

                  {item.body ? (
                    <Text style={styles.notifBody}>{item.body}</Text>
                  ) : null}

                  <Text
                    style={[
                      styles.notifMeta,
                      unread && { color: colors.primary, fontWeight: '600' },
                    ]}
                  >
                    {[item.time || 'Reciente', cfg.actionText]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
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
      fontSize: 16,
      fontWeight: '700',
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    markAllBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 11,
      minHeight: 34,
    },
    markAllText: {
      color: colors.primaryDark,
      fontSize: 11.5,
      fontWeight: '700',
    },

    chipsScroll: {
      flexGrow: 0,
    },
    chipsRow: {
      paddingHorizontal: 20,
      paddingVertical: 12,
      gap: 8,
    },
    chip: {
      paddingHorizontal: 14,
      minHeight: 34,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    chipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    content: {
      paddingHorizontal: 20,
      gap: 10,
    },
    notifCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
    },
    notifCardUnread: {
      backgroundColor: colors.primaryTint,
      borderColor: colors.primaryEdge,
    },
    iconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardBody: {
      flex: 1,
      gap: 4,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    notifTitle: {
      flex: 1,
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
    },
    notifBody: {
      color: colors.textSecondary,
      fontSize: 12.5,
      lineHeight: 18,
    },
    notifMeta: {
      color: colors.textMuted,
      fontSize: 11.5,
      marginTop: 2,
    },

    emptyCard: {
      marginTop: 20,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 24,
      alignItems: 'center',
      gap: 8,
    },
    emptyIconCircle: {
      width: 52,
      height: 52,
      borderRadius: 26,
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
  });

export default NotificationsScreen;
