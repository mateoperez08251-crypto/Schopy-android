import { LEGAL_POLICY_VERSION } from '../../config/legalPolicies';
import { DEFAULT_TRACKING_CONSENT } from '../../utils/consentManager';

export const createSettingsSlice = (set, get) => ({
  language: 'es',
  currency: 'DOP',
  // Privacidad por defecto: sin marketing ni correos promocionales pre-activados
  notifications: {
    push: true,
    orders: true,
    email: false,
    promos: false,
  },
  security: {
    biometric: false,
    twoFactor: false,
  },
  // Bloqueo estricto de rastreadores hasta consentimiento explícito
  trackingConsent: { ...DEFAULT_TRACKING_CONSENT },
  darkMode: false,
  cacheSize: '24 MB',

  setLanguage: (lang) => set({ language: lang }),
  setCurrency: (cur) => set({ currency: cur }),
  setDarkMode: (val) => set({ darkMode: val }),
  clearCache: () => set({ cacheSize: '0 MB' }),
  setNotificationPref: (key, value) =>
    set((s) => ({ notifications: { ...s.notifications, [key]: Boolean(value) } })),
  setSecurityPref: (key, value) =>
    set((s) => ({ security: { ...s.security, [key]: Boolean(value) } })),

  setTrackingConsent: (patch = {}) =>
    set((s) => {
      const nextConsent = {
        ...DEFAULT_TRACKING_CONSENT,
        ...(s.trackingConsent || {}),
        ...patch,
        essential: true,
        decided: true,
        version: LEGAL_POLICY_VERSION,
        updatedAt: new Date().toISOString(),
      };
      const wipePersonalization = !nextConsent.personalization;
      return {
        trackingConsent: nextConsent,
        ...(wipePersonalization ? { searchHistory: [], userInterests: {} } : {}),
      };
    }),

  acceptAllCookies: () =>
    get().setTrackingConsent({
      analytics: true,
      personalization: true,
      marketing: true,
    }),

  rejectOptionalCookies: () =>
    get().setTrackingConsent({
      analytics: false,
      personalization: false,
      marketing: false,
    }),
});
