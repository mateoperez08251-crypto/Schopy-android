import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView, Dimensions } from 'react-native';
import { BannerRepository } from '../repositories/BannerRepository';
import { Ionicons } from '@expo/vector-icons';
import AIBadge from './AIBadge';
import OptimizedImage from './OptimizedImage';

const DynamicBanner = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = BannerRepository.subscribeDynamic(
      (data) => { setBanners(data); setLoading(false); },
      ()     => { setLoading(false); },
    );
    return unsubscribe;
  }, []);

  if (loading || banners.length === 0) return null;

  return (
    <View style={{ marginVertical: 12 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={Dimensions.get('window').width - 32} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
        {banners.map((banner) => (
          <TouchableOpacity key={banner.id} style={styles.container} activeOpacity={0.9}>
            <OptimizedImage
              uri={banner.imageUrl}
              alt={banner.name || 'Banner dinámico promocional'}
              width={900}
              style={styles.image}
            />
            <View style={styles.overlay}>
              {(banner.aiGenerated || banner.subtitle === 'Generado por IA') && (
                <AIBadge label="Contenido generado con IA" style={{ marginBottom: 8 }} />
              )}
              <Text style={styles.title}>{banner.name}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: Dimensions.get('window').width - 32,
    height: 180,
    borderRadius: 20,
    backgroundColor: '#000',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  image: {
    width: '100%',
    height: '100%',
    opacity: 0.7,
  },
  overlay: {
    position: 'absolute',
    left: 0, right: 0, top: 0, bottom: 0,
    padding: 20,
    justifyContent: 'flex-end',
  },
  badge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: '#FF6B00',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginTop: 4,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  ctaText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});

export default DynamicBanner;
