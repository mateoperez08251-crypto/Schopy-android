import React from 'react';
import OptimizedImage from './OptimizedImage';

const SafeImage = ({
  uri,
  alt,
  accessibilityLabel,
  decorative = false,
  style,
  fallbackColor = '#EDEAE6',
  ...rest
}) => (
  <OptimizedImage
    uri={uri}
    alt={alt}
    accessibilityLabel={accessibilityLabel}
    decorative={decorative}
    style={style}
    fallbackColor={fallbackColor}
    {...rest}
  />
);

export default SafeImage;
