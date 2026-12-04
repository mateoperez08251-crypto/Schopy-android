// Thin wrapper around expo-secure-store with a web fallback to sessionStorage.
// Use this for tokens, refresh tokens, or any sensitive material that must NOT
// land in plain AsyncStorage or persistent web localStorage.

import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const isWeb = Platform.OS === 'web';

export const setSecureItem = async (key, value) => {
  if (isWeb) {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
};

export const getSecureItem = async (key) => {
  if (isWeb) {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
};

export const deleteSecureItem = async (key) => {
  if (isWeb) {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
};

export const SECURE_KEYS = {
  AUTH_TOKEN: 'schopy.authToken',
  REFRESH_TOKEN: 'schopy.refreshToken',
  USER_EMAIL: 'schopy.userEmail',
};
