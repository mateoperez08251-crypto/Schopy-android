import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeProvider';

const SIDE_PADDING = 20;
const GAP = 12;

const STITCH_HERO_SLIDES = [
  {
    id: 'stitch-envio-rapido',
    image: require('../../assets/brand/hero-envio-rapido.jpg'),
    badge: 'ENVÍO RÁPIDO RD',
    title: 'Recibe hoy en Santo Domingo',
    subtitle: 'Envío gratis desde RD$ 1,500',
    cta: 'Ver ofertas',
    variant: 'primary',
    alt: 'Entrega rápida en República Dominicana',
  },
  {
    id: 'stitch-compra-protegida',
    image: require('../../assets/brand/hero-confianza-rd.jpg'),
    badge: 'COMPRA PROTEGIDA',
    title: 'Tiendas verificadas en RD',
    subtitle: '30 días de devolución garantizada',
    cta: 'Explorar tiendas',
    variant: 'dark',
    alt: 'Tiendas verificadas en República Dominicana',
  },
  {
    id: 'stitch-moda-hogar',
    image: require('../../assets/brand/hero-moda-ofertas.jpg'),
    badge: 'MODA Y HOGAR',
    title: 'Novedades seleccionadas',
    subtitle: 'Precios claros en RD$ sin cargos ocultos',
    cta: 'Ver catálogo',
    variant: 'soft',
    alt: 'Novedades seleccionadas en moda y hogar',
  },
];

const buildLoop = (arr) => {
  if (arr.length < 2) return arr;
  return [arr[arr.length - 1], ...arr, arr[0]];
};

const HeroPromoCarousel = ({ onPress }) => {
  const { colors } = useTheme();
  const isFocused = useIsFocused();
  const { width: windowWidth } = useWindowDimensions();
  const slideW = Math.max(260, windowWidth - SIDE_PADDING * 2);
  const snapW = slideW + GAP;
  const scrollRef = useRef(null);
  const idxRef = useRef(0);
  const autoTimer = useRef(null);
  const [idx, setIdx] = useState(0);

  const slides = STITCH_HERO_SLIDES;
  const canLoop = slides.length >= 2;
  const displaySlides = useMemo(() => (canLoop ? buildLoop(slides) : slides), [canLoop, slides]);

  const scrollToLoopIdx = useCallback(
    (loopIdx, animated = true) => {
      scrollRef.current?.scrollTo({ x: loopIdx * snapW, animated });
    },
    [snapW]
  );

  const goTo = useCallback(
    (realIdx) => {
      idxRef.current = realIdx;
      setIdx(realIdx);
      const loopIdx = canLoop ? realIdx + 1 : realIdx;
      scrollToLoopIdx(loopIdx);
    },
    [scrollToLoopIdx, canLoop]
  );

  useEffect(() => {
    if (canLoop) {
      const timer = setTimeout(() => {
        scrollToLoopIdx(idxRef.current + 1, false);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [canLoop, scrollToLoopIdx]);

  useEffect(() => {
    if (autoTimer.current) {
      clearInterval(autoTimer.current);
      autoTimer.current = null;
    }
    if (!isFocused || slides.length < 2) return undefined;
    autoTimer.current = setInterval(() => {
      goTo((idxRef.current + 1) % slides.length);
    }, 5000);
    return () => {
      if (autoTimer.current) {
        clearInterval(autoTimer.current);
        autoTimer.current = null;
      }
    };
  }, [isFocused, slides.length, goTo]);

  const onScrollBegin = () => {
    if (autoTimer.current) clearInterval(autoTimer.current);
  };

  const onMomentumEnd = (e) => {
    const loopIdx = Math.round(e.nativeEvent.contentOffset.x / snapW);

    if (canLoop) {
      if (loopIdx <= 0) {
        const realLast = slides.length - 1;
        idxRef.current = realLast;
        setIdx(realLast);
        scrollToLoopIdx(slides.length, false);
      } else if (loopIdx >= displaySlides.length - 1) {
        idxRef.current = 0;
        setIdx(0);
        scrollToLoopIdx(1, false);
      } else {
        const realIdx = loopIdx - 1;
        if (realIdx !== idxRef.current) {
          idxRef.current = realIdx;
          setIdx(realIdx);
        }
      }
    } else if (loopIdx !== idxRef.current) {
      idxRef.current = loopIdx;
      setIdx(loopIdx);
    }

    if (autoTimer.current) {
      clearInterval(autoTimer.current);
      autoTimer.current = null;
    }
    if (isFocused && slides.length >= 2) {
      autoTimer.current = setInterval(() => {
        goTo((idxRef.current + 1) % slides.length);
      }, 5000);
    }
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView
        ref={scrollRef}
        horizontal
        style={styles.carouselScroll}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={snapW}
        snapToAlignment="start"
        onScrollBeginDrag={onScrollBegin}
        onMomentumScrollEnd={onMomentumEnd}
        contentContainerStyle={{ paddingHorizontal: SIDE_PADDING, gap: GAP }}
      >
        {displaySlides.map((s, i) => {
          const isSoft = s.variant === 'soft';
          const cardBg =
            s.variant === 'dark'
              ? colors.primaryDark
              : isSoft
              ? colors.primarySoft
              : colors.primary;
          const badgeBg = isSoft ? colors.primary : '#FFFFFF';
          const badgeColor = isSoft ? '#FFFFFF' : colors.primary;
          const titleColor = isSoft ? colors.text : '#FFFFFF';
          const subtitleColor = isSoft
            ? colors.textSecondary
            : 'rgba(255,255,255,0.9)';
          const ctaBg = isSoft ? colors.primary : '#FFFFFF';
          const ctaColor = isSoft ? '#FFFFFF' : colors.primary;

          return (
            <TouchableOpacity
              key={`${s.id}-${i}`}
              activeOpacity={0.92}
              onPress={() => onPress?.(s)}
              style={[
                styles.card,
                { width: slideW, backgroundColor: cardBg },
                isSoft && { borderWidth: 1, borderColor: colors.primaryEdge },
              ]}
            >
              <View style={styles.leftCol}>
                <View style={[styles.badgePill, { backgroundColor: badgeBg }]}>
                  <Text style={[styles.badgeText, { color: badgeColor }]}>
                    {s.badge}
                  </Text>
                </View>

                <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>
                  {s.title}
                </Text>

                <Text
                  style={[styles.subtitle, { color: subtitleColor }]}
                  numberOfLines={1}
                >
                  {s.subtitle}
                </Text>

                <View style={[styles.ctaPill, { backgroundColor: ctaBg }]}>
                  <Text style={[styles.ctaText, { color: ctaColor }]}>
                    {s.cta}
                  </Text>
                </View>
              </View>

              <View style={styles.rightCol}>
                <Image
                  source={s.image}
                  alt={s.alt}
                  accessibilityLabel={s.alt}
                  style={styles.heroImg}
                  resizeMode="cover"
                  accessible={true}
                  accessibilityRole="image"
                />
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {slides.length > 1 && (
        <View style={styles.dots}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === idx
                  ? { width: 18, backgroundColor: colors.primary }
                  : { width: 6, backgroundColor: colors.borderStrong },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  carouselScroll: {
    height: 176,
    flexGrow: 0,
  },
  card: {
    height: 176,
    borderRadius: 24,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'stretch',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  leftCol: {
    flex: 7,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 4,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 50,
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '400',
  },
  ctaPill: {
    minHeight: 32,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginTop: 2,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  rightCol: {
    flex: 5,
    height: 176,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  heroImg: {
    width: '100%',
    height: 176,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
});

export default React.memo(HeroPromoCarousel);
