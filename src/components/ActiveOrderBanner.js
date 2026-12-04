import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { useStore } from '../store/useStore';

const STEPS = ['confirmed', 'packed', 'shipping', 'delivered'];

const ActiveOrderBanner = ({ onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const orders = useStore((s) => s.orders);
  const order = (orders || []).find(o => !['delivered', 'cancelled', 'refunded'].includes(o.status));
  if (!order) return null;
  const idx = STEPS.indexOf(order.status || 'pending');
  return (
    <TouchableOpacity style={styles.wrap} onPress={() => onPress(order)} activeOpacity={0.9}>
      <View style={styles.iconBox}>
        <Ionicons name="car-outline" size={20} color="#fff" />
      </View>
      <View style={styles.info}>
        <Text style={styles.title}>Pedido #{order.orderNumber || order.id} en camino</Text>
        <Text style={styles.eta}>Llegada aprox. · {order.eta || order.date || 'Próximos días'}</Text>
        <View style={styles.steps}>
          {STEPS.map((s, i) => {
            return (
              <View
                key={s}
                style={[
                  styles.step,
                  i < idx && styles.stepDone,
                  i === idx && styles.stepCurrent,
                ]}
              />
            );
          })}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#fff" />
    </TouchableOpacity>
  );
};

const getStyles = colors => StyleSheet.create({
  wrap: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, minWidth: 0 },
  title: { fontSize: 13, fontWeight: '800', color: '#fff' },
  eta: { fontSize: 11, color: '#fff', opacity: 0.95, marginTop: 1 },
  steps: { flexDirection: 'row', gap: 3, marginTop: 6 },
  step: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  stepDone: { backgroundColor: '#fff' },
  stepCurrent: { backgroundColor: '#fff' },
});

export default ActiveOrderBanner;
