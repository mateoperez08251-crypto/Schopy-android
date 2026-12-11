import { AppState, Platform } from 'react-native';
import { onAuthStateChanged, signOut as fbSignOut } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../config/firebaseConfig';
import {
  IDLE_TIMEOUT_MS,
  LOGIN_LOCK_MS,
  LOGIN_WINDOW_MS,
  MAX_LOGIN_ATTEMPTS,
  SESSION_MAX_AGE_MS,
  TOKEN_REFRESH_INTERVAL_MS,
} from '../config/constants';
import { createSessionCoordinator } from '../domain/sessionCoordinatorCore';
import { clearClientShippingCache } from '../domain/orderPricing';
import { clearApiReadCache, logoutSessionApi } from '../middleware/apiMiddleware';
import { logSecurityEvent } from '../middleware/security';
import { deleteSecureItem, SECURE_KEYS, setSecureItem } from '../utils/secureStorage';

let _store = null;
let _coordinator = null;

export function registerSessionStore(store) {
  _store = store;
}

export function createFirebaseSessionAdapter(storeRef) {
  return {
    authPort: {
      subscribeAuthState: (cb) => onAuthStateChanged(auth, cb),
      getTokenResult: async (rawUser, forceRefresh = false) => {
        const res = await rawUser.getIdTokenResult(forceRefresh);
        const parsedAuthTime = res?.authTime ? Date.parse(res.authTime) : NaN;
        return {
          claims: res?.claims || {},
          authTimeMs: Number.isFinite(parsedAuthTime) ? parsedAuthTime : null,
        };
      },
      refreshToken: async (rawUser) => {
        await rawUser.getIdToken(true);
      },
      signOut: async ({ revokeAllDevices = false, rawUser = null } = {}) => {
        const fbUser = rawUser || auth.currentUser;
        if (revokeAllDevices && fbUser) {
          const token = await fbUser.getIdToken().catch(() => null);
          if (token) await logoutSessionApi(token).catch(() => {});
        }
        if (Platform.OS !== 'web') {
          try {
            const { GoogleSignin } = require('@react-native-google-signin/google-signin');
            await GoogleSignin.signOut().catch(() => {});
          } catch {
            // Non-fatal
          }
        }
        if (auth.currentUser) {
          await fbSignOut(auth).catch(() => {});
        }
      },
    },
    streamsPort: {
      subscribeProfile: (uid, onData, onError) => {
        if (!db || !uid) return () => {};
        return onSnapshot(
          doc(db, 'users', uid),
          (snap) => onData(snap.exists() ? snap.data() : null),
          onError
        );
      },
      subscribeAddresses: (uid, onData, onError) => {
        if (!db || !uid) return () => {};
        const q = query(collection(db, 'users', uid, 'addresses'));
        return onSnapshot(
          q,
          (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
          onError
        );
      },
      subscribeOrders: (uid, limitCount, onData, onError) => {
        if (!db || !uid) return () => {};
        const q = query(
          collection(db, 'orders'),
          where('userId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(limitCount)
        );
        return onSnapshot(
          q,
          (snap) => {
            const items = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ...data,
                date:
                  data.createdAt?.toDate?.()?.toLocaleDateString('es-ES', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  }) || 'Procesando...',
              };
            });
            onData(items);
          },
          onError
        );
      },
      subscribeNotifications: (uid, onData, onError) => {
        if (!db || !uid) return () => {};
        const q = query(
          collection(db, 'users', uid, 'notifications'),
          orderBy('createdAt', 'desc'),
          limit(40)
        );
        return onSnapshot(
          q,
          (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
          onError
        );
      },
      subscribeCart: (uid, onData, onError) => {
        if (!db || !uid) return () => {};
        return onSnapshot(
          doc(db, 'carts', uid),
          (snap) => {
            const data = snap.exists() ? snap.data() : null;
            onData(Array.isArray(data?.items) ? data.items : []);
          },
          onError
        );
      },
      persistCart: async (uid, items) => {
        if (!db || !uid || !auth?.currentUser) return;
        try {
          await setDoc(
            doc(db, 'carts', uid),
            {
              items,
              sessionId: uid,
              platform: 'app',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch {
          // Non-fatal
        }
      },
    },
    storePort: {
      getState: () => storeRef?.getState?.() || {},
      patch: (partial) => {
        storeRef?.setState?.(partial);
      },
    },
    storagePort: {
      saveSessionMeta: async (uid, email) => {
        await setSecureItem(SECURE_KEYS.AUTH_TOKEN, uid);
        await setSecureItem(SECURE_KEYS.USER_EMAIL, email || '');
      },
      clearSessionMeta: async () => {
        await deleteSecureItem(SECURE_KEYS.AUTH_TOKEN);
        await deleteSecureItem(SECURE_KEYS.USER_EMAIL);
        await deleteSecureItem(SECURE_KEYS.REFRESH_TOKEN);
      },
      clearCaches: async () => {
        clearApiReadCache();
        clearClientShippingCache();
      },
    },
    lifecyclePort: {
      subscribeAppState: (cb) => {
        const sub = AppState.addEventListener('change', cb);
        return () => sub.remove();
      },
    },
    auditPort: {
      log: (type, details) => {
        logSecurityEvent(type, details);
      },
    },
    config: {
      sessionMaxAgeMs: SESSION_MAX_AGE_MS,
      tokenRefreshIntervalMs: TOKEN_REFRESH_INTERVAL_MS,
      idleTimeoutMs: IDLE_TIMEOUT_MS,
      maxLoginAttempts: MAX_LOGIN_ATTEMPTS,
      loginWindowMs: LOGIN_WINDOW_MS,
      loginLockMs: LOGIN_LOCK_MS,
    },
  };
}

export function getAppSessionCoordinator() {
  if (!_coordinator) {
    _coordinator = createSessionCoordinator(
      createFirebaseSessionAdapter({
        getState: () => _store?.getState?.() || {},
        setState: (partial) => _store?.setState?.(partial),
      })
    );
  }
  return _coordinator;
}

