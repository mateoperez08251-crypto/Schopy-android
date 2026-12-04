import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  Text,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";

const { width: SCREEN_W } = Dimensions.get('window');
const CAROUSEL_W = SCREEN_W - 32; // Restamos el padding del HomeScreen (16px por lado)
const PEEK = 12;
const GAP = 12;
const SIDE_PADDING = PEEK + GAP;
const ITEM_W = CAROUSEL_W - (SIDE_PADDING * 2);
const SNAP_W = ITEM_W + GAP;
const AUTO_MS = 5000;

const SLIDES = [
  {
    id: 'h1',
    bg: '#FF6600',
    kicker: 'Ofertas de la semana',
    title: 'Hasta 70%\nen electrónica',
    copy: 'TVs, teléfonos y más',
    cta: 'Comprar ahora',
    emoji: '📱',
  },
  {
    id: 'h2',
    bg: '#1A1A1A',
    kicker: 'Envío Express',
    title: 'Entrega\nen 24 horas',
    copy: 'Solo en La Vega',
    cta: 'Ver productos',
    emoji: '🚚',
    accent: '#FF6600',
  },
  {
    id: 'h3',
    bg: '#FF3B30',
    kicker: 'Black Friday',
    title: 'Descuentos\nmasivos',
    copy: '24 y 25 noviembre',
    cta: 'Ver ofertas',
    emoji: '🛍️',
  },
  {
    id: 'h4',
    bg: '#00A86B',
    kicker: 'Garantía',
    title: '30 días para\ndevolver',
    copy: 'Sin preguntas',
    cta: 'Conocer más',
    emoji: '🛡️',
  },
];

import { BannerRepository } from '../repositories/BannerRepository';

const getStyles = colors => StyleSheet.create({
  slide: {
    height: 175,
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    overflow: 'hidden',
  },
  deco1: {
    position: 'absolute',
    top: -30,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  deco2: {
    position: 'absolute',
    bottom: -50,
    right: 30,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  left: { flex: 1 },
  kickerWrap: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 20,
  },
  kicker: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 8,
    marginBottom: 2,
    lineHeight: 24,
  },
  copy: { color: '#fff', fontSize: 12, opacity: 0.95 },
  cta: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 10,
  },
  ctaLabel: { color: '#1A1A1A', fontSize: 11.5, fontWeight: '800' },
  ctaOverlay: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  ctaOverlayLabel: { color: '#1A1A1A', fontSize: 11.5, fontWeight: '800' },
  emoji: {
    fontSize: 64,
    transform: [{ rotate: '-12deg' }],
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D5D5D5',
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.primary,
  },
});

const HeroCarousel = ({ slides = SLIDES, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const scrollRef = useRef(null);
  const [firebaseSlides, setFirebaseSlides] = useState([]);

  useEffect(() => {
    const unsubscribe = BannerRepository.subscribeHero(
      (data) => setFirebaseSlides(data),
    );
    return unsubscribe;
  }, []);

  const baseSlides = firebaseSlides.length > 0 ? firebaseSlides : slides;
  const isLoop = baseSlides.length > 1;
  const activeSlides = isLoop 
    ? [baseSlides[baseSlides.length - 1], ...baseSlides, baseSlides[0]]
    : baseSlides;

  const [idx, setIdx] = useState(isLoop ? 1 : 0);
  const idxRef = useRef(isLoop ? 1 : 0);
  const isInitialMount = useRef(true);
  const isScrolling = useRef(false);

  useEffect(() => {
    if (!isLoop) return;
    
    // Forzar la posición correcta cuando la data carga (ej. Firebase)
    // para evitar que el ScrollView salte a 0 y desaparezca la esquina
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ x: idxRef.current * SNAP_W, animated: false });
    }, 50);

    const id = setInterval(() => {
      if (isScrolling.current) return;
      let next = idxRef.current + 1;
      idxRef.current = next;
      setIdx(next);
      scrollRef.current?.scrollTo({ x: next * SNAP_W, animated: true });
    }, AUTO_MS);
    
    return () => {
      clearTimeout(timer);
      clearInterval(id);
    };
  }, [isLoop, baseSlides]);

  const onScrollBegin = () => {
    isScrolling.current = true;
  };

  const onMomentumEnd = (e) => {
    isScrolling.current = false;
    if (!isLoop) return;
    
    const x = e.nativeEvent.contentOffset.x;
    const i = Math.round(x / SNAP_W);
    
    if (i === 0) {
      const realLastIndex = baseSlides.length;
      scrollRef.current?.scrollTo({ x: realLastIndex * SNAP_W, animated: false });
      idxRef.current = realLastIndex;
      setIdx(realLastIndex);
    } else if (i === activeSlides.length - 1) {
      const realFirstIndex = 1;
      scrollRef.current?.scrollTo({ x: realFirstIndex * SNAP_W, animated: false });
      idxRef.current = realFirstIndex;
      setIdx(realFirstIndex);
    } else {
      if (idxRef.current !== i) {
        idxRef.current = i;
        setIdx(i);
      }
    }
  };

  return (
    <View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={onScrollBegin}
        onMomentumScrollEnd={onMomentumEnd}
        decelerationRate="fast"
        snapToInterval={SNAP_W}
        snapToAlignment="start"
        contentContainerStyle={{ paddingHorizontal: SIDE_PADDING, gap: GAP }}
      >
        {activeSlides.map((s, index) => {
          return (
            <TouchableOpacity
              key={`${s.id}-${index}`}
              activeOpacity={0.92}
              onPress={() => onPress?.(s)}
              style={[styles.slide, { width: ITEM_W, height: s.slideHeight || 175, backgroundColor: s.bg || '#000', padding: s.imageUrl ? 0 : 18 }]}
            >
              {s.imageUrl ? (
                <View style={StyleSheet.absoluteFillObject}>
                  <Image
                    source={{ uri: s.imageUrl }}
                    style={StyleSheet.absoluteFillObject}
                    resizeMode="cover"
                    accessible={true}
                    accessibilityRole="image"
                    accessibilityLabel={s.title || s.name || 'Promoción principal Schopy'}
                    alt={s.title || s.name || 'Promoción principal Schopy'}
                  />
                  {s.cta ? (
                    <View style={styles.ctaOverlay}>
                      <Text style={styles.ctaOverlayLabel}>{s.cta}</Text>
                      <Ionicons name="arrow-forward" size={11} color="#1A1A1A" />
                    </View>
                  ) : null}
                </View>
              ) : (
                <>
                  <View style={styles.deco1} />
                  <View style={styles.deco2} />
                  <View style={styles.left}>
                    <View style={[styles.kickerWrap, s.accent && { backgroundColor: 'rgba(255,107,0,0.25)' }]}>
                      <Text style={[styles.kicker, s.accent && { color: s.accent }]}>{s.kicker}</Text>
                    </View>
                    <Text style={styles.title}>{s.title}</Text>
                    <Text style={styles.copy}>{s.copy}</Text>
                    <View style={[styles.cta, s.accent && { backgroundColor: s.accent }]}>
                      <Text style={[styles.ctaLabel, s.accent && { color: '#fff' }]}>{s.cta}</Text>
                      <Ionicons
                        name="arrow-forward"
                        size={11}
                        color={s.accent ? '#fff' : s.bg}
                      />
                    </View>
                  </View>
                  <Text style={styles.emoji}>{s.emoji}</Text>
                </>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <View style={styles.dots}>
        {baseSlides.map((_, i) => {
          let activeDotIndex = idx - 1;
          if (idx === 0) activeDotIndex = baseSlides.length - 1;
          if (idx === activeSlides.length - 1) activeDotIndex = 0;
          return (
            <View
              key={i}
              style={[styles.dot, i === activeDotIndex && styles.dotActive]}
            />
          );
        })}
      </View>
    </View>
  );
};

export default HeroCarousel;
