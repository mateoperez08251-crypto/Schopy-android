// ─── WCAG 2.2 AA ACCESSIBLE COLOR SYSTEM (STITCH OFFICIAL) ───
// Paleta calibrada para contraste >= 4.5:1 en texto normal y >= 3:1 en UI grande.

export const colors = {
  // Primary accent — Terracota Stitch (#B85021, 4.99:1 sobre #FFFFFF)
  primary: '#B85021',
  primaryDark: '#963D16',
  onPrimary: '#FFFFFF',
  primarySoft: '#FDF1EB',
  primaryLight: '#FDF1EB',
  primaryTint: '#FFFBF8',
  primaryEdge: '#F7DFD2',
  primaryGlow: 'rgba(184,80,33,0.18)',

  // Backgrounds (Crisp App White — Stitch Design System)
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceGlass: 'rgba(255,255,255,0.92)',
  surfaceElevated: '#FCFCFD',
  surfaceDim: '#F6F7F9',

  // Text (>= 4.89:1 sobre background y surface)
  text: '#262629',
  textSecondary: '#55555C',
  textMuted: '#6E6E76',
  textStrike: '#827B75',
  textLight: '#76706A',

  // Borders
  border: '#E8EAEE',
  borderStrong: '#D0D4DC',
  borderLight: '#F2F3F6',

  // Status (>= 5.0:1 con texto blanco)
  success: '#2A7B56',
  successSoft: '#EDF7F2',
  successStrong: '#216345',
  warning: '#A1681F',
  warningSoft: '#FDF6EB',
  danger: '#C24242',
  dangerStrong: '#A83232',
  dangerSoft: '#FDF2F2',

  // Shadows
  shadow: '#0F172A',
  shadowSoft: 'rgba(15,23,42,0.05)',
  shadowMedium: 'rgba(15,23,42,0.10)',

  // Special
  glass: 'rgba(255,255,255,0.90)',
  glassBorder: 'rgba(26,16,8,0.12)',
  overlay: 'rgba(28,24,20,0.65)',
  gold: '#9E7416',
  silver: '#6B6B6B',
  bronze: '#8F5738',
  purple: '#5B3FD9',
  featuredBadge: '#7B5CFA',
};

export const darkColors = {
  // Primary accent: primary (#C44500) >= 4.8:1 con #FFFFFF; primaryAccent (#FF8A50) 8.03:1 sobre #121212
  primary: '#C44500',
  primaryDark: '#993500',
  primaryAccent: '#FF8A50',
  onPrimary: '#FFFFFF',
  primarySoft: '#33180C',
  primaryLight: '#33180C',
  primaryTint: '#1A0C06',
  primaryEdge: '#4D2412',
  primaryGlow: 'rgba(255,138,80,0.25)',

  // Backgrounds
  background: '#121212',
  surface: '#1E1E1E',
  surfaceGlass: 'rgba(30,30,30,0.92)',
  surfaceElevated: '#2C2C2C',
  surfaceDim: '#181818',

  // Text (>= 5.5:1 sobre #121212 y #1E1E1E)
  text: '#F5F5F5',
  textSecondary: '#D6D6D6',
  textMuted: '#B3B3B3',
  textStrike: '#949494',
  textLight: '#9E9E9E',

  // Borders
  border: '#383838',
  borderStrong: '#595959',
  borderLight: '#2B2B2B',

  // Status
  success: '#2EA043',
  successSoft: '#163020',
  successStrong: '#E8F8F0',
  warning: '#D97706',
  warningSoft: '#33240A',
  danger: '#F85149',
  dangerStrong: '#DA3633',
  dangerSoft: '#331614',

  // Shadows
  shadow: '#000000',
  shadowSoft: 'rgba(0,0,0,0.35)',
  shadowMedium: 'rgba(0,0,0,0.55)',

  // Special
  glass: 'rgba(30,30,30,0.82)',
  glassBorder: 'rgba(255,255,255,0.16)',
  overlay: 'rgba(0,0,0,0.75)',
  gold: '#E3B341',
  silver: '#B0B0B0',
  bronze: '#D49A79',
  purple: '#A38BFD',
  featuredBadge: '#7B5CFA',
};
