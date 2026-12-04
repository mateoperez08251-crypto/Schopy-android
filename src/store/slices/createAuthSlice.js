import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateEmail,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithCredential,
  updateProfile,
  deleteUser,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { auth, db } from '../../config/firebaseConfig';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { validateEmail, validatePassword } from '../../utils/validators';
import {
  setSecureItem,
  deleteSecureItem,
  SECURE_KEYS,
} from '../../utils/secureStorage';
import { firebaseErrorToSpanish } from '../../utils/firebaseErrors';
import {
  rateLimit,
  resetRateLimit,
  logSecurityEvent,
  SecurityEventType,
} from '../../middleware/security';
import {
  requestPasswordResetApi,
  logoutSessionApi,
  recordLegalConsentApi,
  deleteUserAccountApi,
  exportUserDataApi,
  clearApiReadCache,
} from '../../middleware/apiMiddleware';
import { LEGAL_POLICY_VERSION } from '../../config/legalPolicies';
import { unsubscribeCart } from './createCartSlice';
import {
  MAX_LOGIN_ATTEMPTS,
  LOGIN_WINDOW_MS,
  LOGIN_LOCK_MS,
} from '../../config/constants';

const buildUserObject = (firebaseUser, claims = {}) => ({
  email: firebaseUser.email,
  name:
    firebaseUser.displayName ||
    (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Usuario'),
  picture: firebaseUser.photoURL || null,
  uid: firebaseUser.uid,
  emailVerified: Boolean(firebaseUser.emailVerified),
  role: claims?.role || (claims?.admin ? 'admin' : 'customer'),
});

export const createAuthSlice = (set, get) => ({
  authInitialized: false,
  isLoggedIn: false,
  user: null,
  loginTimestamp: null,
  loginAttempts: [],
  lockedUntil: 0,

  syncAuthUser: async (firebaseUser) => {
    if (!firebaseUser) {
      if (get().isLoggedIn) {
        await get().logout();
      }
      set({ authInitialized: true, isLoggedIn: false, user: null });
      return;
    }

    try {
      const tokenResult = await firebaseUser.getIdTokenResult();
      const claims = tokenResult?.claims || {};
      const userObj = buildUserObject(firebaseUser, claims);

      try {
        await setSecureItem(SECURE_KEYS.AUTH_TOKEN, firebaseUser.uid);
        await setSecureItem(SECURE_KEYS.USER_EMAIL, firebaseUser.email || '');
      } catch {
        // Non-fatal
      }

      set((s) => ({
        authInitialized: true,
        isLoggedIn: true,
        loginTimestamp: s.loginTimestamp || Date.now(),
        user: userObj,
      }));
    } catch {
      set({
        authInitialized: true,
        isLoggedIn: true,
        user: buildUserObject(firebaseUser, {}),
      });
    }
  },

  login: async (rawEmail, rawPassword) => {
    const now = Date.now();
    const { lockedUntil } = get();

    if (lockedUntil && now < lockedUntil) {
      const seconds = Math.ceil((lockedUntil - now) / 1000);
      return { ok: false, error: `Demasiados intentos. Espera ${seconds}s.` };
    }

    const emailResult = validateEmail(rawEmail);
    if (!emailResult.ok) return { ok: false, error: emailResult.error };

    const passwordResult = validatePassword(rawPassword);
    if (!passwordResult.ok) return { ok: false, error: passwordResult.error };

    const rlKey = `login:${emailResult.value}`;
    const rlResult = rateLimit(rlKey, 5, 60_000);
    if (!rlResult.allowed) {
      const sec = Math.ceil(rlResult.retryAfterMs / 1000);
      logSecurityEvent(SecurityEventType.RATE_LIMITED, {
        action: 'login',
        email: emailResult.value,
      });
      return { ok: false, error: `Demasiados intentos. Espera ${sec}s.` };
    }

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        emailResult.value,
        passwordResult.value
      );
      const firebaseUser = credential.user;
      const tokenResult = await firebaseUser.getIdTokenResult().catch(() => null);

      resetRateLimit(rlKey);
      logSecurityEvent(SecurityEventType.AUTH_SUCCESS, {
        uid: firebaseUser.uid,
      });

      try {
        await setSecureItem(SECURE_KEYS.AUTH_TOKEN, firebaseUser.uid);
        await setSecureItem(SECURE_KEYS.USER_EMAIL, emailResult.value);
      } catch {
        // Non-fatal
      }

      set({
        authInitialized: true,
        isLoggedIn: true,
        loginTimestamp: Date.now(),
        user: buildUserObject(firebaseUser, tokenResult?.claims || {}),
        loginAttempts: [],
        lockedUntil: 0,
      });

      return { ok: true };
    } catch (error) {
      logSecurityEvent(SecurityEventType.AUTH_FAILURE, {
        email: emailResult.value,
        code: error.code,
      });
      const msg = firebaseErrorToSpanish(error.code);
      return { ok: false, error: msg };
    }
  },

  register: async (rawEmail, rawPassword, rawName, legalMeta = {}) => {
    if (!legalMeta?.acceptedLegal) {
      return {
        ok: false,
        error: 'Debes confirmar mayoría de edad (18+) y aceptar Términos, Privacidad y Reembolsos.',
      };
    }

    const emailResult = validateEmail(rawEmail);
    if (!emailResult.ok) return { ok: false, error: emailResult.error };

    // En registro exigimos complejidad de contraseña
    const passwordResult = validatePassword(rawPassword, { requireComplexity: true });
    if (!passwordResult.ok) return { ok: false, error: passwordResult.error };

    const rlKey = `register:${emailResult.value}`;
    const rlResult = rateLimit(rlKey, 3, 15 * 60_000);
    if (!rlResult.allowed) {
      const sec = Math.ceil(rlResult.retryAfterMs / 1000);
      return { ok: false, error: `Demasiados intentos. Espera ${sec}s.` };
    }

    const name = typeof rawName === 'string' ? rawName.trim().slice(0, 80) : '';
    const policyVersion = legalMeta.policyVersion || LEGAL_POLICY_VERSION;
    const marketingOptIn = Boolean(legalMeta.marketingOptIn);

    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        emailResult.value,
        passwordResult.value
      );
      const firebaseUser = credential.user;

      const finalName = name || emailResult.value.split('@')[0];
      try {
        await updateProfile(firebaseUser, { displayName: finalName });
      } catch {
        // Non-fatal
      }

      const idToken = await firebaseUser.getIdToken().catch(() => null);
      await Promise.allSettled([
        sendEmailVerification(firebaseUser),
        setDoc(
          doc(db, 'users', firebaseUser.uid),
          {
            name: finalName,
            legalConsent: {
              acceptedTerms: true,
              acceptedPrivacy: true,
              acceptedRefundPolicy: true,
              ageConfirmed18Plus: true,
              marketingOptIn,
              policyVersion,
              acceptedAtClient: new Date().toISOString(),
            },
            notifications: {
              push: true,
              orders: true,
              email: marketingOptIn,
              promos: marketingOptIn,
            },
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ),
        idToken
          ? recordLegalConsentApi(idToken, {
              name: finalName,
              notifications: {
                push: true,
                orders: true,
                email: marketingOptIn,
                promos: marketingOptIn,
              },
              acceptedTerms: true,
              acceptedPrivacy: true,
              acceptedRefundPolicy: true,
              ageConfirmed18Plus: true,
              marketingOptIn,
              policyVersion,
            })
          : Promise.resolve(),
      ]);

      try {
        await setSecureItem(SECURE_KEYS.AUTH_TOKEN, firebaseUser.uid);
        await setSecureItem(SECURE_KEYS.USER_EMAIL, emailResult.value);
      } catch {
        // Non-fatal
      }

      logSecurityEvent(SecurityEventType.AUTH_SUCCESS, {
        uid: firebaseUser.uid,
        action: 'register',
        policyVersion,
      });

      set((s) => ({
        authInitialized: true,
        isLoggedIn: true,
        loginTimestamp: Date.now(),
        notifications: {
          ...(s.notifications || {}),
          email: marketingOptIn,
          promos: marketingOptIn,
        },
        user: {
          email: firebaseUser.email,
          name: finalName,
          picture: null,
          uid: firebaseUser.uid,
          emailVerified: false,
          role: 'customer',
        },
        loginAttempts: [],
        lockedUntil: 0,
      }));

      return { ok: true };
    } catch (error) {
      logSecurityEvent(SecurityEventType.AUTH_FAILURE, {
        action: 'register',
        code: error.code,
      });
      const msg = firebaseErrorToSpanish(error.code);
      return { ok: false, error: msg };
    }
  },

  updateUserName: async (rawName) => {
    const name = typeof rawName === 'string' ? rawName.trim().slice(0, 80) : '';
    if (!name) return { ok: false, error: 'Ingresa un nombre.' };

    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return { ok: false, error: 'No hay sesión activa.' };

    try {
      await updateProfile(firebaseUser, { displayName: name });

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        await setDoc(
          userRef,
          {
            name,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch {
        // Non-fatal
      }

      set((s) => ({ user: { ...s.user, name } }));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: firebaseErrorToSpanish(error.code) };
    }
  },

  loginWithGoogle: async ({ idToken, accessToken, acceptedLegal = false, marketingOptIn = false, policyVersion = LEGAL_POLICY_VERSION } = {}) => {
    if (!idToken) {
      return { ok: false, error: 'Google: idToken faltante.' };
    }
    try {
      const credential = GoogleAuthProvider.credential(idToken, accessToken);
      const result = await signInWithCredential(auth, credential);
      const firebaseUser = result.user;
      const [tokenResult, fbIdToken] = await Promise.all([
        firebaseUser.getIdTokenResult().catch(() => null),
        acceptedLegal ? firebaseUser.getIdToken().catch(() => null) : Promise.resolve(null),
      ]);

      if (acceptedLegal) {
        await Promise.allSettled([
          setDoc(
            doc(db, 'users', firebaseUser.uid),
            {
              legalConsent: {
                acceptedTerms: true,
                acceptedPrivacy: true,
                acceptedRefundPolicy: true,
                ageConfirmed18Plus: true,
                marketingOptIn: Boolean(marketingOptIn),
                policyVersion,
                acceptedAtClient: new Date().toISOString(),
              },
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          ),
          fbIdToken
            ? recordLegalConsentApi(fbIdToken, {
                acceptedTerms: true,
                acceptedPrivacy: true,
                acceptedRefundPolicy: true,
                ageConfirmed18Plus: true,
                marketingOptIn: Boolean(marketingOptIn),
                policyVersion,
              })
            : Promise.resolve(),
        ]);
      }

      try {
        await setSecureItem(SECURE_KEYS.AUTH_TOKEN, firebaseUser.uid);
        await setSecureItem(SECURE_KEYS.USER_EMAIL, firebaseUser.email || '');
      } catch {
        // Non-fatal
      }

      logSecurityEvent(SecurityEventType.AUTH_SUCCESS, {
        uid: firebaseUser.uid,
        action: 'google_login',
      });

      set({
        authInitialized: true,
        isLoggedIn: true,
        loginTimestamp: Date.now(),
        user: buildUserObject(firebaseUser, tokenResult?.claims || {}),
        loginAttempts: [],
        lockedUntil: 0,
      });

      return { ok: true };
    } catch (error) {
      logSecurityEvent(SecurityEventType.AUTH_FAILURE, {
        action: 'google_login',
        code: error.code,
      });
      return { ok: false, error: firebaseErrorToSpanish(error.code) };
    }
  },

  sendPasswordReset: async (rawEmail) => {
    const emailResult = validateEmail(rawEmail);
    if (!emailResult.ok) return { ok: false, error: emailResult.error };

    const rl = rateLimit(`pwd_reset:${emailResult.value}`, 3, 15 * 60_000);
    if (!rl.allowed) {
      const sec = Math.ceil(rl.retryAfterMs / 1000);
      return { ok: false, error: `Demasiadas solicitudes. Espera ${sec}s.` };
    }

    try {
      const res = await requestPasswordResetApi(emailResult.value);
      if (res.ok) {
        return { ok: true };
      }

      // Fallback a Firebase Auth estándar solo si la Cloud Function aún no está desplegada (404 / red)
      if (!res.status || res.status === 404) {
        await sendPasswordResetEmail(auth, emailResult.value);
        return { ok: true };
      }

      return { ok: false, error: res.error || 'No se pudo procesar la solicitud.' };
    } catch (error) {
      // Anti-enumeración: no revelar si el correo existe o no
      if (error?.code === 'auth/user-not-found') {
        return { ok: true };
      }
      return { ok: false, error: firebaseErrorToSpanish(error?.code) };
    }
  },

  changeEmail: async (newRawEmail) => {
    const emailResult = validateEmail(newRawEmail);
    if (!emailResult.ok) return { ok: false, error: emailResult.error };

    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return { ok: false, error: 'No hay sesión activa.' };

    try {
      await updateEmail(firebaseUser, emailResult.value);
      await sendEmailVerification(firebaseUser);
      set((s) => ({ user: { ...s.user, email: emailResult.value, emailVerified: false } }));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: firebaseErrorToSpanish(error.code) };
    }
  },

  exportMyData: async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return { ok: false, error: 'No hay sesión activa.' };

    try {
      const token = await firebaseUser.getIdToken(true);
      const res = await exportUserDataApi(token);
      if (res.ok && res.data?.export) {
        return { ok: true, exportData: res.data.export };
      }

      // Fallback local si la Cloud Function aún no está desplegada (404 / red)
      if (!res.status || res.status === 404) {
        const s = get();
        return {
          ok: true,
          exportData: {
            exportedAt: new Date().toISOString(),
            account: s.user,
            profile: s.userProfile,
            addresses: s.addresses,
            orders: s.orders,
            trackingConsent: s.trackingConsent,
          },
        };
      }

      return { ok: false, error: res.error || 'No se pudieron exportar tus datos.' };
    } catch {
      return { ok: false, error: 'Error al generar la copia de tus datos.' };
    }
  },

  deleteAccount: async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return { ok: false, error: 'No hay sesión activa.' };

    try {
      const token = await firebaseUser.getIdToken(true);
      const serverRes = await deleteUserAccountApi(token);

      if (!serverRes.ok) {
        if (serverRes.status && serverRes.status !== 404) {
          return { ok: false, error: serverRes.error || 'No se pudo eliminar la cuenta en servidor.' };
        }
        // Fallback cliente si la Cloud Function aún no está desplegada
        await deleteUser(firebaseUser);
      }

      get().clearPersonalTrackingData?.();
      await get().logout();
      return { ok: true };
    } catch (error) {
      if (error?.code === 'auth/requires-recent-login') {
        return {
          ok: false,
          error: 'Por seguridad, cierra sesión y vuelve a iniciarla antes de eliminar tu cuenta.',
        };
      }
      return { ok: false, error: firebaseErrorToSpanish(error?.code) };
    }
  },

  recordLoginFailure: () => {
    const now = Date.now();
    const recent = get().loginAttempts.filter((t) => now - t < LOGIN_WINDOW_MS);
    recent.push(now);
    if (recent.length >= MAX_LOGIN_ATTEMPTS) {
      set({ loginAttempts: [], lockedUntil: now + LOGIN_LOCK_MS });
    } else {
      set({ loginAttempts: recent });
    }
  },

  logout: async ({ revokeAllDevices = false } = {}) => {
    const state = get();
    try {
      state.unsubscribeOrders?.();
      state.unsubscribeProfile?.();
      state.unsubscribeAddresses?.();
      state.unsubscribeNotifications?.();
      unsubscribeCart();
    } catch {
      // Non-fatal
    }

    try {
      const fbUser = auth.currentUser;
      if (revokeAllDevices && fbUser) {
        const token = await fbUser.getIdToken().catch(() => null);
        if (token) await logoutSessionApi(token);
      }
      if (Platform.OS !== 'web') {
        try {
          const { GoogleSignin } = require('@react-native-google-signin/google-signin');
          await GoogleSignin.signOut().catch(() => {});
        } catch {
          // Non-fatal
        }
      }
      try {
        clearApiReadCache();
      } catch {
        // Non-fatal
      }
      await signOut(auth);
      await deleteSecureItem(SECURE_KEYS.AUTH_TOKEN);
      await deleteSecureItem(SECURE_KEYS.USER_EMAIL);
      await deleteSecureItem(SECURE_KEYS.REFRESH_TOKEN);
    } catch {
      // Non-fatal
    }

    set({
      authInitialized: true,
      isLoggedIn: false,
      user: null,
      loginTimestamp: null,
      orders: [],
      addresses: [],
      address: null,
      cart: [],
      discountCode: '',
      discountAmount: 0,
      appNotifications: [],
      hasUnreadNotifications: false,
    });
  },
});
