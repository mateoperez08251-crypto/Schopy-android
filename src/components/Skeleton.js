import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, StyleSheet, Easing, AccessibilityInfo, ActivityIndicator } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/spacing';

const SHIMMER_MS = 1400;

export const Shimmer = ({ style, tone = 'silver' }) => {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);
  const [reduceMotion, setReduceMotion] = useState(false);

  const x = useRef(new Animated.Value(-1)).current;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((val) => {
        if (mounted) setReduceMotion(!!val);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: 1,
        duration: SHIMMER_MS,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [x, reduceMotion]);

  const translateX = x.interpolate({ inputRange: [-1, 1], outputRange: [-220, 220] });
  const palettes = getPalettes(colors, isDark);
  const palette = tone === 'orange' ? palettes.orange : palettes.silver;

  return (
    <View
      style={[styles.box, { backgroundColor: palette.base }, style]}
      accessible={false}
    >
      {!reduceMotion && (
        <Animated.View
          pointerEvents="none"
          style={[styles.sweep, { transform: [{ translateX }] }]}
        >
          <View style={[styles.sweepBand, { backgroundColor: palette.edge }]} />
          <View style={[styles.sweepBand, { backgroundColor: palette.peak, width: 40 }]} />
          <View style={[styles.sweepBand, { backgroundColor: palette.edge }]} />
        </Animated.View>
      )}
    </View>
  );
};

const getPalettes = (colors, isDark) => ({
  silver: {
    base: isDark ? colors.surfaceElevated : '#E5E2DD',
    edge: 'rgba(255,255,255,0.0)',
    peak: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)',
  },
  orange: {
    base: colors.primaryEdge,
    edge: 'rgba(255,220,180,0.0)',
    peak: isDark ? 'rgba(255,180,120,0.2)' : 'rgba(255,255,255,0.9)',
  },
});

export const SkeletonProductCard = ({ tone }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={styles.card} accessible={false}>
      <Shimmer style={styles.img} tone={tone} />
      <Shimmer style={styles.line1} tone={tone} />
      <Shimmer style={styles.line2} tone={tone} />
      <Shimmer style={styles.price} tone={tone} />
    </View>
  );
};

export const SkeletonProductGrid = ({ count = 4, tone }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const rows = [];
  for (let i = 0; i < count; i += 2) {
    rows.push(
      <View key={i} style={styles.row} accessible={false}>
        <SkeletonProductCard tone={tone} />
        <SkeletonProductCard tone={tone} />
      </View>
    );
  }
  return (
    <View accessibilityLabel="Cargando productos" accessibilityRole="progressbar">
      {rows}
    </View>
  );
};

export const SkeletonBanner = ({ tone = 'orange', height = 140 }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={[styles.banner, { height }]} accessible={false}>
      <Shimmer style={StyleSheet.absoluteFill} tone={tone} />
      <View style={styles.bannerInner}>
        <Shimmer style={styles.bannerKicker} tone={tone} />
        <Shimmer style={styles.bannerTitle} tone={tone} />
        <Shimmer style={styles.bannerCopy} tone={tone} />
        <Shimmer style={styles.bannerCta} tone={tone} />
      </View>
    </View>
  );
};

export const SkeletonStoryRow = ({ count = 6, tone }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={styles.storyRow} accessible={false}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.story}>
          <Shimmer style={styles.storyRing} tone={tone} />
          <Shimmer style={styles.storyCap} tone={tone} />
        </View>
      ))}
    </View>
  );
};

export const SkeletonHud = ({ tone = 'orange' }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return <Shimmer style={styles.hud} tone={tone} />;
};

export const SkeletonOrderList = ({ count = 3 }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={{ padding: 16, gap: 12 }} accessibilityLabel="Cargando pedidos">
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.orderCard}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Shimmer style={{ width: 64, height: 64, borderRadius: 10 }} />
            <View style={{ flex: 1, gap: 8 }}>
              <Shimmer style={{ height: 14, width: '65%' }} />
              <Shimmer style={{ height: 12, width: '40%' }} />
              <Shimmer style={{ height: 14, width: '30%' }} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};

export const SkeletonStoreList = ({ count = 4 }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={{ padding: 16, gap: 12 }} accessibilityLabel="Cargando tiendas">
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.storeRow}>
          <Shimmer style={{ width: 50, height: 50, borderRadius: 25 }} />
          <View style={{ flex: 1, gap: 8 }}>
            <Shimmer style={{ height: 14, width: '55%' }} />
            <Shimmer style={{ height: 12, width: '30%' }} />
          </View>
        </View>
      ))}
    </View>
  );
};

export const SkeletonReviewList = ({ count = 2 }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={{ gap: 12 }} accessibilityLabel="Cargando reseñas">
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.orderCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <Shimmer style={{ width: 36, height: 36, borderRadius: 18 }} />
            <View style={{ flex: 1, gap: 6 }}>
              <Shimmer style={{ height: 12, width: '40%' }} />
              <Shimmer style={{ height: 10, width: '25%' }} />
            </View>
          </View>
          <Shimmer style={{ height: 12, width: '95%', marginBottom: 6 }} />
          <Shimmer style={{ height: 12, width: '70%' }} />
        </View>
      ))}
    </View>
  );
};

export const SkeletonScreenFallback = () => {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        padding: 16,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 16,
      }}
      accessibilityLabel="Cargando pantalla"
    >
      <ActivityIndicator size="large" color={colors.primary} />
      <SkeletonProductGrid count={2} tone="silver" />
    </View>
  );
};

export const SkeletonHomeBlock = () => (
  <View>
    <SkeletonStoryRow tone="silver" />
    <View style={{ height: spacing.md }} />
    <SkeletonBanner tone="orange" />
    <View style={{ height: spacing.md }} />
    <SkeletonProductGrid count={4} tone="silver" />
  </View>
);

export default SkeletonProductCard;

const getStyles = (colors) =>
  StyleSheet.create({
    box: {
      borderRadius: 8,
      overflow: 'hidden',
    },
    sweep: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: 220,
      flexDirection: 'row',
      alignItems: 'stretch',
    },
    sweepBand: {
      flex: 1,
    },
    row: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
    card: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: spacing.sm,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    img: { aspectRatio: 0.95, marginBottom: 10, borderRadius: 12 },
    line1: { height: 10, marginBottom: 6, width: '90%' },
    line2: { height: 10, marginBottom: 10, width: '60%' },
    price: { height: 16, width: '50%' },
    banner: {
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor: colors.primaryEdge,
    },
    bannerInner: {
      padding: 18,
      flex: 1,
      justifyContent: 'space-between',
    },
    bannerKicker: { height: 14, width: 120, borderRadius: 20 },
    bannerTitle: { height: 22, width: '70%' },
    bannerCopy: { height: 12, width: '50%' },
    bannerCta: { height: 26, width: 130, borderRadius: 20 },
    storyRow: { flexDirection: 'row', gap: 10, paddingVertical: 8 },
    story: { width: 76, alignItems: 'center', gap: 6 },
    storyRing: { width: 76, height: 76, borderRadius: 38 },
    storyCap: { height: 10, width: 56, borderRadius: 4 },
    hud: { height: 52, borderRadius: 14 },
    orderCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    storeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
  });
