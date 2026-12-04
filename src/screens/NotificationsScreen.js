import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';

const getIconConfig = (type, colors) => {
  switch (type) {
    case 'promo': return { name: 'pricetag', color: '#ff9800', bg: 'rgba(255, 152, 0, 0.15)' };
    case 'support': return { name: 'chatbubbles', color: colors.primary, bg: `${colors.primary}20` };
    case 'order': return { name: 'cube', color: '#4caf50', bg: 'rgba(76, 175, 80, 0.15)' };
    case 'alert': return { name: 'warning', color: '#f44336', bg: 'rgba(244, 67, 54, 0.15)' };
    default: return { name: 'notifications', color: colors.text, bg: colors.surfaceDim };
  }
};

const NotificationsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  
  const appNotifications = useStore((s) => s.appNotifications);
  const markNotificationsAsRead = useStore((s) => s.markNotificationsAsRead);

  const [notifications, setNotifications] = useState(
    Array.isArray(appNotifications) ? appNotifications : []
  );

  useEffect(() => {
    setNotifications(Array.isArray(appNotifications) ? appNotifications : []);
  }, [appNotifications]);

  useEffect(() => {
    // Marcar en la base de datos
    markNotificationsAsRead();
    // Marcar en el estado local de la UI
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const markAsRead = (id) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Notificaciones</Text>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('NotificationsSettings')}>
          <Ionicons name="settings-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.subHeader}>
        <Text style={styles.countText}>
          {notifications.filter(n => !n.read).length} nuevas
        </Text>
        <TouchableOpacity onPress={markAllAsRead}>
          <Text style={styles.markAllText}>Marcar todo como leído</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Sin notificaciones</Text>
            <Text style={styles.emptySub}>No tienes notificaciones por el momento.</Text>
          </View>
        ) : (
          notifications.map(item => {
            const iconConf = getIconConfig(item.type, colors);
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.notificationCard, !item.read && styles.unreadCard]}
                activeOpacity={0.7}
                onPress={() => markAsRead(item.id)}
              >
                <View style={[styles.iconContainer, { backgroundColor: iconConf.bg }]}>
                  <Ionicons name={iconConf.name} size={20} color={iconConf.color} />
                </View>
                <View style={styles.textContainer}>
                  <Text style={[styles.notifTitle, !item.read && styles.unreadText]}>{item.title}</Text>
                  <Text style={styles.notifBody}>{item.body}</Text>
                  <Text style={styles.notifTime}>{item.time}</Text>
                </View>
                {!item.read && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            );
          })
        )}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 17 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  countText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  markAllText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  unreadCard: {
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  notifTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  unreadText: {
    fontWeight: '800',
  },
  notifBody: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 6,
  },
  notifTime: {
    color: colors.textMuted,
    fontSize: 12,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginLeft: 8,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySub: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
});

export default NotificationsScreen;
