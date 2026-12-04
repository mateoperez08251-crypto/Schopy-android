import React, { useMemo } from 'react';
import { Image, Platform, View } from 'react-native';
import { optimizeImageUrl } from '../utils/imageOptimizer';

/**
 * Componente de imagen con texto alternativo obligatorio (WCAG 2.2 AA),
 * optimización WebP/AVIF y carga diferida (lazy loading) en Web.
 */
const OptimizedImage = React.memo(
  ({
    uri,
    source,
    alt,
    accessibilityLabel,
    decorative = false,
    width = 600,
    quality = 80,
    format = 'webp',
    priority = false,
    style,
    fallbackColor = '#EDEAE6',
    ...rest
  }) => {
    const resolvedSource = useMemo(() => {
      if (source && typeof source === 'object' && source.uri) {
        const optimized = optimizeImageUrl(source.uri, { width, quality, format });
        return optimized ? { ...source, uri: optimized } : null;
      }
      if (source != null) {
        return source;
      }
      if (typeof uri === 'string' && uri.trim() !== '') {
        const optimized = optimizeImageUrl(uri, { width, quality, format });
        return optimized ? { uri: optimized } : null;
      }
      return null;
    }, [source, uri, width, quality, format]);

    if (!resolvedSource) {
      return (
        <View
          style={[style, { backgroundColor: fallbackColor }]}
          accessible={!decorative}
          accessibilityLabel={decorative ? undefined : alt || accessibilityLabel || 'Imagen no disponible'}
        />
      );
    }

    const label = decorative
      ? ''
      : String(alt || accessibilityLabel || 'Imagen ilustrativa en Schopy').trim();

    const webProps =
      Platform.OS === 'web'
        ? {
            loading: priority ? 'eager' : 'lazy',
            decoding: 'async',
          }
        : {};

    return (
      <Image
        source={resolvedSource}
        style={style}
        alt={label}
        accessible={!decorative}
        accessibilityRole={decorative ? undefined : 'image'}
        accessibilityLabel={decorative ? undefined : label}
        {...webProps}
        {...rest}
      />
    );
  }
);

export default OptimizedImage;
