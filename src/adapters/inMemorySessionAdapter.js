'use strict';

/**
 * Adaptador en memoria para probar `sessionCoordinatorCore` de forma determinista
 * sin Firebase ni React Native.
 */

const { cloneDefaultProfile } = require('../domain/sessionCoordinatorCore');

function createInMemorySessionAdapter({ initialStoreState = {}, now = 1_700_000_000_000 } = {}) {
  let currentTime = now;
  let nextTimerId = 1;
  const timers = new Map();

  let state = {
    authInitialized: false,
    isLoggedIn: false,
    user: null,
    loginTimestamp: null,
    lastAuthenticatedUid: null,
    sessionHydrated: false,
    loginAttempts: [],
    lockedUntil: 0,
    products: [],
    cart: [],
    discountCode: '',
    discountAmount: 0,
    couponRule: null,
    orders: [],
    ordersLoading: false,
    ordersLimit: 20,
    hasMoreOrders: false,
    activeOrder: null,
    addresses: [],
    address: null,
    userProfile: cloneDefaultProfile(),
    userPoints: 0,
    appNotifications: [],
    hasUnreadNotifications: false,
    wishlistIds: [],
    followedStores: [],
    recentlyViewed: [],
    recentlyViewedAt: {},
    searchHistory: [],
    userInterests: {},
    darkMode: false,
    language: 'es',
    currency: 'DOP',
    trackingConsent: null,
    ...initialStoreState,
  };

  let authListener = null;
  let appStateListener = null;
  let failRefresh = false;

  const subscribeCounts = { profile: 0, addresses: 0, orders: 0, notifications: 0, cart: 0 };
  const unsubscribeCounts = { profile: 0, addresses: 0, orders: 0, notifications: 0, cart: 0 };
  const streamCallbacks = {
    profile: null,
    addresses: null,
    orders: null,
    notifications: null,
    cart: null,
  };

  const persistedCartWrites = [];
  const signOutCalls = [];
  const savedMeta = [];
  let clearCacheCalls = 0;
  let clearMetaCalls = 0;
  const auditEvents = [];

  const clockPort = {
    now: () => currentTime,
    setTimeout: (fn, ms) => {
      const id = nextTimerId++;
      timers.set(id, { fn, runAt: currentTime + ms, intervalMs: null });
      return id;
    },
    clearTimeout: (id) => {
      timers.delete(id);
    },
    setInterval: (fn, ms) => {
      const id = nextTimerId++;
      timers.set(id, { fn, runAt: currentTime + ms, intervalMs: ms });
      return id;
    },
    clearInterval: (id) => {
      timers.delete(id);
    },
  };

  const ports = {
    authPort: {
      subscribeAuthState: (cb) => {
        authListener = cb;
        return () => {
          authListener = null;
        };
      },
      getTokenResult: async (rawUser) => ({
        claims: rawUser?.claims || {},
        authTimeMs: rawUser?.authTimeMs ?? currentTime,
      }),
      refreshToken: async () => {
        if (failRefresh) {
          failRefresh = false;
          throw new Error('token_refresh_error');
        }
      },
      signOut: async (info) => {
        signOutCalls.push(info || {});
      },
    },
    streamsPort: {
      subscribeProfile: (uid, onData) => {
        subscribeCounts.profile += 1;
        streamCallbacks.profile = onData;
        return () => {
          unsubscribeCounts.profile += 1;
          streamCallbacks.profile = null;
        };
      },
      subscribeAddresses: (uid, onData) => {
        subscribeCounts.addresses += 1;
        streamCallbacks.addresses = onData;
        return () => {
          unsubscribeCounts.addresses += 1;
          streamCallbacks.addresses = null;
        };
      },
      subscribeOrders: (uid, limitCount, onData) => {
        subscribeCounts.orders += 1;
        streamCallbacks.orders = onData;
        return () => {
          unsubscribeCounts.orders += 1;
          streamCallbacks.orders = null;
        };
      },
      subscribeNotifications: (uid, onData) => {
        subscribeCounts.notifications += 1;
        streamCallbacks.notifications = onData;
        return () => {
          unsubscribeCounts.notifications += 1;
          streamCallbacks.notifications = null;
        };
      },
      subscribeCart: (uid, onData) => {
        subscribeCounts.cart += 1;
        streamCallbacks.cart = onData;
        return () => {
          unsubscribeCounts.cart += 1;
          streamCallbacks.cart = null;
        };
      },
      persistCart: async (uid, items) => {
        persistedCartWrites.push({ uid, items });
      },
    },
    storePort: {
      getState: () => state,
      patch: (partial) => {
        state = { ...state, ...partial };
      },
    },
    storagePort: {
      saveSessionMeta: async (uid, email) => {
        savedMeta.push({ uid, email });
      },
      clearSessionMeta: async () => {
        clearMetaCalls += 1;
      },
      clearCaches: async () => {
        clearCacheCalls += 1;
      },
    },
    lifecyclePort: {
      subscribeAppState: (cb) => {
        appStateListener = cb;
        return () => {
          appStateListener = null;
        };
      },
    },
    clockPort,
    auditPort: {
      log: (type, details = {}) => {
        auditEvents.push({ type, details });
      },
    },
  };

  async function advanceTime(ms) {
    const target = currentTime + ms;
    while (true) {
      let nextEntry = null;
      let nextId = null;
      for (const [id, entry] of timers.entries()) {
        if (entry.runAt <= target && (!nextEntry || entry.runAt < nextEntry.runAt)) {
          nextEntry = entry;
          nextId = id;
        }
      }
      if (!nextEntry) break;
      currentTime = nextEntry.runAt;
      if (nextEntry.intervalMs != null) {
        nextEntry.runAt += nextEntry.intervalMs;
      } else {
        timers.delete(nextId);
      }
      await nextEntry.fn();
    }
    currentTime = target;
  }

  return {
    ports,
    now: () => currentTime,
    advanceClockOnly: (ms) => {
      currentTime += ms;
    },
    advanceTime,
    getState: () => state,
    patchState: (partial) => {
      state = { ...state, ...partial };
    },
    emitAuth: async (user) => {
      if (authListener) await authListener(user);
    },
    emitAppState: async (next) => {
      if (appStateListener) await appStateListener(next);
    },
    emitProfile: (data) => streamCallbacks.profile?.(data),
    emitAddresses: (items) => streamCallbacks.addresses?.(items),
    emitOrders: (items) => streamCallbacks.orders?.(items),
    emitNotifications: (items) => streamCallbacks.notifications?.(items),
    emitCart: (items) => streamCallbacks.cart?.(items),
    failNextRefresh: () => {
      failRefresh = true;
    },
    getSubscribeCounts: () => ({ ...subscribeCounts }),
    getUnsubscribeCounts: () => ({ ...unsubscribeCounts }),
    getPersistedCartWrites: () => [...persistedCartWrites],
    getSignOutCalls: () => [...signOutCalls],
    getClearCacheCalls: () => clearCacheCalls,
    getClearMetaCalls: () => clearMetaCalls,
    getAuditEvents: () => [...auditEvents],
  };
}

module.exports = { createInMemorySessionAdapter };

