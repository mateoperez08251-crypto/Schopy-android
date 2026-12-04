import { Platform } from 'react-native';

const family = Platform.select({ ios: 'System', android: 'Roboto', default: 'System' });

export const typography = {
  family,
  h1: { fontFamily: family, fontSize: 22, fontWeight: '700' },
  h2: { fontFamily: family, fontSize: 18, fontWeight: '700' },
  title: { fontFamily: family, fontSize: 16, fontWeight: '700' },
  body: { fontFamily: family, fontSize: 14, fontWeight: '400' },
  small: { fontFamily: family, fontSize: 12, fontWeight: '400' },
  price: { fontFamily: family, fontSize: 15, fontWeight: '700' },
};
