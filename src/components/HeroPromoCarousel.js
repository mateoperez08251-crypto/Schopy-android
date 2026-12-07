import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View, Text, Image, TouchableOpacity, ScrollView,
  StyleSheet, Dimensions, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { BannerRepository } from '../repositories/BannerRepository';

const { width: SCREEN_W } = Dimensions.get('window');
const CAROUSEL_W = SCREEN_W - 32; // Restamos el padding del HomeScreen (16px por lado)
const PEEK = 12;
const GAP = 12;
const SIDE_PADDING = PEEK + GAP;
const SLIDE_W = CAROUSEL_W - (SIDE_PADDING * 2);
const SNAP_W = SLIDE_W + GAP;

const BRAND_BANNERS = {
  confianza: require('../../assets/brand/hero-confianza-rd.jpg'),
  envio: require('../../assets/brand/hero-envio-rapido.jpg'),
  moda: require('../../assets/brand/hero-moda-ofertas.jpg'),
};

const FALLBACK = [
  {
    id: 'h1',
    bg: '#BF4300',
    localImage: BRAND_BANNERS.confianza,
    kicker: 'Compra protegida en RD',
    title: 'Tiendas reales,\nprecios claros',
    copy: '30 días de devolución garantizada',
    cta: 'Explorar ahora',
    darkText: false,
  },
  {
    id: 'h2',
    bg: '#1F1B18',
    localImage: BRAND_BANNERS.envio,
    kicker: 'Envío rápido RD',
    title: 'Recibe seguro\nen tu puerta',
    copy: 'Envío gratis desde RD$1,500',
    cta: 'Ver ofertas',
    darkText: false,
  },
  {
    id: 'h3',
    bg: '#FFF3EC',
    localImage: BRAND_BANNERS.moda,
    kicker: 'Moda & Lifestyle',
    title: 'Novedades que\nvan contigo',
    copy: 'Estilo fresco sin cargos ocultos',
    cta: 'Descubrir',
    darkText: true,
  },
];

const styles = StyleSheet.create({
  card: {
    height: 185,
    borderRadius: 18,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  circle1: {
    position: 'absolute',
    top: -35,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.13)',
  },
  circle2: {
    position: 'absolute',
    bottom: -45,
    right: 40,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  left: {
    flex: 1,
    gap: 6,
  },
  kickerPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 20,
  },
  kickerText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  title: {
    color: '#fff',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 24,
  },
  copy: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11.5,
    fontWeight: '500',
  },
  ctaBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 2,
  },
  ctaLabel: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  right: {
    width: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 72,
    transform: [{ rotate: '-12deg' }],
  },
  productImg: {
    width: 110,
    height: 130,
    transform: [{ rotate: '-8deg' }, { translateY: -8 }],
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  ctaOverlay: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
  },
  ctaOverlayLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1A1A1A',
  },
});

/**
 * Construye un array extendido: [último, ...originales, primero]
 * para permitir scroll infinito en ambas direcciones.
 */
const buildLoop = (arr) => {
  if (arr.length < 2) return arr;
  return [arr[arr.length - 1], ...arr, arr[0]];
};

const HeroPromoCarousel = ({ onPress }) => {
  const { colors } = useTheme();
  const scrollRef = useRef(null);
  const idxRef = useRef(0);          // índice real (0..len-1)
  const isScrolling = useRef(false);
  const autoTimer = useRef(null);
  const [idx, setIdx] = useState(0);
  const [banners, setBanners] = useState([]);

  useEffect(() => {
    const unsub = BannerRepository.subscribeHero(
      (data) => setBanners(data.map(doc => ({
        ...doc,
        image: doc.imageUrl ? { uri: doc.imageUrl } : null,
      }))),
    );
    return unsub;
  }, []);

  const slides = banners.length > 0 ? banners : FALLBACK;
  const looped = buildLoop(slides);
  const canLoop = slides.length >= 2;

  // Dot animations
  const dotAnims = useRef([]);
  if (dotAnims.current.length !== slides.length) {
    dotAnims.current = slides.map((_, i) => new Animated.Value(i === 0 ? 1 : 0));
  }

  const animateDots = useCallback((i) => {
    dotAnims.current.forEach((anim, j) => {
      Animated.spring(anim, {
        toValue: i === j ? 1 : 0,
        useNativeDriver: false,
        tension: 240,
        friction: 22,
      }).start();
    });
  }, []);

  // Posicionar al slide correcto en el array con loop (offset +1)
  const scrollToLoopIdx = useCallback((loopIdx, animated = true) => {
    scrollRef.current?.scrollTo({ x: loopIdx * SNAP_W, animated });
  }, []);

  const goTo = useCallback((realIdx) => {
    idxRef.current = realIdx;
    setIdx(realIdx);
    animateDots(realIdx);
    // En el array con loop, el realIdx 0 corresponde a posición 1
    const loopIdx = canLoop ? realIdx + 1 : realIdx;
    scrollToLoopIdx(loopIdx);
  }, [animateDots, scrollToLoopIdx, canLoop]);

  // Forzar la posición correcta al montar o cuando los datos de Firebase cargan
  useEffect(() => {
    if (canLoop) {
      const timer = setTimeout(() => {
        scrollToLoopIdx(idxRef.current + 1, false);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [canLoop, scrollToLoopIdx, banners]);

  // Auto-play
  useEffect(() => {
    if (slides.length < 2) return;
    autoTimer.current = setInterval(() => {
      goTo((idxRef.current + 1) % slides.length);
    }, 5000);
    return () => clearInterval(autoTimer.current);
  }, [slides.length, goTo]);

  const onScrollBegin = () => {
    isScrolling.current = true;
    // Pausar autoplay mientras el usuario desliza
    if (autoTimer.current) clearInterval(autoTimer.current);
  };

  const onMomentumEnd = (e) => {
    isScrolling.current = false;
    const loopIdx = Math.round(e.nativeEvent.contentOffset.x / SNAP_W);

    if (canLoop) {
      // Si se fue al clon del último (posición 0) → saltar al real
      if (loopIdx <= 0) {
        const realLast = slides.length - 1;
        idxRef.current = realLast;
        setIdx(realLast);
        animateDots(realLast);
        scrollToLoopIdx(slides.length, false); // posición real del último
        return;
      }
      // Si se fue al clon del primero (última posición) → saltar al real
      if (loopIdx >= looped.length - 1) {
        idxRef.current = 0;
        setIdx(0);
        animateDots(0);
        scrollToLoopIdx(1, false); // posición real del primero
        return;
      }
      // Slide normal
      const realIdx = loopIdx - 1;
      if (realIdx !== idxRef.current) {
        idxRef.current = realIdx;
        setIdx(realIdx);
        animateDots(realIdx);
      }
    } else {
      if (loopIdx !== idxRef.current) {
        idxRef.current = loopIdx;
        setIdx(loopIdx);
        animateDots(loopIdx);
      }
    }

    // Reiniciar autoplay
    if (autoTimer.current) clearInterval(autoTimer.current);
    autoTimer.current = setInterval(() => {
      goTo((idxRef.current + 1) % slides.length);
    }, 5000);
  };

  const displaySlides = canLoop ? looped : slides;

  return (
    <View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={SNAP_W}
        snapToAlignment="start"
        onScrollBeginDrag={onScrollBegin}
        onMomentumScrollEnd={onMomentumEnd}
        contentContainerStyle={{ paddingHorizontal: SIDE_PADDING, gap: GAP }}
      >
        {displaySlides.map((s, i) => {
          const isImg = !!s.imageUrl && !s.bg;
          const hasLocalBg = !!s.localImage;
          const bg = s.bg || colors.primary;
          const isDarkText = !!s.darkText;

          return (
            <TouchableOpacity
              key={`${s.id || i}-${i}`}
              activeOpacity={0.9}
              onPress={() => onPress?.(s)}
              style={[styles.card, { width: SLIDE_W, backgroundColor: isImg ? '#111' : bg }]}
            >
              {/* Local unified brand hero photo */}
              {hasLocalBg && (
                <Image
                  source={s.localImage}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel={s.title || s.name || 'Banner oficial Schopy'}
                  alt={s.title || s.name || 'Banner oficial Schopy'}
                />
              )}

              {/* Decorative circles (solo para slides de color plano sin foto) */}
              {!isImg && !hasLocalBg && (
                <>
                  <View style={styles.circle1} />
                  <View style={styles.circle2} />
                </>
              )}

              {isImg ? (
                /* Full image banner from Firestore */
                <>
                  <Image
                    source={{ uri: s.imageUrl }}
                    style={[StyleSheet.absoluteFill, s.imageScale && s.imageScale !== 1 && { transform: [{ scale: s.imageScale }] }]}
                    resizeMode="cover"
                    accessible={true}
                    accessibilityRole="image"
                    accessibilityLabel={s.title || s.name || 'Banner promocional'}
                    alt={s.title || s.name || 'Banner promocional'}
                  />
                </>
              ) : (
                /* Photo + text or color + text layout */
                <>
                  {/* Left: text content */}
                  <View style={[styles.left, hasLocalBg && { maxWidth: '58%' }]}>
                    {!!s.kicker && (
                      <View style={[
                        styles.kickerPill,
                        isDarkText && { backgroundColor: 'rgba(191,67,0,0.14)' },
                      ]}>
                        <Text style={[
                          styles.kickerText,
                          isDarkText && { color: '#993500' },
                        ]}>
                          {s.kicker.toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <Text
                      style={[styles.title, isDarkText && { color: '#1F1F1F' }]}
                      numberOfLines={3}
                    >
                      {s.title || s.name}
                    </Text>
                    {!!s.copy && (
                      <Text
                        style={[styles.copy, isDarkText && { color: '#4A4A4A' }]}
                        numberOfLines={2}
                      >
                        {s.copy}
                      </Text>
                    )}
                    <TouchableOpacity
                      style={[
                        styles.ctaBtn,
                        isDarkText && { backgroundColor: '#BF4300' },
                      ]}
                      activeOpacity={0.85}
                      onPress={() => onPress?.(s)}
                    >
                      <Text style={[
                        styles.ctaLabel,
                        { color: isDarkText ? '#fff' : (bg === '#1F1B18' ? '#1F1B18' : '#BF4300') },
                      ]}>
                        {s.cta || 'Ver ahora'}
                      </Text>
                      <Ionicons
                        name="arrow-forward"
                        size={11}
                        color={isDarkText ? '#fff' : (bg === '#1F1B18' ? '#1F1B18' : '#BF4300')}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Right: solo si NO es foto full-bleed */}
                  {!hasLocalBg && (
                    <View style={styles.right}>
                      {s.image ? (
                        <Image
                          source={s.image}
                          style={styles.productImg}
                          resizeMode="contain"
                          accessible={true}
                          accessibilityRole="image"
                          accessibilityLabel={s.title || s.name || 'Producto promocional'}
                          alt={s.title || s.name || 'Producto promocional'}
                        />
                      ) : (
                        <Text style={styles.emoji}>{s.emoji || '🛍️'}</Text>
                      )}
                    </View>
                  )}
                </>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Dots */}
      {slides.length > 1 && (
        <View style={styles.dots}>
          {slides.map((_, i) => {
            const w = dotAnims.current[i]?.interpolate({
              inputRange: [0, 1], outputRange: [6, 18],
            });
            const dotBg = dotAnims.current[i]?.interpolate({
              inputRange: [0, 1], outputRange: ['#D5D5D5', colors.primary],
            });
            return (
              <Animated.View
                key={i}
                style={[styles.dot, { width: w, backgroundColor: dotBg }]}
              />
            );
          })}
        </View>
      )}
    </View>
  );
};

export default HeroPromoCarousel;
