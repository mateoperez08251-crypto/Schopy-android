import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { createAuthSlice } from './slices/createAuthSlice';
import { createCartSlice } from './slices/createCartSlice';
import { createProductsSlice } from './slices/createProductsSlice';
import { createUserSlice } from './slices/createUserSlice';
import { createSettingsSlice } from './slices/createSettingsSlice';
import { createOrdersSlice } from './slices/createOrdersSlice';
import { createSecuritySlice } from './slices/createSecuritySlice';
import { registerConsentStoreGetter } from '../utils/consentManager';
import { registerSessionStore } from '../adapters/firebaseSessionAdapter';

export const useStore = create(
  persist(
    (set, get) => ({
      ...createProductsSlice(set, get),
      ...createCartSlice(set, get),
      ...createUserSlice(set, get),
      ...createAuthSlice(set, get),
      ...createSettingsSlice(set, get),
      ...createOrdersSlice(set, get),
      ...createSecuritySlice(set, get),
    }),
    {
      name: 'schopy-store',
      storage: createJSONStorage(() => AsyncStorage),
      // Solo persiste preferencias no sensibles en almacenamiento local.
      // La sesión (isLoggedIn, user) se hidrata de Firebase Auth y pedidos/direcciones de Firestore.
      partialize: (state) => ({
        lastAuthenticatedUid: state.lastAuthenticatedUid,
        wishlistIds: state.wishlistIds,
        followedStores: state.followedStores,
        recentlyViewed: state.recentlyViewed,
        recentlyViewedAt: state.recentlyViewedAt,
        searchHistory: state.searchHistory,
        userInterests: state.userInterests,
        language: state.language,
        currency: state.currency,
        notifications: state.notifications,
        trackingConsent: state.trackingConsent,
        security: state.security,
        darkMode: state.darkMode,
      }),
    }
  )
);

registerConsentStoreGetter(() => useStore.getState());
registerSessionStore(useStore);
