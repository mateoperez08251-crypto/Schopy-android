import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View, Text, Image, TouchableOpacity, Pressable, StyleSheet,
  ScrollView, Dimensions, Animated, AccessibilityInfo,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius, layout } from '../theme/spacing';
import { BannerRepository } from '../repositories/BannerRepository';


const DOT_SIZE = 6;
const DOT_ACTIVE_W = 20;

const OfertasLocasHero = ({ onPress, data }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const scrollRef = useRef(null);
  const activeIndexRef = useRef(0);
  const [containerWidth, setContainerWidth] = useState(
    Dimensions.get('window').width - layout.screenPadding * 2,
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [firebaseBanners, setFirebaseBanners] = useState([]);
  const [reduceMotion, setReduceMotion] = useState(false);
  const dotAnims = useRef([]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    const unsubscribe = BannerRepository.subscribeOfertas(
      (data) => setFirebaseBanners(data.map(doc => ({
        ...doc,
        image: { uri: doc.imageUrl },
      }))),
    );
    return unsubscribe;
  }, []);

  const activeBanners = data || firebaseBanners;

  // Re-initialize dot animations when banner count changes
  if (dotAnims.current.length !== activeBanners.length) {
    dotAnims.current = activeBanners.map((_, i) => new Animated.Value(i === 0 ? 1 : 0));
  }

  // CTA press scale — shared (only one slide visible at a time)
  const ctaScale = useRef(new Animated.Value(1)).current;
  const onCtaPressIn = useCallback(() => {
    if (reduceMotion) return;
    Animated.spring(ctaScale, { toValue: 0.93, useNativeDriver: true, tension: 220, friction: 10 }).start();
  }, [ctaScale, reduceMotion]);
  const onCtaPressOut = useCallback(() => {
    if (reduceMotion) return;
    Animated.spring(ctaScale, { toValue: 1, useNativeDriver: true, tension: 220, friction: 10 }).start();
  }, [ctaScale, reduceMotion]);

  const animateDots = useCallback((index) => {
    dotAnims.current.forEach((anim, i) => {
      const target = i === index ? 1 : 0;
      if (reduceMotion) {
        anim.setValue(target);
      } else {
        Animated.spring(anim, {
          toValue: target,
          useNativeDriver: false,
          tension: 220,
          friction: 20,
        }).start();
      }
    });
  }, [reduceMotion]);

  const goToIndex = useCallback((index) => {
    activeIndexRef.current = index;
    setActiveIndex(index);
    animateDots(index);
    scrollRef.current?.scrollTo({ x: index * containerWidth, animated: true });
  }, [containerWidth, animateDots]);

  useEffect(() => {
    if (activeBanners.length === 0) return;
    const interval = setInterval(() => {
      const next = (activeIndexRef.current + 1) % activeBanners.length;
      goToIndex(next);
    }, 5000);
    return () => clearInterval(interval);
  }, [activeBanners.length, goToIndex]);

  if (activeBanners.length === 0) return null;

  const handleMomentumEnd = (e) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / containerWidth);
    if (index !== activeIndexRef.current) goToIndex(index);
  };

  return (
    <View
      style={[styles.wrapper]}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
      >
        {activeBanners.map((banner, index) => {
          const isTextBanner = !banner.imageUrl && !!banner.bg;
          const accentColor = banner.bg || colors.primary;
          const ctaColor = isTextBanner ? accentColor : (banner.color || colors.primary);

          return (
            <TouchableOpacity
              key={banner.id || index}
              style={[styles.card, { width: containerWidth }]}
              activeOpacity={0.92}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={banner.title || 'Ver oferta'}
            >
              {isTextBanner ? (
                /* ── Color + Texto banner ── */
                <>
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: accentColor }]} />
                  {!!banner.emoji && (
                    <Text style={styles.bgEmoji}>{banner.emoji}</Text>
                  )}
                </>
              ) : (
                /* ── Imagen banner ── */
                <>
                  <Image
                    source={banner.image}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                    accessible={true}
                    accessibilityRole="image"
                    accessibilityLabel={banner.title || 'Banner promocional Schopy'}
                    alt={banner.title || 'Banner promocional Schopy'}
                  />
                  <LinearGradient
                    colors={
                      banner.hasOwnText
                        ? ['transparent', 'rgba(0,0,0,0.42)']
                        : ['transparent', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.76)']
                    }
                    locations={banner.hasOwnText ? [0.4, 1] : [0, 0.4, 1]}
                    style={StyleSheet.absoluteFill}
                  />
                </>
              )}

              <View style={styles.body}>
                {/* Top: kicker (text banners) o tag+discount (image banners) */}
                {isTextBanner ? (
                  !!banner.kicker && (
                    <Text style={styles.kicker}>{banner.kicker}</Text>
                  )
                ) : (
                  !banner.hasOwnText && (
                    <View style={styles.topRow}>
                      <View style={[styles.tag, { backgroundColor: ctaColor }]}>
                        <Ionicons name="flash" size={10} color="#fff" />
                        <Text style={styles.tagLabel}>{banner.tag || 'DESTACADO'}</Text>
                      </View>
                      {!!banner.discount && (
                        <View style={[styles.badge, { backgroundColor: ctaColor }]}>
                          <Text style={styles.badgeValue}>{banner.discount}</Text>
                          <Text style={styles.badgeOff}> OFF</Text>
                        </View>
                      )}
                    </View>
                  )
                )}

                {/* Bottom content */}
                <View style={styles.bottom}>
                  {isTextBanner ? (
                    <>
                      {!!banner.title && (
                        <Text style={styles.title} numberOfLines={2}>{banner.title}</Text>
                      )}
                      {!!banner.copy && (
                        <Text style={styles.subtitle} numberOfLines={2}>{banner.copy}</Text>
                      )}
                    </>
                  ) : (
                    !banner.hasOwnText && (
                      <>
                        {!!banner.title && (
                          <Text style={styles.title} numberOfLines={1}>{banner.title}</Text>
                        )}
                        {!!banner.subtitle && (
                          <Text style={styles.subtitle} numberOfLines={2}>{banner.subtitle}</Text>
                        )}
                      </>
                    )
                  )}

                  <View style={styles.bottomRow}>
                    <Pressable
                      onPressIn={onCtaPressIn}
                      onPressOut={onCtaPressOut}
                      onPress={onPress}
                      accessibilityRole="button"
                      accessibilityLabel={banner.cta || banner.ctaText || 'Explorar'}
                    >
                      <Animated.View style={[
                        styles.cta,
                        { transform: [{ scale: ctaScale }] },
                        isTextBanner && styles.ctaText,
                      ]}>
                        <Text style={[styles.ctaLabel, { color: isTextBanner ? '#fff' : ctaColor }]}>
                          {banner.cta || banner.ctaText || 'Explorar'}
                        </Text>
                        <Ionicons name="arrow-forward" size={13} color={isTextBanner ? '#fff' : ctaColor} />
                      </Animated.View>
                    </Pressable>

                    {activeBanners.length > 1 && (
                      <View style={styles.dots}>
                        {activeBanners.map((_, i) => {
                          const width = dotAnims.current[i]?.interpolate({
                            inputRange: [0, 1],
                            outputRange: [DOT_SIZE, DOT_ACTIVE_W],
                          });
                          const opacity = dotAnims.current[i]?.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.45, 1],
                          });
                          const bgColor = dotAnims.current[i]?.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['rgba(255,255,255,0.55)', '#fff'],
                          });
                          return (
                            <Animated.View
                              key={i}
                              style={[
                                styles.dot,
                                { width, opacity, backgroundColor: bgColor },
                              ]}
                            />
                          );
                        })}
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const getStyles = (colors) => StyleSheet.create({
  wrapper: {
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  card: {
    height: 185,
    backgroundColor: colors.shadow,
  },
  body: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  tagLabel: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: colors.primary,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  badgeValue: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: -0.3,
  },
  badgeOff: {
    color: 'rgba(255,255,255,0.82)',
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 0.6,
  },
  bottom: {
    gap: spacing.sm,
  },
  title: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 22,
    letterSpacing: -0.5,
    lineHeight: 26,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: radius.pill,
  },
  ctaLabel: {
    fontWeight: '800',
    fontSize: 12,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  bgEmoji: {
    position: 'absolute',
    right: -8,
    bottom: -12,
    fontSize: 80,
    opacity: 0.8,
    transform: [{ rotate: '-12deg' }],
  },
  kicker: {
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  ctaText: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
});

export default OfertasLocasHero;
