'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  DEFAULT_SESSION_CONFIG,
  createSessionCoordinator,
} = require('../src/domain/sessionCoordinatorCore');
const { createInMemorySessionAdapter } = require('../src/adapters/inMemorySessionAdapter');

const SAMPLE_PRODUCTS = [
  {
    id: 'prod-1',
    title: 'Tenis Urban RD',
    price: 2500,
    stock: 3,
    colores: [{ id: 'Negro', nombre: 'Negro' }],
    dimensiones: { tallas: ['40', '42'] },
  },
];

function setupHarness(opts = {}) {
  const adapter = createInMemorySessionAdapter({
    initialStoreState: {
      products: SAMPLE_PRODUCTS,
      darkMode: true,
      language: 'es',
      currency: 'DOP',
      trackingConsent: { decided: true, analytics: true },
      ...(opts.initialStoreState || {}),
    },
    now: opts.now ?? 1_700_000_000_000,
  });
  const coordinator = createSessionCoordinator(adapter.ports);
  coordinator.start();
  return { adapter, coordinator };
}

test('1. Arranque en frío sin sesión marca authInitialized y no abre streams', async () => {
  const { adapter, coordinator } = setupHarness();
  await adapter.emitAuth(null);

  const st = adapter.getState();
  assert.equal(st.authInitialized, true);
  assert.equal(st.isLoggedIn, false);
  assert.equal(st.user, null);
  assert.deepEqual(adapter.getSubscribeCounts(), {
    profile: 0,
    addresses: 0,
    orders: 0,
    notifications: 0,
    cart: 0,
  });
  coordinator.stop();
});

test('2. Login exitoso hidrata una sola vez los 5 canales y es idempotente ante re-emisión del mismo uid', async () => {
  const { adapter, coordinator } = setupHarness();
  const userA = {
    uid: 'user_alpha_001',
    email: 'ana@schopy.app',
    displayName: 'Ana RD',
    emailVerified: true,
    authTimeMs: adapter.now(),
  };

  await adapter.emitAuth(userA);
  await adapter.emitAuth(userA); // re-emisión del mismo uid

  const st = adapter.getState();
  assert.equal(st.isLoggedIn, true);
  assert.equal(st.sessionHydrated, true);
  assert.equal(st.user.uid, 'user_alpha_001');
  assert.deepEqual(adapter.getSubscribeCounts(), {
    profile: 1,
    addresses: 1,
    orders: 1,
    notifications: 1,
    cart: 1,
  });

  adapter.emitAddresses([{ id: 'addr-1', label: 'Casa', city: 'Santiago' }]);
  assert.equal(adapter.getState().address.id, 'addr-1');

  adapter.emitNotifications([{ id: 'n1', read: false }, { id: 'n2', read: true }]);
  assert.equal(adapter.getState().hasUnreadNotifications, true);

  coordinator.stop();
});

test('3. Perfil inexistente no inventa tallas por defecto y deja userProfile.sizes vacío', async () => {
  const { adapter, coordinator } = setupHarness();
  await adapter.emitAuth({
    uid: 'user_new_0002',
    email: 'nuevo@schopy.app',
    emailVerified: true,
    authTimeMs: adapter.now(),
  });

  adapter.emitProfile(null);
  const st = adapter.getState();
  assert.deepEqual(st.userProfile, { sizes: {}, preferences: { categories: [] } });
  assert.equal(st.userPoints, 0);
  coordinator.stop();
});

test('4. Hidratación inicial de carrito adopta remoto o fusiona ítems locales respetando stock efectivo', async () => {
  // Caso A: carrito local vacío -> adopta remoto sin reescribir
  const h1 = setupHarness();
  await h1.adapter.emitAuth({
    uid: 'user_cart_001',
    email: 'cart@schopy.app',
    emailVerified: true,
    authTimeMs: h1.adapter.now(),
  });
  h1.adapter.emitCart([
    { productId: 'prod-1', color: 'Negro', dimensions: { tallas: '40' }, size: '40', quantity: 2 },
  ]);
  assert.equal(h1.adapter.getState().cart.length, 1);
  assert.equal(h1.adapter.getState().cart[0].quantity, 2);
  assert.equal(h1.adapter.getPersistedCartWrites().length, 0);
  h1.coordinator.stop();

  // Caso B: carrito local con 2 de talla 42 + remoto con 2 de talla 40 (stock total = 3 -> fusiona y acota a 1 de 42)
  const h2 = setupHarness({
    initialStoreState: {
      cart: [
        { productId: 'prod-1', color: 'Negro', dimensions: { tallas: '42' }, size: '42', quantity: 2 },
      ],
    },
  });
  await h2.adapter.emitAuth({
    uid: 'user_cart_002',
    email: 'cart2@schopy.app',
    emailVerified: true,
    authTimeMs: h2.adapter.now(),
  });
  h2.adapter.emitCart([
    { productId: 'prod-1', color: 'Negro', dimensions: { tallas: '40' }, size: '40', quantity: 2 },
  ]);
  const totalQty = h2.adapter.getState().cart.reduce((sum, it) => sum + it.quantity, 0);
  assert.equal(totalQty, 3);
  assert.equal(h2.adapter.getPersistedCartWrites().length, 1);
  h2.coordinator.stop();
});

test('5. setOrdersLimit re-suscribe únicamente el stream de órdenes sin tocar los otros 4', async () => {
  const { adapter, coordinator } = setupHarness();
  await adapter.emitAuth({
    uid: 'user_orders_01',
    email: 'orders@schopy.app',
    emailVerified: true,
    authTimeMs: adapter.now(),
  });

  coordinator.setOrdersLimit(40);
  assert.equal(adapter.getState().ordersLimit, 40);
  assert.deepEqual(adapter.getSubscribeCounts(), {
    profile: 1,
    addresses: 1,
    orders: 2,
    notifications: 1,
    cart: 1,
  });
  assert.deepEqual(adapter.getUnsubscribeCounts(), {
    profile: 0,
    addresses: 0,
    orders: 1,
    notifications: 0,
    cart: 0,
  });
  coordinator.stop();
});

test('6. recordActivity reinicia el timeout de inactividad (30 min) y expira tras 30 min sin actividad', async () => {
  const { adapter, coordinator } = setupHarness();
  await adapter.emitAuth({
    uid: 'user_idle_0001',
    email: 'idle@schopy.app',
    emailVerified: true,
    authTimeMs: adapter.now(),
  });

  // Avanza 20 min y hay actividad -> reinicia reloj
  await adapter.advanceTime(20 * 60 * 1000);
  coordinator.recordActivity();

  // Otros 20 min (40 min totales, pero solo 20 desde última actividad) -> sigue activo
  await adapter.advanceTime(20 * 60 * 1000);
  assert.equal(adapter.getState().isLoggedIn, true);

  // 11 min más sin actividad (> 30 min) -> expira
  await adapter.advanceTime(11 * 60 * 1000);
  assert.equal(adapter.getState().isLoggedIn, false);
  assert.ok(adapter.getAuditEvents().some((e) => e.type === 'SESSION_EXPIRED' && e.details.reason === 'idle_timeout'));
  coordinator.stop();
});

test('7. Frescura de sesión (7 días) evaluada contra authTimeMs expira al reabrir con token vencido', async () => {
  const now = 1_700_000_000_000;
  const { adapter, coordinator } = setupHarness({ now });
  await adapter.emitAuth({
    uid: 'user_stale_001',
    email: 'stale@schopy.app',
    emailVerified: true,
    authTimeMs: now - DEFAULT_SESSION_CONFIG.sessionMaxAgeMs - 60_000,
  });

  assert.equal(adapter.getState().isLoggedIn, false);
  assert.equal(adapter.getSignOutCalls().length, 1);
  assert.ok(
    adapter.getAuditEvents().some(
      (e) => e.type === 'SESSION_EXPIRED' && e.details.reason === 'session_max_age_exceeded'
    )
  );
  coordinator.stop();
});

test('8. Vuelta de background (> 1h) revalida token y cierra sesión si falla', async () => {
  const { adapter, coordinator } = setupHarness();
  await adapter.emitAuth({
    uid: 'user_bg_00001',
    email: 'bg@schopy.app',
    emailVerified: true,
    authTimeMs: adapter.now(),
  });

  await adapter.emitAppState('background');
  await adapter.advanceTime(65 * 60 * 1000);
  adapter.failNextRefresh();
  await adapter.emitAppState('active');

  assert.equal(adapter.getState().isLoggedIn, false);
  assert.ok(
    adapter.getAuditEvents().some(
      (e) => e.type === 'SESSION_EXPIRED' && e.details.reason === 'foreground_revalidation_failed'
    )
  );
  coordinator.stop();
});

test('9. logout cancela los 5 streams y resetea atómicamente todo el estado transitorio', async () => {
  const { adapter, coordinator } = setupHarness();
  await adapter.emitAuth({
    uid: 'user_logout_01',
    email: 'out@schopy.app',
    emailVerified: true,
    authTimeMs: adapter.now(),
  });
  adapter.emitProfile({ points: 350, profile: { sizes: { shirts: { system: 'INTL', value: 'L' } } } });
  adapter.emitAddresses([{ id: 'a1', label: 'Oficina' }]);
  adapter.emitOrders([{ id: 'SCH-1', status: 'pending' }]);
  adapter.emitNotifications([{ id: 'n1', read: false }]);
  adapter.emitCart([{ productId: 'prod-1', size: '40', quantity: 1 }]);
  adapter.patchState({
    discountCode: 'SCHOPY10',
    discountAmount: 250,
    couponRule: { code: 'SCHOPY10' },
    activeOrder: { id: 'SCH-1' },
    ordersLimit: 60,
  });

  await coordinator.logout({ revokeAllDevices: true });

  const st = adapter.getState();
  assert.equal(st.isLoggedIn, false);
  assert.equal(st.user, null);
  assert.deepEqual(st.userProfile, { sizes: {}, preferences: { categories: [] } });
  assert.equal(st.userPoints, 0);
  assert.deepEqual(st.orders, []);
  assert.equal(st.ordersLimit, DEFAULT_SESSION_CONFIG.ordersPageStep);
  assert.equal(st.activeOrder, null);
  assert.deepEqual(st.addresses, []);
  assert.equal(st.address, null);
  assert.deepEqual(st.cart, []);
  assert.equal(st.discountCode, '');
  assert.equal(st.discountAmount, 0);
  assert.equal(st.couponRule, null);
  assert.deepEqual(st.appNotifications, []);
  assert.equal(st.hasUnreadNotifications, false);
  assert.deepEqual(adapter.getUnsubscribeCounts(), {
    profile: 1,
    addresses: 1,
    orders: 1,
    notifications: 1,
    cart: 1,
  });
  assert.equal(adapter.getClearCacheCalls(), 1);
  assert.equal(adapter.getSignOutCalls()[0].revokeAllDevices, true);
  coordinator.stop();
});

test('10. Cambio de cuenta limpia datos personales persistidos pero conserva preferencias de dispositivo', async () => {
  const { adapter, coordinator } = setupHarness({
    initialStoreState: {
      wishlistIds: ['prod-1'],
      followedStores: [{ id: 'v1', name: 'Tienda A' }],
      recentlyViewed: ['prod-1'],
      recentlyViewedAt: { 'prod-1': 123 },
      searchHistory: ['tenis'],
      userInterests: { Moda: 3 },
      lastAuthenticatedUid: 'user_account_A',
    },
  });

  // Mismo uid -> conserva datos personales
  await adapter.emitAuth({
    uid: 'user_account_A',
    email: 'a@schopy.app',
    emailVerified: true,
    authTimeMs: adapter.now(),
  });
  assert.deepEqual(adapter.getState().wishlistIds, ['prod-1']);

  // Cambio a uid distinto -> limpia datos personales, conserva darkMode/language/currency/trackingConsent
  await adapter.emitAuth({
    uid: 'user_account_B',
    email: 'b@schopy.app',
    emailVerified: true,
    authTimeMs: adapter.now(),
  });
  const st = adapter.getState();
  assert.deepEqual(st.wishlistIds, []);
  assert.deepEqual(st.followedStores, []);
  assert.deepEqual(st.recentlyViewed, []);
  assert.deepEqual(st.searchHistory, []);
  assert.deepEqual(st.userInterests, {});
  assert.equal(st.darkMode, true);
  assert.equal(st.language, 'es');
  assert.equal(st.currency, 'DOP');
  assert.equal(st.trackingConsent.analytics, true);
  assert.equal(st.lastAuthenticatedUid, 'user_account_B');
  coordinator.stop();
});

test('11. Bloqueo por intentos fallidos bloquea tras 5 fallos y libera al expirar o resetear', () => {
  const { adapter, coordinator } = setupHarness();
  for (let i = 0; i < 4; i++) {
    const r = coordinator.recordLoginFailure();
    assert.equal(r.locked, false);
    assert.equal(coordinator.checkLoginAllowed().allowed, true);
  }
  const fifth = coordinator.recordLoginFailure();
  assert.equal(fifth.locked, true);
  const blocked = coordinator.checkLoginAllowed();
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0);

  // Avanza > 30 min -> se libera
  adapter.advanceClockOnly(DEFAULT_SESSION_CONFIG.loginLockMs + 1000);
  assert.equal(coordinator.checkLoginAllowed().allowed, true);

  // Reset explícito
  coordinator.recordLoginFailure();
  coordinator.resetLoginFailures();
  assert.deepEqual(adapter.getState().loginAttempts, []);
  assert.equal(adapter.getState().lockedUntil, 0);
  coordinator.stop();
});

test('12. verifyActiveSession y verifyAdminAccess validan uid y claims admin con correo verificado', async () => {
  const { adapter, coordinator } = setupHarness();
  assert.equal(coordinator.verifyActiveSession().ok, false);

  await adapter.emitAuth({
    uid: 'user_admin_001',
    email: 'admin@schopy.app',
    emailVerified: true,
    claims: { role: 'admin' },
    authTimeMs: adapter.now(),
  });

  assert.equal(coordinator.verifyActiveSession().ok, true);
  const adm = await coordinator.verifyAdminAccess();
  assert.equal(adm.isAdmin, true);

  // Sin emailVerified -> denegado
  await adapter.emitAuth({
    uid: 'user_admin_002',
    email: 'unverified@schopy.app',
    emailVerified: false,
    claims: { role: 'superadmin' },
    authTimeMs: adapter.now(),
  });
  const denied = await coordinator.verifyAdminAccess();
  assert.equal(denied.isAdmin, false);
  coordinator.stop();
});

