import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  Animated,
  Easing,
  AccessibilityInfo,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme/ThemeProvider';
import OptimizedImage from '../OptimizedImage';

const ProductGallery = ({
  images = [],
  width,
  setFullScreenIndex,
  activeTrigger,
  storeName = 'Tienda verificada',
  statusTag = 'Nuevo',
  onStorePress,
  onStatusPress,
  isFavorite = false,
  likesCount = 0,
  onToggleFavorite,
  liveSignals = [],
  pauseTicker = false,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const flatListRef = useRef(null);

  const [page, setPage] = useState(0);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const rippleScale = useRef(new Animated.Value(0.85)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const heartScale = useRef(new Animated.Value(1)).current;
  const odoY = useRef(new Animated.Value(0)).current;
  const visorScale = useRef(new Animated.Value(1)).current;
  const tickerY = useRef(new Animated.Value(0)).current;
  const tickerOp = useRef(new Animated.Value(1)).current;

  const prevLikesRef = useRef(likesCount);
  const prevPageRef = useRef(0);
  const dragCooldownRef = useRef(null);
  const mountedRef = useRef(true);

  const galleryHeight = Math.round(width * 0.82);
  const safeImages = Array.isArray(images) ? images.filter(Boolean) : [];
  const safePage = safeImages.length > 0 ? Math.min(page, safeImages.length - 1) : 0;
  const safeSignals = useMemo(
    () => (Array.isArray(liveSignals) ? liveSignals.filter(Boolean) : []),
    [liveSignals]
  );

  useEffect(() => {
    mountedRef.current = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mountedRef.current) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (enabled) => {
      if (mountedRef.current) setReduceMotion(Boolean(enabled));
    });

    return () => {
      mountedRef.current = false;
      sub?.remove?.();
      if (dragCooldownRef.current) clearTimeout(dragCooldownRef.current);
    };
  }, []);

  useEffect(() => {
    setPage(0);
    try {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    } catch {
      // ignore if list not mounted yet
    }
  }, [activeTrigger, safeImages.length]);

  useEffect(() => {
    if (prevPageRef.current !== safePage && !reduceMotion) {
      prevPageRef.current = safePage;
      Animated.sequence([
        Animated.timing(visorScale, {
          toValue: 1.08,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.timing(visorScale, {
          toValue: 1,
          duration: 80,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      prevPageRef.current = safePage;
    }
  }, [safePage, reduceMotion, visorScale]);

  useEffect(() => {
    const prev = prevLikesRef.current;
    prevLikesRef.current = likesCount;
    if (likesCount === prev) return;

    if (likesCount > 0 && !reduceMotion) {
      if (prev === 0) {
        odoY.setValue(0);
      } else {
        requestAnimationFrame(() => {
          odoY.setValue(6);
          Animated.timing(odoY, {
            toValue: 0,
            duration: 180,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
        });
      }
    }

    if (likesCount > prev && safeSignals.length > 0) {
      const likesIdx = safeSignals.findIndex((s) => s.key === 'likes');
      if (likesIdx >= 0) {
        setTickerIdx(likesIdx);
        if (!reduceMotion) {
          tickerY.setValue(10);
          tickerOp.setValue(0);
          Animated.parallel([
            Animated.timing(tickerY, {
              toValue: 0,
              duration: 220,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(tickerOp, {
              toValue: 1,
              duration: 220,
              useNativeDriver: true,
            }),
          ]).start();
        }
      }
    }
  }, [likesCount, safeSignals, reduceMotion, odoY, tickerY, tickerOp]);

  useEffect(() => {
    if (safeSignals.length <= 1 || pauseTicker || isDragging || reduceMotion) {
      return undefined;
    }

    const id = setInterval(() => {
      Animated.parallel([
        Animated.timing(tickerY, {
          toValue: -10,
          duration: 170,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(tickerOp, {
          toValue: 0,
          duration: 170,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished || !mountedRef.current) return;
        setTickerIdx((prev) => (prev + 1) % safeSignals.length);
        tickerY.setValue(10);
        Animated.parallel([
          Animated.timing(tickerY, {
            toValue: 0,
            duration: 230,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(tickerOp, {
            toValue: 1,
            duration: 230,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 3200);

    return () => clearInterval(id);
  }, [safeSignals.length, pauseTicker, isDragging, reduceMotion, tickerY, tickerOp]);

  const onScrollBeginDrag = () => {
    if (dragCooldownRef.current) clearTimeout(dragCooldownRef.current);
    setIsDragging(true);
  };

  const onScrollGallery = (e) => {
    if (width && safeImages.length > 0) {
      const x = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.max(0, Math.min(safeImages.length - 1, Math.round(x / width)));
      setPage(nextIdx);
    }
    if (dragCooldownRef.current) clearTimeout(dragCooldownRef.current);
    dragCooldownRef.current = setTimeout(() => {
      if (mountedRef.current) setIsDragging(false);
    }, 1200);
  };

  const handleCounterPress = () => {
    if (safeImages.length <= 1) {
      setFullScreenIndex?.(0);
      return;
    }
    const nextIdx = (safePage + 1) % safeImages.length;
    setPage(nextIdx);
    try {
      flatListRef.current?.scrollToOffset({ offset: width * nextIdx, animated: true });
    } catch {
      // ignore
    }
  };

  const handleHeartPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!reduceMotion) {
      if (!isFavorite) {
        rippleScale.setValue(0.85);
        rippleOpacity.setValue(0.6);
        Animated.parallel([
          Animated.sequence([
            Animated.timing(heartScale, {
              toValue: 0.78,
              duration: 65,
              useNativeDriver: true,
            }),
            Animated.spring(heartScale, {
              toValue: 1,
              friction: 4,
              tension: 190,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(rippleScale, {
            toValue: 1.95,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(rippleOpacity, {
            toValue: 0,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      } else {
        Animated.sequence([
          Animated.timing(heartScale, {
            toValue: 0.9,
            duration: 70,
            useNativeDriver: true,
          }),
          Animated.timing(heartScale, {
            toValue: 1,
            duration: 70,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }
    onToggleFavorite?.();
  };

  const currentSignal =
    safeSignals.length > 0 ? safeSignals[tickerIdx % safeSignals.length] : null;
  const indicatorCount = Math.min(safeImages.length, 4);
  const activeIndicatorIdx = safeImages.length > 0 ? safePage % indicatorCount : 0;

  return (
    <View style={styles.root}>
      <View style={[styles.gallery, { height: galleryHeight }]}>
        {safeImages.length > 0 ? (
          <FlatList
            ref={flatListRef}
            data={safeImages}
            keyExtractor={(item, i) => `g-${i}-${String(item).slice(-12)}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            onScrollBeginDrag={onScrollBeginDrag}
            onMomentumScrollEnd={onScrollGallery}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.94}
                onPress={() => setFullScreenIndex?.(index)}
                accessibilityRole="imagebutton"
                accessibilityLabel={`Ampliar foto ${index + 1} de ${safeImages.length}`}
              >
                <OptimizedImage
                  uri={item}
                  alt={`Foto ${index + 1} del producto`}
                  width={900}
                  priority={index === 0}
                  style={{ width, height: galleryHeight }}
                />
              </TouchableOpacity>
            )}
          />
        ) : (
          <View style={[styles.emptyBox, { width, height: galleryHeight }]}>
            <Ionicons name="image-outline" size={32} color={colors.textMuted} />
          </View>
        )}

        {/* Scrim perimetral sutil para garantizar contraste AA en cristal semi-transparente */}
        <LinearGradient
          colors={['rgba(12,12,16,0.34)', 'rgba(12,12,16,0)']}
          style={styles.topScrim}
          pointerEvents="none"
        />
        <LinearGradient
          colors={['rgba(12,12,16,0)', 'rgba(12,12,16,0.40)']}
          style={styles.bottomScrim}
          pointerEvents="none"
        />

        {/* 1. Micro-cápsula superior izquierda: Tienda | Estado (22dp visual, 44dp táctil real) */}
        <View style={styles.topLeftHitWrap}>
          <View pointerEvents="none" style={[styles.microGlassFrost, styles.storeStatusPillBg]} />
          <View style={styles.storeStatusRow}>
            <TouchableOpacity
              style={styles.storeTouchPart}
              activeOpacity={0.8}
              delayPressIn={0}
              onPress={onStorePress}
              accessibilityRole="button"
              accessibilityLabel={`Ver tienda ${storeName}`}
            >
              <View style={styles.verifiedDot} />
              <Text style={styles.storePillText} numberOfLines={1}>
                {storeName}
              </Text>
            </TouchableOpacity>

            <View style={styles.pillDivider} />

            <TouchableOpacity
              style={styles.statusTouchPart}
              activeOpacity={0.8}
              delayPressIn={0}
              onPress={onStatusPress || onStorePress}
              accessibilityRole="button"
              accessibilityLabel={`Estado ${statusTag}`}
            >
              <Text style={styles.statusPillText} numberOfLines={1}>
                {statusTag}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Micro-corazón píldora arriba derecha (24dp visual, 48x44dp táctil) */}
        <TouchableOpacity
          style={styles.heartHitWrap}
          activeOpacity={0.85}
          delayPressIn={0}
          onPress={handleHeartPress}
          accessibilityRole="button"
          accessibilityLabel={
            isFavorite
              ? `Quitar de favoritos (${likesCount} me gusta)`
              : `Guardar en favoritos (${likesCount} me gusta)`
          }
          accessibilityState={{ selected: isFavorite }}
        >
          <View style={styles.heartContainer}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.rippleRing,
                {
                  opacity: rippleOpacity,
                  transform: [{ scale: rippleScale }],
                },
              ]}
            />
            <View
              style={[
                styles.microGlassFrost,
                styles.heartPill,
                likesCount > 0 ? styles.heartPillWithCount : styles.heartPillCompact,
              ]}
            >
              <Animated.View style={{ transform: [{ scale: heartScale }] }}>
                <Ionicons
                  name={isFavorite ? 'heart' : 'heart-outline'}
                  size={13}
                  color={isFavorite ? colors.danger : colors.onPrimary}
                />
              </Animated.View>
              {likesCount > 0 ? (
                <Animated.View style={{ transform: [{ translateY: odoY }] }}>
                  <Text style={styles.heartCountText} numberOfLines={1}>
                    {likesCount}
                  </Text>
                </Animated.View>
              ) : null}
            </View>
          </View>
        </TouchableOpacity>

        {/* 3. Mini-banner dinámico abajo izquierda (22dp visual, cascada real 60fps) */}
        {currentSignal ? (
          <View
            style={[styles.microGlassFrost, styles.tickerPill]}
            pointerEvents="none"
          >
            <Animated.View
              style={[
                styles.tickerInner,
                {
                  opacity: tickerOp,
                  transform: [{ translateY: tickerY }],
                },
              ]}
            >
              <View
                style={[
                  styles.tickerDot,
                  { backgroundColor: currentSignal.dot || colors.primaryAccent || colors.primary },
                ]}
              />
              <Text style={styles.tickerText} numberOfLines={1}>
                {currentSignal.text}
              </Text>
            </Animated.View>
          </View>
        ) : null}

        {/* 4. Micro-visor elástico 1/N abajo derecha (22dp visual, >=44dp táctil) */}
        {safeImages.length > 0 ? (
          <TouchableOpacity
            style={styles.counterHitWrap}
            activeOpacity={0.85}
            onPress={handleCounterPress}
            accessibilityRole="button"
            accessibilityLabel={`Foto ${safePage + 1} de ${safeImages.length}`}
          >
            <Animated.View
              style={[
                styles.microGlassFrost,
                styles.counterPill,
                { transform: [{ scale: visorScale }] },
              ]}
            >
              {indicatorCount > 1 ? (
                <View style={styles.dotsRow}>
                  {Array.from({ length: indicatorCount }).map((_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.dotBase,
                        idx === activeIndicatorIdx ? styles.dotActive : styles.dotIdle,
                      ]}
                    />
                  ))}
                </View>
              ) : null}
              <Text style={styles.counterText}>
                {`${safePage + 1}/${safeImages.length}`}
              </Text>
            </Animated.View>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Miniaturas compactas (36dp visual en hit box 44dp) */}
      {safeImages.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.thumbStripWrap}
          contentContainerStyle={styles.thumbStrip}
        >
          {safeImages.map((img, idx) => {
            const active = idx === safePage;
            return (
              <TouchableOpacity
                key={`thumb-${idx}`}
                activeOpacity={0.85}
                delayPressIn={0}
                onPress={() => {
                  setPage(idx);
                  try {
                    flatListRef.current?.scrollToOffset({ offset: width * idx, animated: true });
                  } catch {
                    // ignore
                  }
                }}
                style={styles.thumbHitBox}
                accessibilityRole="button"
                accessibilityLabel={`Ver foto ${idx + 1}`}
                accessibilityState={{ selected: active }}
              >
                <View style={[styles.thumbVisual, active && styles.thumbVisualActive]}>
                  <OptimizedImage
                    uri={img}
                    alt={`Miniatura ${idx + 1}`}
                    width={160}
                    style={styles.thumbImg}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    root: {
      backgroundColor: colors.background,
    },
    gallery: {
      position: 'relative',
      backgroundColor: colors.surfaceDim,
    },
    emptyBox: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceDim,
    },
    topScrim: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 38,
    },
    bottomScrim: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 42,
    },
    microGlassFrost: {
      backgroundColor: 'rgba(30, 30, 36, 0.36)',
      borderWidth: 0.9,
      borderColor: 'rgba(255, 255, 255, 0.36)',
      elevation: 0,
    },
    topLeftHitWrap: {
      position: 'absolute',
      top: 0,
      left: 12,
      height: 44,
      justifyContent: 'center',
    },
    storeStatusPillBg: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 11,
      height: 22,
      borderRadius: 11,
    },
    storeStatusRow: {
      height: 44,
      paddingHorizontal: 8.5,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    storeTouchPart: {
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4.5,
    },
    verifiedDot: {
      width: 5.5,
      height: 5.5,
      borderRadius: 3,
      backgroundColor: colors.success,
    },
    storePillText: {
      color: colors.onPrimary,
      fontSize: 10.5,
      lineHeight: 13,
      fontWeight: '600',
      maxWidth: 126,
      textShadowColor: 'rgba(0, 0, 0, 0.48)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    pillDivider: {
      width: 1,
      height: 10,
      backgroundColor: 'rgba(255, 255, 255, 0.30)',
    },
    statusTouchPart: {
      height: 44,
      justifyContent: 'center',
    },
    statusPillText: {
      color: colors.primaryEdge,
      fontSize: 10,
      lineHeight: 13,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
      textShadowColor: 'rgba(0, 0, 0, 0.48)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    heartHitWrap: {
      position: 'absolute',
      top: 4,
      right: 12,
      minWidth: 48,
      minHeight: 44,
      alignItems: 'flex-end',
      justifyContent: 'flex-start',
      paddingTop: 5,
    },
    heartContainer: {
      position: 'relative',
      alignItems: 'center',
      justifyContent: 'center',
    },
    rippleRing: {
      position: 'absolute',
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 1.2,
      borderColor: colors.primaryAccent || colors.primary,
    },
    heartPill: {
      height: 24,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      overflow: 'hidden',
    },
    heartPillCompact: {
      minWidth: 26,
      paddingHorizontal: 6,
    },
    heartPillWithCount: {
      minWidth: 26,
      paddingHorizontal: 8,
    },
    heartCountText: {
      color: colors.onPrimary,
      fontSize: 10.5,
      lineHeight: 13,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
      textShadowColor: 'rgba(0, 0, 0, 0.48)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    tickerPill: {
      position: 'absolute',
      bottom: 10,
      left: 12,
      height: 22,
      maxWidth: 184,
      borderRadius: 11,
      paddingHorizontal: 9,
      justifyContent: 'center',
      overflow: 'hidden',
    },
    tickerInner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5.5,
    },
    tickerDot: {
      width: 5.5,
      height: 5.5,
      borderRadius: 3,
    },
    tickerText: {
      color: colors.onPrimary,
      fontSize: 10.5,
      lineHeight: 13,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
      textShadowColor: 'rgba(0, 0, 0, 0.48)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    counterHitWrap: {
      position: 'absolute',
      bottom: 4,
      right: 12,
      minWidth: 52,
      minHeight: 44,
      alignItems: 'flex-end',
      justifyContent: 'flex-end',
      paddingBottom: 6,
    },
    counterPill: {
      height: 22,
      borderRadius: 11,
      paddingHorizontal: 8.5,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    dotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2.5,
    },
    dotBase: {
      height: 3.5,
      borderRadius: 2,
    },
    dotActive: {
      width: 10,
      backgroundColor: colors.onPrimary,
    },
    dotIdle: {
      width: 3.5,
      backgroundColor: 'rgba(255, 255, 255, 0.45)',
    },
    counterText: {
      color: colors.onPrimary,
      fontSize: 10.5,
      lineHeight: 13,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
      textShadowColor: 'rgba(0, 0, 0, 0.48)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    thumbStripWrap: {
      backgroundColor: colors.background,
    },
    thumbStrip: {
      paddingHorizontal: 12,
      paddingTop: 4,
      paddingBottom: 0,
      gap: 2,
    },
    thumbHitBox: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    thumbVisual: {
      width: 36,
      height: 36,
      borderRadius: 9,
      overflow: 'hidden',
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
    },
    thumbVisualActive: {
      borderWidth: 2,
      borderColor: colors.primary,
    },
    thumbImg: {
      width: '100%',
      height: '100%',
    },
  });

export default ProductGallery;
