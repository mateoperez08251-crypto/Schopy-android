import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { auth, db } from '../config/firebaseConfig';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { unsubscribeMarketingApi } from '../middleware/apiMiddleware';

const ITEMS = [
  {
    key: 'push',
    icon: 'phone-portrait-outline',
    label: 'Notificaciones push',
    sub: 'Avisos en el teléfono sobre pedidos y ofertas',
  },
  {
    key: 'email',
    icon: 'mail-outline',
    label: 'Correo electrónico',
    sub: 'Resúmenes y novedades a tu correo',
  },
  {
    key: 'orders',
    icon: 'cube-outline',
    label: 'Estado de pedidos',
    sub: 'Cambios de envío, entregas y devoluciones',
  },
  {
    key: 'promos',
    icon: 'pricetag-outline',
    label: 'Promociones y cupones',
    sub: 'Ofertas exclusivas y códigos de descuento',
  },
];

const NotificationsSettingsScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const notifications = useStore((s) => s.notifications);
  const setNotificationPref = useStore((s) => s.setNotificationPref);
  const [unsubLoading, setUnsubLoading] = useState(false);

  const syncPrefToServer = async (key, nextVal) => {
    setNotificationPref(key, nextVal);
    try {
      const fbUser = auth?.currentUser;
      if (!fbUser) return;
      await setDoc(
        doc(db, 'users', fbUser.uid),
        {
          notifications: { ...notifications, [key]: Boolean(nextVal) },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Non-fatal
    }
  };

  const handleUnsubscribeAllEmails = async () => {
    if (unsubLoading) return;
    setUnsubLoading(true);
    setNotificationPref('email', false);
    setNotificationPref('promos', false);
    try {
      const fbUser = auth?.currentUser;
      if (fbUser) {
        const token = await fbUser.getIdToken().catch(() => null);
        await Promise.allSettled([
          setDoc(
            doc(db, 'users', fbUser.uid),
            {
              notifications: { ...notifications, email: false, promos: false },
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          ),
          token ? unsubscribeMarketingApi(token) : Promise.resolve(),
        ]);
      }
      Alert.alert(
        'Baja confirmada',
        'Has sido dado de baja de todos los correos promocionales y boletines de marketing.'
      );
    } finally {
      setUnsubLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Notificaciones</Text>
        <View style={styles.iconBtnPlaceholder} />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>Preferencias</Text>
        <View style={styles.list}>
          {ITEMS.map((item, idx) => {
            const value = !!notifications[item.key];
            const last = idx === ITEMS.length - 1;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.row, !last && styles.rowSep]}
                activeOpacity={0.85}
                onPress={() => syncPrefToServer(item.key, !value)}
              >
                <View style={styles.rowIcon}>
                  <Ionicons name={item.icon} size={18} color={colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>{item.label}</Text>
                  <Text style={styles.rowSub}>{item.sub}</Text>
                </View>
                <Switch
                  value={value}
                  onValueChange={(v) => syncPrefToServer(item.key, v)}
                  trackColor={{
                    false: colors.borderStrong,
                    true: colors.primary,
                  }}
                  thumbColor="#fff"
                />
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.unsubBtn, unsubLoading && { opacity: 0.6 }]}
          onPress={handleUnsubscribeAllEmails}
          disabled={unsubLoading}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Ionicons name="mail-unread-outline" size={18} color={colors.dangerStrong} />
          <Text style={styles.unsubText}>
            {unsubLoading ? 'Procesando baja...' : 'Darme de baja de todos los correos promocionales'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.hint}>
          Puedes ajustar tus preferencias o cancelar la suscripción en cualquier momento. Cada correo promocional incluye también un enlace directo de baja en un clic.
        </Text>
      </ScrollView>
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
  iconBtnPlaceholder: { width: 40, height: 40 },
  title: { color: colors.text, fontWeight: '700', fontSize: 18 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  sectionLabel: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  rowSep: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { color: colors.text, fontWeight: '700', fontSize: 14 },
  rowSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: spacing.md,
    paddingHorizontal: spacing.xs,
    lineHeight: 17,
  },
  unsubBtn: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.dangerStrong,
    backgroundColor: colors.dangerSoft,
  },
  unsubText: {
    color: colors.dangerStrong,
    fontWeight: '700',
    fontSize: 13,
  },
});

export default NotificationsSettingsScreen;
