import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import ProductCard from './ProductCard';

const formatTime = (seconds) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const FlashSalesRow = React.memo(({ products, onProductPress, onSeeAll, endsAtMs = null }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const computeRemaining = useCallback(() => {
    if (!endsAtMs || !Number.isFinite(Number(endsAtMs))) return null;
    const diff = Math.floor((Number(endsAtMs) - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  }, [endsAtMs]);

  const [timeLeft, setTimeLeft] = useState(computeRemaining);

  useEffect(() => {
    const initial = computeRemaining();
    setTimeLeft(initial);
    if (initial == null || initial <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(computeRemaining());
    }, 1000);
    return () => clearInterval(timer);
  }, [computeRemaining]);

  const flashProducts = useMemo(
    () => (products || []).filter((p) => p.originalPrice && p.originalPrice > p.price).slice(0, 5),
    [products]
  );

  if (flashProducts.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconWrap}>
            <Ionicons name="flash" size={16} color="#fff" />
          </View>
          <Text style={styles.title}>Ofertas con Descuento</Text>
        </View>
        {timeLeft != null && timeLeft > 0 ? (
          <View style={styles.timerBox}>
            <Ionicons name="time-outline" size={14} color={colors.dangerStrong} />
            <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
          </View>
        ) : null}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {flashProducts.map((item) => (
          <View key={item.id} style={styles.productWrap}>
            <ProductCard product={item} onPress={() => onProductPress(item)} />
          </View>
        ))}
        {onSeeAll && (
          <TouchableOpacity
            style={styles.seeMoreCard}
            onPress={onSeeAll}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Ver todas las ofertas con descuento"
          >
            <Ionicons name="arrow-forward-circle" size={36} color={colors.primary} />
            <Text style={styles.seeMoreText}>Ver todas</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
});

const getStyles = (colors) =>
  StyleSheet.create({
    container: {
      marginTop: 6,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    iconWrap: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -0.5,
    },
    timerBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.dangerSoft,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: radius.pill,
      gap: 4,
      borderWidth: 1,
      borderColor: 'rgba(201, 42, 42, 0.2)',
    },
    timerText: {
      color: colors.dangerStrong,
      fontWeight: '800',
      fontSize: 13,
      fontVariant: ['tabular-nums'],
    },
    scrollContent: {
      paddingHorizontal: 4,
      paddingBottom: 0,
    },
    productWrap: {
      width: 160,
      marginRight: spacing.sm,
    },
    seeMoreCard: {
      width: 140,
      marginRight: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      shadowColor: colors.shadow,
      shadowOpacity: 0.04,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
    seeMoreText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.primary,
    },
  });

export default FlashSalesRow;
