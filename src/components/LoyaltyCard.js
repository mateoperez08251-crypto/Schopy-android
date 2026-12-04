import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

const TIERS = [
  { id: 'bronze', label: 'Bronce', min: 0, max: 1000, color: '#CD7F32' },
  { id: 'silver', label: 'Plata', min: 1000, max: 2500, color: '#C0C0C0' },
  { id: 'gold', label: 'Oro', min: 2500, max: 5000, color: '#FFD700' },
];

const LoyaltyCard = ({ points = 1250, onRedeem }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const current = TIERS.find((t) => points >= t.min && points < t.max) || TIERS[TIERS.length - 1];
  const next = TIERS[TIERS.indexOf(current) + 1];
  const progress = next
    ? Math.min(1, (points - current.min) / (current.max - current.min))
    : 1;
  const remaining = next ? current.max - points : 0;

  return (
    <View style={styles.card}>
      {/* Decorative glows */}
      <View style={styles.glowA} />
      <View style={styles.glowB} />
      <View style={styles.shimmer} />

      <View style={styles.topRow}>
        <View style={styles.iconWrap}>
          <Ionicons name="diamond" size={20} color={current.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Balance de Puntos</Text>
          <Text style={styles.points}>{points.toLocaleString()}</Text>
        </View>
        <TouchableOpacity style={styles.redeemBtn} activeOpacity={0.85} onPress={onRedeem}>
          <Text style={styles.redeemLabel}>Canjear</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tierRow}>
        <View style={styles.tierBadge}>
          <Ionicons name="shield" size={12} color={current.color} />
          <Text style={[styles.tierLabel, { color: current.color }]}>{current.label}</Text>
        </View>
        {next ? (
          <Text style={styles.tierHint}>
            {remaining.toLocaleString()} pts para {next.label}
          </Text>
        ) : (
          <Text style={styles.tierHint}>Nivel máximo alcanzado</Text>
        )}
      </View>

      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${progress * 100}%` }]} />
      </View>
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  card: {
    backgroundColor: '#2E2E2E',
    borderRadius: radius.card,
    padding: spacing.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  glowA: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,122,61,0.12)',
    top: -80,
    right: -50,
  },
  glowB: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(212,168,67,0.08)',
    bottom: -60,
    left: -40,
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  label: { color: 'rgba(255,255,255,0.65)', fontSize: 12, fontWeight: '500', letterSpacing: 0.3 },
  points: { color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 2, letterSpacing: -0.5 },
  redeemBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  redeemLabel: { color: '#fff', fontWeight: '700', fontSize: 13, letterSpacing: 0.2 },
  tierRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  tierLabel: { fontWeight: '700', fontSize: 12 },
  tierHint: { color: 'rgba(255,255,255,0.55)', fontSize: 11, fontWeight: '500' },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
});

export default LoyaltyCard;
