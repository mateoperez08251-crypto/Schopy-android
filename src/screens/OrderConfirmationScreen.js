import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { projectOrderLifecycle } from '../domain/orderLifecycle';

const OrderConfirmationScreen = ({ route, navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const order = route.params?.order || {};
  const projection = projectOrderLifecycle(order);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, fadeAnim]);

  const formatPrice = (v) =>
    `RD$${Number(v || 0).toLocaleString('es-DO', { minimumFractionDigits: 2 })}`;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Animated success icon */}
        <Animated.View style={[styles.successCircle, { transform: [{ scale: scaleAnim }] }]}>
          <Ionicons name="checkmark" size={44} color="#fff" />
        </Animated.View>

        <Animated.View style={{ opacity: fadeAnim, alignItems: 'center' }}>
          <Text style={styles.title}>¡Pedido confirmado!</Text>
          <Text style={styles.subtitle}>
            Tu orden <Text style={styles.orderId}>{order.id}</Text> ha sido procesada exitosamente.
          </Text>

          {/* Order items summary */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Resumen del pedido</Text>
            {(order.items || []).map((item, i) => {
              return (
                <View key={i} style={styles.itemRow}>
                  {item.image ? (
                    <Image
                      source={{ uri: item.image }}
                      style={styles.itemImage}
                      accessible={true}
                      accessibilityRole="image"
                      accessibilityLabel={item.name || 'Producto del pedido confirmado'}
                      alt={item.name || 'Producto del pedido confirmado'}
                    />
                  ) : (
                    <View style={[styles.itemImage, { backgroundColor: colors.surfaceDim }]} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.itemMeta}>
                      {[
                        item.color || null,
                        item.size || null,
                        `x${item.quantity || 1}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  <Text style={styles.itemPrice}>{formatPrice(item.price * item.quantity)}</Text>
                </View>
              );
            })}
            <View style={styles.divider} />
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>{projection.totalLabel}</Text>
              <Text style={styles.totalValue}>{formatPrice(order.total)}</Text>
            </View>
            <Text style={[styles.itemMeta, { marginTop: 4 }]}>
              {`Estado de pago: ${projection.paymentLabel}`}
            </Text>
          </View>

          {/* Info cards */}
          <View style={styles.infoRow}>
            <View style={styles.infoCard}>
              <Ionicons name="time-outline" size={22} color={colors.primary} />
              <Text style={styles.infoLabel}>Entrega estimada</Text>
              <Text style={styles.infoValue}>{projection.etaLabel.replace(/^Entrega estimada:\s*/i, '')}</Text>
            </View>
            <View style={styles.infoCard}>
              <Ionicons name="shield-checkmark-outline" size={22} color={colors.success} />
              <Text style={styles.infoLabel}>Garantía</Text>
              <Text style={styles.infoValue}>{`${projection.returnWindowDays} días`}</Text>
            </View>
          </View>

          {/* Actions */}
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Tabs', { screen: 'Orders' })}
          >
            <Ionicons name="cube-outline" size={18} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.primaryBtnLabel}>Ver mis pedidos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.ghostBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}
          >
            <Text style={styles.ghostBtnLabel}>Seguir comprando</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: 24,
    alignItems: 'center',
    paddingTop: 40,
  },
  successCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    shadowColor: colors.success,
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: spacing.sm,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    fontWeight: '500',
    marginBottom: spacing.xl,
  },
  orderId: { color: colors.primary, fontWeight: '700' },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadowSoft,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
    marginBottom: spacing.lg,
  },
  cardTitle: { color: colors.text, fontWeight: '700', fontSize: 15, marginBottom: spacing.md },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 8,
  },
  itemImage: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  itemName: { color: colors.text, fontWeight: '600', fontSize: 13 },
  itemMeta: { color: colors.textMuted, fontSize: 11, fontWeight: '500', marginTop: 2 },
  itemPrice: { color: colors.text, fontWeight: '700', fontSize: 13 },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: { color: colors.text, fontWeight: '600', fontSize: 15 },
  totalValue: { color: colors.primary, fontWeight: '800', fontSize: 18 },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginBottom: spacing.xl,
  },
  infoCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  infoLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
  infoValue: { color: colors.text, fontSize: 13, fontWeight: '700' },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 16,
    marginBottom: spacing.md,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  primaryBtnLabel: { color: '#fff', fontWeight: '700', fontSize: 15 },
  ghostBtn: {
    paddingVertical: spacing.sm,
  },
  ghostBtnLabel: { color: colors.textMuted, fontWeight: '600', fontSize: 14 },
});

export default OrderConfirmationScreen;
