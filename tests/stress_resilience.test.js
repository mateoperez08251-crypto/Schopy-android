'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');

const { calculateVerifiedOrder } = require('../functions/security/orderPricing');
const rustCore = require('../functions/rust/rustCore');
const variantCore = require('../functions/security/variantCore');
const { createOrderAfterSalesService } = require('../src/domain/orderAfterSalesCore');
const { createInMemoryAfterSalesAdapter } = require('../src/adapters/inMemoryAfterSalesAdapter');
const catalogCore = require('../functions/security/catalogCore');
const { createCatalogService } = require('../src/domain/catalogServiceCore');
const { createInMemoryCatalogAdapter } = require('../src/adapters/inMemoryCatalogAdapter');
const { createReviewsService } = require('../src/domain/reviewsServiceCore');
const { createInMemoryReviewsAdapter } = require('../src/adapters/inMemoryReviewsAdapter');
const { createPrivacyConsentService } = require('../src/domain/privacyConsentServiceCore');
const { createInMemoryPrivacyAdapter } = require('../src/adapters/inMemoryPrivacyAdapter');
const { checkRateLimitServer, _clearRateLimitBucketsForTest } = require('../functions/security/rateLimiter');

test('1. Stress: 2,000 cotizaciones de orden y validaciones DGII (JS + Rust WASM)', () => {
  const catalog = new Map([
    [
      'p-1',
      {
        id: 'p-1',
        title: 'Zapatilla Urbana RD',
        price: 1850,
        stock: 500,
        status: 'approved',
        vendor_id: 'v-1',
        colores: [
          { id: 'Negro', nombre: 'Negro', price: 1850 },
          { id: 'Azul', nombre: 'Azul', price: 2100 },
        ],
      },
    ],
  ]);
  const shippingCompanies = [{ id: 'c1', name: 'Envío Express', active: true }];
  const shippingZones = [
    {
      id: 'z-1',
      companyId: 'c1',
      provinciaIds: ['Santo Domingo'],
      baseRate: 200,
      perKgRate: 50,
      freeThreshold: 5000,
      estimatedDays: 2,
      active: true,
    },
  ];
  const couponDoc = { active: true, percent: 0.1, maxUses: 10000, usedCount: 0 };

  const start = performance.now();
  for (let i = 0; i < 2000; i++) {
    const color = i % 2 === 0 ? 'Negro' : 'Azul';
    const expectedPrice = color === 'Negro' ? 1850 : 2100;
    const quote = calculateVerifiedOrder({
      items: [{ id: 'p-1', price: expectedPrice, quantity: 1, color }],
      couponCode: 'PROMO10',
      couponDoc,
      catalogById: catalog,
      shipping: { provincia: 'Santo Domingo' },
      shippingCompanies,
      shippingZones,
    });
    assert.equal(quote.taxes, 0);
    assert.equal(quote.tamperDetected, false);
    assert.equal(rustCore.validateDgiiTaxIdRust('1-01-01992-1').valid, true);
  }
  const elapsedMs = performance.now() - start;
  assert.ok(elapsedMs < 4000, `2,000 cotizaciones tardaron demasiado: ${elapsedMs.toFixed(1)}ms`);
});

test('2. Stress: 500 operaciones rápidas de carrito respetan el tope compartido de stock', () => {
  const prod = {
    id: 'prod-pool',
    title: 'Camisa Lino',
    price: 1200,
    stock: 7,
    colores: [{ id: 'Blanco' }, { id: 'Beige' }],
    dimensiones: { tallas: ['S', 'M', 'L'] },
  };
  const productsById = new Map([[prod.id, prod]]);
  const colors = ['Blanco', 'Beige'];
  const sizes = ['S', 'M', 'L'];

  let cart = [];
  for (let i = 0; i < 500; i++) {
    const color = colors[i % colors.length];
    const size = sizes[i % sizes.length];
    if (i % 7 === 0 && cart.length > 0) {
      const target = cart[i % cart.length];
      const upd = variantCore.applyUpdateCartQty(cart, productsById, target.lineKey, -1);
      cart = upd.cart;
    } else {
      const added = variantCore.applyAddToCart(cart, productsById, {
        productId: prod.id,
        color,
        dimensions: { tallas: size },
        quantity: 2,
      });
      cart = added.cart;
    }

    const totalQty = cart.reduce((acc, line) => acc + line.quantity, 0);
    assert.ok(totalQty >= 0 && totalQty <= 7, `Stock violado en iteración ${i}: totalQty=${totalQty}`);
  }
});

test('3. Stress: 500 solicitudes concurrentes de cancelación y devolución sin estados inválidos', async () => {
  const adapter = createInMemoryAfterSalesAdapter({ uid: 'u-stress', idToken: 'tok-stress' });
  const service = createOrderAfterSalesService(adapter.ports);
  const now = Date.UTC(2026, 11, 10);

  const tasks = [];
  for (let i = 0; i < 500; i++) {
    const mod = i % 4;
    if (mod === 0) {
      tasks.push(
        service.submitCancellation({
          order: { id: `ord-c-${i}`, userId: 'u-stress', status: 'processing' },
          reason: 'Cambio',
        })
      );
    } else if (mod === 1) {
      tasks.push(
        service.submitCancellation({
          order: { id: `ord-d-${i}`, userId: 'u-stress', status: 'delivered', deliveredAt: now },
          reason: 'Tarde',
        })
      );
    } else if (mod === 2) {
      tasks.push(
        service.submitReturn({
          order: {
            id: `ord-r-${i}`,
            userId: 'u-stress',
            status: 'delivered',
            deliveredAt: now - 3 * 24 * 60 * 60 * 1000,
            items: [{ id: 'it-1', title: 'Tenis', price: 2000, quantity: 1 }],
          },
          selectedItems: [{ id: 'it-1', quantity: 1 }],
          reason: 'Talla incorrecta',
          mediaFiles: [{ id: 'm1', uri: 'file:///photo.jpg', kind: 'image' }],
        })
      );
    } else {
      tasks.push(
        service.submitReturn({
          order: {
            id: `ord-exp-${i}`,
            userId: 'u-stress',
            status: 'delivered',
            deliveredAt: now - 45 * 24 * 60 * 60 * 1000,
            items: [{ id: 'it-1', title: 'Tenis', price: 2000, quantity: 1 }],
          },
          selectedItems: [{ id: 'it-1', quantity: 1 }],
          reason: 'Expirado',
        })
      );
    }
  }

  const results = await Promise.all(tasks);
  let validCancels = 0;
  let blockedCancels = 0;
  let validReturns = 0;
  let blockedReturns = 0;

  for (let i = 0; i < results.length; i++) {
    const mod = i % 4;
    if (mod === 0 && results[i].ok) validCancels++;
    if (mod === 1 && !results[i].ok) blockedCancels++;
    if (mod === 2 && results[i].ok) validReturns++;
    if (mod === 3 && !results[i].ok) blockedReturns++;
  }

  assert.equal(validCancels, 125);
  assert.equal(blockedCancels, 125);
  assert.equal(validReturns, 125);
  assert.equal(blockedReturns, 125);
});

test('4. Stress: búsqueda y filtrado en español sobre catálogo mixto de 2,500 productos (0 fugas)', async () => {
  const rawProducts = Array.from({ length: 2500 }, (_, i) => {
    const blocked = i % 5 === 0; // 500 no aprobados
    return {
      id: `cat-${i}`,
      title:
        i % 3 === 0
          ? `Audífonos Bluetooth Pro #${i}`
          : i % 3 === 1
          ? `Sérum Vitamina C #${i}`
          : `Tenis Blancos Urban #${i}`,
      description: 'Garantía y entrega en República Dominicana',
      category: i % 2 === 0 ? 'Electrónica' : 'Belleza',
      brand: 'SchopyBrand',
      price: 500 + (i % 10) * 200,
      original_price: i % 4 === 0 ? 3000 : null,
      sold: i % 200,
      status: blocked ? 'pending' : 'approved',
      created_at: new Date(Date.UTC(2026, 11, 1) + i * 60_000).toISOString(),
    };
  });

  const adapter = createInMemoryCatalogAdapter({ products: rawProducts });
  const service = createCatalogService({ catalogPort: adapter });
  const page0 = await service.fetchCatalogPage({ page: 0, limit: 24 });
  assert.equal(page0.items.length, 24);
  assert.equal(page0.items.every((p) => p.isPublic), true);

  const queries = ['audifonos', 'serum', 'teniz', 'bluetooth', 'vitamina'];
  const start = performance.now();
  for (let i = 0; i < 25; i++) {
    const res = catalogCore.filterAndRankCatalog(rawProducts, {
      query: queries[i % queries.length],
      onlyDeals: i % 2 === 0,
      sort: i % 3 === 0 ? 'newest' : 'relevance',
    });
    assert.ok(res.items.length > 0);
    assert.equal(
      res.items.some((p) => !catalogCore.isProductPubliclyVisible(p)),
      false,
      'Filtró un producto no aprobado'
    );
  }
  const avgMs = (performance.now() - start) / 25;
  assert.ok(avgMs < 200, `Búsqueda promedio demasiado lenta sobre 2,500 ítems: ${avgMs.toFixed(1)}ms`);
});

test('5. Stress: 300 reseñas + 500 toggles de privacidad sin fugas de caché o suscriptores', async () => {
  const revAdapter = createInMemoryReviewsAdapter({
    session: { uid: 'u-1', idToken: 'tok-1', name: 'Luis' },
  });
  const reviewsService = createReviewsService({
    authPort: revAdapter.authPort,
    reviewsPort: revAdapter.reviewsPort,
  });

  let callbackHits = 0;
  const unsub = reviewsService.subscribeProductReviews('prod-0', () => {
    callbackHits++;
  });

  for (let i = 0; i < 300; i++) {
    revAdapter.setSession({ uid: `user-${i % 100}`, idToken: `tok-${i % 100}`, name: 'User' });
    const res = await reviewsService.submitReview({
      productId: `prod-${i % 60}`,
      rating: (i % 5) + 1,
      comment: `Reseña de prueba #${i}`,
    });
    if (i < 60) assert.equal(res.ok, true);
  }
  const hitsWhileSubscribed = callbackHits;
  unsub();

  revAdapter.setSession({ uid: 'user-extra', idToken: 'tok-extra', name: 'Extra' });
  await reviewsService.submitReview({ productId: 'prod-0', rating: 5, comment: 'Nueva' });
  assert.equal(callbackHits, hitsWhileSubscribed, 'Listener desuscrito recibió evento');

  const privAdapter = createInMemoryPrivacyAdapter({
    session: { uid: 'u-priv', idToken: 'tok-priv' },
  });
  const privService = createPrivacyConsentService({
    authPort: privAdapter.authPort,
    statePort: privAdapter.statePort,
    privacyPort: privAdapter.privacyPort,
  });

  for (let i = 0; i < 501; i++) {
    if (i % 3 === 0) await privService.acceptAllCookies();
    else if (i % 3 === 1) await privService.updateNotificationPref('orders', i % 2 === 0);
    else await privService.unsubscribeAllMarketing();
  }
  const finalState = privAdapter.getState();
  assert.equal(finalState.notifications.email, false);
  assert.equal(finalState.trackingConsent.marketing, false);
  assert.equal(privAdapter.stats.legalConsentCalls > 0, true);
});

test('6. Stress: rateLimiter soporta ráfaga de 2,000 peticiones y limita exactamente al alcanzar maxHits', async () => {
  _clearRateLimitBucketsForTest();
  const baseNow = 1_700_000_000_000;
  let allowedCount = 0;
  let blockedCount = 0;

  for (let ip = 0; ip < 40; ip++) {
    for (let req = 0; req < 50; req++) {
      const res = await checkRateLimitServer({
        key: `ip-${ip}`,
        maxHits: 20,
        windowMs: 60_000,
        now: baseNow + req,
      });
      if (res.allowed) allowedCount++;
      else blockedCount++;
    }
  }

  _clearRateLimitBucketsForTest();
  assert.equal(allowedCount, 40 * 20);
  assert.equal(blockedCount, 40 * 30);
});
