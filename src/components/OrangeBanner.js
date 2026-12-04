import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";

const OrangeBanner = (
  {
    kicker = 'Ofertas de la semana',
    title = 'Hasta 70%\nen electrónica',
    copy = 'TVs, teléfonos y más',
    emoji = '📱',
    ctaLabel = 'Comprar ahora',
    onPress,
  }
) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity style={styles.wrap} activeOpacity={0.9} onPress={onPress}>
      <View style={styles.deco1} />
      <View style={styles.deco2} />
      <View style={styles.left}>
        <View style={styles.kickerWrap}>
          <Text style={styles.kicker}>{kicker}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.copy}>{copy}</Text>
        <View style={styles.cta}>
          <Text style={styles.ctaLabel}>{ctaLabel}</Text>
          <Ionicons name="arrow-forward" size={11} color={colors.primary} />
        </View>
      </View>
      <Text style={styles.emoji}>{emoji}</Text>
    </TouchableOpacity>
  );
};

const getStyles = colors => StyleSheet.create({
  wrap: {
    backgroundColor: colors.primary,
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  deco1: {
    position: 'absolute',
    top: -30,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  deco2: {
    position: 'absolute',
    bottom: -50,
    right: 30,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.10)',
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
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 8,
    marginBottom: 2,
    lineHeight: 22,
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
  ctaLabel: { color: colors.primary, fontSize: 11.5, fontWeight: '800' },
  emoji: {
    fontSize: 60,
    transform: [{ rotate: '-12deg' }],
  },
});

export default OrangeBanner;
