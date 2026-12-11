'use strict';

/**
 * Schopy — Módulo Profundo Puro de Coordinación de Sesión e Hidratación en Tiempo Real.
 *
 * Gobierna autenticación, frescura de sesión, refresco de tokens, inactividad,
 * bloqueo por intentos fallidos, aislamiento entre cuentas y el ciclo de vida
 * único de los 5 streams en tiempo real (perfil, direcciones, órdenes,
 * notificaciones y carrito) detrás de una costura `ports & adapters`.
 */

const { normalizeCartList, applyAddToCart } = require('../../functions/security/variantCore');

const DEFAULT_USER_PROFILE = Object.freeze({
  sizes: Object.freeze({}),
  preferences: Object.freeze({ categories: Object.freeze([]) }),
});

const DEFAULT_SESSION_CONFIG = Object.freeze({
  sessionMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
  tokenRefreshIntervalMs: 55 * 60 * 1000,
  idleTimeoutMs: 30 * 60 * 1000,
  minBackgroundRevalidateMs: 60 * 60 * 1000,
  maxLoginAttempts: 5,
  loginWindowMs: 15 * 60 * 1000,
  loginLockMs: 30 * 60 * 1000,
  activityThrottleMs: 5_000,
  ordersPageStep: 20,
});

function cloneDefaultProfile() {
  return {
    sizes: {},
    preferences: { categories: [] },
  };
}

function isValidSessionUid(uid) {
  return typeof uid === 'string' && /^[a-zA-Z0-9_-]{8,128}$/.test(uid);
}

function buildSessionUser(rawUser, claims = {}) {
  if (!rawUser) return null;
  const email = rawUser.email || '';
  return {
    uid: rawUser.uid,
    email,
    name: rawUser.displayName || (email ? email.split('@')[0] : 'Usuario'),
    picture: rawUser.photoURL || null,
    emailVerified: Boolean(rawUser.emailVerified),
    role: claims?.role || (claims?.admin ? 'admin' : 'customer'),
  };
}

function mergeCartWithRemote(localCart, remoteCart, products = []) {
  const normRemote = normalizeCartList(remoteCart, products);
  const normLocal = normalizeCartList(localCart, products);
  if (normLocal.length === 0) {
    return { items: normRemote, shouldPersist: false };
  }
  let merged = normRemote;
  for (const line of normLocal) {
    const res = applyAddToCart(merged, products, line);
    merged = res.cart;
  }
  return { items: merged, shouldPersist: true };
}

function createSessionCoordinator({
  authPort,
  streamsPort,
  storePort,
  storagePort,
  lifecyclePort,
  clockPort,
  auditPort,
  config = {},
}) {
  const cfg = { ...DEFAULT_SESSION_CONFIG, ...config };
  const clock = clockPort || {
    now: () => Date.now(),
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
    setInterval: (fn, ms) => setInterval(fn, ms),
    clearInterval: (id) => clearInterval(id),
  };

  let started = false;
  let unsubAuth = null;
  let unsubAppState = null;
  let tokenRefreshTimer = null;
  let idleTimer = null;
  let lastActivityAt = 0;
  let backgroundAt = null;
  let transitionSeq = 0;
  let activeUid = null;
  let hydratedUid = null;
  let activeRawUser = null;
  let logoutPromise = null;
  let streamUnsubs = {
    profile: null,
    addresses: null,
    orders: null,
    notifications: null,
    cart: null,
  };

  function safeUnsub(fn) {
    if (typeof fn === 'function') {
      try {
        fn();
      } catch {
        // Non-fatal
      }
    }
  }

  function teardownStreams() {
    safeUnsub(streamUnsubs.profile);
    safeUnsub(streamUnsubs.addresses);
    safeUnsub(streamUnsubs.orders);
    safeUnsub(streamUnsubs.notifications);
    safeUnsub(streamUnsubs.cart);
    streamUnsubs = {
      profile: null,
      addresses: null,
      orders: null,
      notifications: null,
      cart: null,
    };
  }

  function clearTimers() {
    if (tokenRefreshTimer !== null) {
      clock.clearInterval(tokenRefreshTimer);
      tokenRefreshTimer = null;
    }
    if (idleTimer !== null) {
      clock.clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function getResetSessionPatch() {
    return {
      authInitialized: true,
      isLoggedIn: false,
      user: null,
      loginTimestamp: null,
      sessionHydrated: false,
      orders: [],
      ordersLoading: false,
      ordersLimit: cfg.ordersPageStep,
      hasMoreOrders: false,
      activeOrder: null,
      addresses: [],
      address: null,
      userProfile: cloneDefaultProfile(),
      userPoints: 0,
      cart: [],
      discountCode: '',
      discountAmount: 0,
      couponRule: null,
      appNotifications: [],
      hasUnreadNotifications: false,
    };
  }

  function resetIdleTimer(force = false) {
    if (!activeRawUser || !storePort.getState().isLoggedIn) return;
    const now = clock.now();
    if (!force && lastActivityAt && now - lastActivityAt < cfg.activityThrottleMs) {
      return;
    }
    lastActivityAt = now;
    if (idleTimer !== null) {
      clock.clearTimeout(idleTimer);
    }
    idleTimer = clock.setTimeout(() => {
      if (!activeRawUser) return undefined;
      auditPort?.log?.('SESSION_EXPIRED', {
        reason: 'idle_timeout',
        idleMs: cfg.idleTimeoutMs,
      });
      return logout({ reason: 'idle_timeout' });
    }, cfg.idleTimeoutMs);
  }

  function scheduleTokenRefresh() {
    if (tokenRefreshTimer !== null) {
      clock.clearInterval(tokenRefreshTimer);
    }
    tokenRefreshTimer = clock.setInterval(async () => {
      const user = activeRawUser;
      if (!user) return;
      try {
        await authPort.refreshToken(user);
        auditPort?.log?.('TOKEN_REFRESHED', { uid: user.uid });
      } catch (err) {
        auditPort?.log?.('SESSION_EXPIRED', {
          reason: 'token_refresh_failed',
          error: err?.message || 'unknown',
        });
        await logout({ reason: 'token_refresh_failed' });
      }
    }, cfg.tokenRefreshIntervalMs);
  }

  function subscribeOrdersStream(uid, limitCount) {
    safeUnsub(streamUnsubs.orders);
    streamUnsubs.orders = null;
    storePort.patch({ ordersLoading: true });
    streamUnsubs.orders = streamsPort.subscribeOrders(
      uid,
      limitCount,
      (items) => {
        const list = Array.isArray(items) ? items : [];
        storePort.patch({
          orders: list,
          ordersLoading: false,
          hasMoreOrders: list.length >= limitCount,
        });
      },
      () => {
        storePort.patch({ ordersLoading: false });
      }
    );
  }

  function hydrateStreamsForUser(uid, preLoginLocalCart) {
    if (hydratedUid === uid) return;
    hydratedUid = uid;
    activeUid = uid;

    let cartInitialSynced = false;

    streamUnsubs.profile = streamsPort.subscribeProfile(
      uid,
      (data) => {
        if (!data) {
          storePort.patch({
            userProfile: cloneDefaultProfile(),
            userPoints: 0,
          });
          return;
        }
        const curr = storePort.getState();
        const incomingProfile =
          data.profile && typeof data.profile === 'object' ? data.profile : {};
        storePort.patch({
          userProfile: {
            ...cloneDefaultProfile(),
            ...(curr.userProfile || {}),
            ...incomingProfile,
          },
          userPoints: Number(data.points || 0),
        });
      },
      () => {}
    );

    streamUnsubs.addresses = streamsPort.subscribeAddresses(
      uid,
      (items) => {
        const list = Array.isArray(items) ? items : [];
        const currAddress = storePort.getState().address;
        const nextAddress = currAddress
          ? list.find((a) => a.id === currAddress.id) || list[0] || null
          : list[0] || null;
        storePort.patch({ addresses: list, address: nextAddress });
      },
      () => {}
    );

    const activeLimit = storePort.getState().ordersLimit || cfg.ordersPageStep;
    subscribeOrdersStream(uid, activeLimit);

    streamUnsubs.notifications = streamsPort.subscribeNotifications(
      uid,
      (items) => {
        const list = Array.isArray(items) ? items : [];
        storePort.patch({
          appNotifications: list,
          hasUnreadNotifications: list.some((n) => !n.read),
        });
      },
      () => {}
    );

    streamUnsubs.cart = streamsPort.subscribeCart(
      uid,
      (remoteItems) => {
        const st = storePort.getState();
        if (!cartInitialSynced) {
          cartInitialSynced = true;
          const { items, shouldPersist } = mergeCartWithRemote(
            preLoginLocalCart,
            remoteItems,
            st.products
          );
          storePort.patch({ cart: items });
          if (shouldPersist) {
            streamsPort.persistCart?.(uid, items);
          }
          return;
        }
        storePort.patch({ cart: normalizeCartList(remoteItems, st.products) });
      },
      () => {}
    );

    storePort.patch({ sessionHydrated: true });
  }

  async function clearLocalSignedOutState() {
    activeRawUser = null;
    activeUid = null;
    hydratedUid = null;
    teardownStreams();
    clearTimers();
    await storagePort?.clearCaches?.();
    await storagePort?.clearSessionMeta?.();
    storePort.patch(getResetSessionPatch());
  }

  async function logout({ revokeAllDevices = false, reason = 'user_logout' } = {}) {
    if (logoutPromise) return logoutPromise;

    logoutPromise = (async () => {
      transitionSeq += 1;
      const rawToSignOut = activeRawUser;
      activeRawUser = null;
      activeUid = null;
      hydratedUid = null;
      lastActivityAt = 0;
      backgroundAt = null;

      teardownStreams();
      clearTimers();

      try {
        await storagePort?.clearCaches?.();
      } catch {
        // Non-fatal
      }

      try {
        await authPort.signOut({ revokeAllDevices, rawUser: rawToSignOut, reason });
      } catch {
        // Non-fatal
      }

      try {
        await storagePort?.clearSessionMeta?.();
      } catch {
        // Non-fatal
      }

      storePort.patch(getResetSessionPatch());
    })().finally(() => {
      logoutPromise = null;
    });

    return logoutPromise;
  }

  async function handleAuthChange(rawUser) {
    const seq = ++transitionSeq;

    if (!rawUser) {
      await clearLocalSignedOutState();
      return;
    }

    let claims = {};
    let authTimeMs = null;
    try {
      const tokenRes = await authPort.getTokenResult(rawUser, false);
      claims = tokenRes?.claims || {};
      authTimeMs = Number(tokenRes?.authTimeMs) || null;
    } catch {
      claims = {};
      authTimeMs = null;
    }

    if (seq !== transitionSeq) return;

    const st = storePort.getState();
    const now = clock.now();
    const effectiveAuthTime = authTimeMs || st.loginTimestamp || now;

    if (now - effectiveAuthTime >= cfg.sessionMaxAgeMs) {
      activeRawUser = rawUser;
      auditPort?.log?.('SESSION_EXPIRED', {
        reason: 'session_max_age_exceeded',
        uid: rawUser.uid,
        loginTimestamp: effectiveAuthTime,
      });
      await logout({ reason: 'session_max_age_exceeded' });
      return;
    }

    const prevAuthUid = st.lastAuthenticatedUid;
    const isAccountSwitch = Boolean(prevAuthUid && prevAuthUid !== rawUser.uid);

    if (activeUid && activeUid !== rawUser.uid) {
      teardownStreams();
      clearTimers();
      hydratedUid = null;
    }

    const preLoginLocalCart = isAccountSwitch
      ? []
      : normalizeCartList(st.cart, st.products);

    const patch = {
      authInitialized: true,
      isLoggedIn: true,
      user: buildSessionUser(rawUser, claims),
      loginTimestamp: effectiveAuthTime,
      lastAuthenticatedUid: rawUser.uid,
    };

    if (isAccountSwitch) {
      Object.assign(patch, {
        wishlistIds: [],
        followedStores: [],
        recentlyViewed: [],
        recentlyViewedAt: {},
        searchHistory: [],
        userInterests: {},
        userProfile: cloneDefaultProfile(),
        userPoints: 0,
        orders: [],
        ordersLoading: false,
        ordersLimit: cfg.ordersPageStep,
        hasMoreOrders: false,
        activeOrder: null,
        addresses: [],
        address: null,
        cart: [],
        discountCode: '',
        discountAmount: 0,
        couponRule: null,
        appNotifications: [],
        hasUnreadNotifications: false,
      });
    }

    storePort.patch(patch);

    try {
      await storagePort?.saveSessionMeta?.(rawUser.uid, rawUser.email || '');
    } catch {
      // Non-fatal
    }

    if (seq !== transitionSeq) return;

    activeRawUser = rawUser;
    hydrateStreamsForUser(rawUser.uid, preLoginLocalCart);
    scheduleTokenRefresh();
    resetIdleTimer(true);
  }

  async function handleAppStateChange(nextState) {
    if (nextState === 'background' || nextState === 'inactive') {
      backgroundAt = clock.now();
      clearTimers();
      return;
    }
    if (nextState === 'active' && backgroundAt !== null) {
      const elapsed = clock.now() - backgroundAt;
      backgroundAt = null;

      if (elapsed > cfg.minBackgroundRevalidateMs && activeRawUser) {
        try {
          await authPort.refreshToken(activeRawUser);
          auditPort?.log?.('TOKEN_REFRESHED', {
            trigger: 'foreground_resume',
            elapsed,
          });
        } catch {
          auditPort?.log?.('SESSION_EXPIRED', {
            reason: 'foreground_revalidation_failed',
          });
          await logout({ reason: 'foreground_revalidation_failed' });
          return;
        }
      }
      if (activeRawUser) {
        scheduleTokenRefresh();
        resetIdleTimer(true);
      }
    }
  }

  function start() {
    if (started) return stop;
    started = true;
    unsubAuth = authPort.subscribeAuthState((rawUser) => handleAuthChange(rawUser));
    unsubAppState = lifecyclePort?.subscribeAppState?.((next) => handleAppStateChange(next)) || null;
    return stop;
  }

  function stop() {
    if (!started) return;
    started = false;
    safeUnsub(unsubAuth);
    safeUnsub(unsubAppState);
    unsubAuth = null;
    unsubAppState = null;
    teardownStreams();
    clearTimers();
    activeRawUser = null;
    activeUid = null;
    hydratedUid = null;
  }

  function setOrdersLimit(nextLimit) {
    const safeLimit = Math.max(cfg.ordersPageStep, Math.floor(Number(nextLimit) || cfg.ordersPageStep));
    storePort.patch({ ordersLimit: safeLimit });
    if (activeUid) {
      subscribeOrdersStream(activeUid, safeLimit);
    }
  }

  function checkLoginAllowed() {
    const now = clock.now();
    const { lockedUntil = 0 } = storePort.getState();
    if (lockedUntil && now < lockedUntil) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((lockedUntil - now) / 1000)),
      };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  function recordLoginFailure() {
    const now = clock.now();
    const { loginAttempts = [] } = storePort.getState();
    const recent = loginAttempts.filter((t) => now - t < cfg.loginWindowMs);
    recent.push(now);

    if (recent.length >= cfg.maxLoginAttempts) {
      const lockedUntil = now + cfg.loginLockMs;
      storePort.patch({ loginAttempts: [], lockedUntil });
      return { locked: true, remainingAttempts: 0, lockedUntil };
    }

    storePort.patch({ loginAttempts: recent });
    return {
      locked: false,
      remainingAttempts: cfg.maxLoginAttempts - recent.length,
      lockedUntil: 0,
    };
  }

  function resetLoginFailures() {
    storePort.patch({ loginAttempts: [], lockedUntil: 0 });
  }

  function verifyActiveSession() {
    const { isLoggedIn, user } = storePort.getState();
    if (!isLoggedIn || !user) return { ok: false, reason: 'store_not_logged_in' };
    if (!activeRawUser) return { ok: false, reason: 'firebase_no_current_user' };
    if (user.uid !== activeRawUser.uid) return { ok: false, reason: 'uid_mismatch' };
    if (!isValidSessionUid(user.uid)) return { ok: false, reason: 'invalid_uid_format' };
    return { ok: true, reason: null };
  }

  async function verifyAdminAccess() {
    const session = verifyActiveSession();
    if (!session.ok || !activeRawUser) {
      return { isAdmin: false, reason: session.reason || 'no_session' };
    }
    try {
      const tokenRes = await authPort.getTokenResult(activeRawUser, true);
      const claims = tokenRes?.claims || {};
      const role = claims.role;
      const emailVerified = Boolean(activeRawUser.emailVerified);
      const allowed =
        (role === 'admin' || role === 'superadmin' || claims.admin === true) && emailVerified;
      if (!allowed) {
        auditPort?.log?.('UNAUTHORIZED_ADMIN_ACCESS', {
          uid: activeRawUser.uid,
          role: role || 'none',
          emailVerified,
        });
      }
      return { isAdmin: allowed, role: role || 'none', emailVerified };
    } catch {
      return { isAdmin: false, reason: 'token_check_failed' };
    }
  }

  return {
    start,
    stop,
    recordActivity: () => resetIdleTimer(false),
    setOrdersLimit,
    checkLoginAllowed,
    recordLoginFailure,
    resetLoginFailures,
    verifyActiveSession,
    verifyAdminAccess,
    logout,
  };
}

module.exports = {
  DEFAULT_USER_PROFILE,
  DEFAULT_SESSION_CONFIG,
  cloneDefaultProfile,
  isValidSessionUid,
  buildSessionUser,
  mergeCartWithRemote,
  createSessionCoordinator,
};
