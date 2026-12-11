'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const reviewsCore = require('../functions/security/reviewsCore');
const { createReviewsService } = require('../src/domain/reviewsServiceCore');
const { createInMemoryReviewsAdapter } = require('../src/adapters/inMemoryReviewsAdapter');
const privacyConsentCore = require('../src/domain/privacyConsentCore');
const { createPrivacyConsentService } = require('../src/domain/privacyConsentServiceCore');
const { createInMemoryPrivacyAdapter } = require('../src/adapters/inMemoryPrivacyAdapter');

const ROOT = path.resolve(__dirname, '..');

test('1. validateReviewSubmission valida IDs, estrellas enteras [1..5] y sanitiza XSS en comentario', () => {
  const badRating = reviewsCore.validateReviewSubmission({
    productId: 'prod-1',
    rating: 0,
    comment: 'Malo',
  });
  assert.equal(badRating.ok, false);

  const missingTarget = reviewsCore.validateReviewSubmission({
    rating: 5,
    comment: 'Excelente',
  });
  assert.equal(missingTarget.ok, false);

  const ok = reviewsCore.validateReviewSubmission({
    productId: 'prod-1',
    vendorId: 'vend-1',
    rating: 4.9,
    comment: '<script>alert(1)</script> Muy buen producto en RD',
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.payload.rating, 4);
  assert.equal(ok.payload.reviewType, 'product');
  assert.equal(ok.payload.comment, 'alert(1) Muy buen producto en RD');

  const svcOk = reviewsCore.validateReviewSubmission({
    vendorId: 'vend-9',
    rating: 5,
    comment: 'Excelente atención',
  });
  assert.equal(svcOk.ok, true);
  assert.equal(svcOk.payload.reviewType, 'service');
});

test('2. summarizeReviews, filterReviewsByStar y sortReviewsByRating calculan histograma único real', () => {
  const summary = reviewsCore.summarizeReviews([
    { id: 'r1', rating: 5, userName: 'Ana', comment: 'Top', createdAtMs: 1000, verifiedPurchase: true },
    { id: 'r2', rating: 4, userName: 'Luis', comment: 'Bien', createdAtMs: 3000 },
    { id: 'r3', rating: 2, userName: 'Eva', comment: 'Regular', createdAtMs: 2000 },
    { id: 'r4', rating: 5, userName: 'Pedro', comment: 'Excelente', createdAtMs: 4000 },
  ]);

  assert.equal(summary.totalCount, 4);
  assert.equal(summary.avgRating, 4);
  assert.deepEqual(summary.starCounts, { 5: 2, 4: 1, 3: 0, 2: 1, 1: 0 });
  assert.equal(summary.lowCount, 1);
  assert.equal(summary.distribution[0].stars, 5);
  assert.equal(summary.distribution[0].percent, 50);
  assert.equal(summary.reviews[0].id, 'r4'); // más reciente primero
  assert.ok(summary.reviews[0].dateLabel.length > 0);

  assert.equal(reviewsCore.filterReviewsByStar(summary.reviews, 5).length, 2);
  assert.equal(reviewsCore.filterReviewsByStar(summary.reviews, 'low').length, 1);
  const byRating = reviewsCore.sortReviewsByRating(summary.reviews);
  assert.equal(byRating[0].rating, 5);
  assert.equal(byRating[byRating.length - 1].rating, 2);
});

test('3. createReviewsService cachea lecturas, invalida tras publicar y notifica suscriptores (lectura-tras-escritura)', async () => {
  const adapter = createInMemoryReviewsAdapter({
    session: { uid: 'u-buyer', idToken: 'tok-buyer', name: 'María RD' },
    initialReviews: [
      { id: 'r-init', productId: 'p-10', userId: 'other', userName: 'Juan', rating: 3, comment: 'Ok', createdAtMs: 1000 },
    ],
    orders: [{ id: 'ord-1', userId: 'u-buyer', items: [{ id: 'p-10', vendorId: 'v-1' }] }],
  });
  const service = createReviewsService({
    authPort: adapter.authPort,
    reviewsPort: adapter.reviewsPort,
  });

  const initial = await service.listProductReviews('p-10');
  assert.equal(initial.totalCount, 1);
  assert.equal(adapter.stats.listProductCalls, 1);

  // Segunda lectura usa caché
  await service.listProductReviews('p-10');
  assert.equal(adapter.stats.listProductCalls, 1);

  let notifiedSummary = null;
  const unsub = service.subscribeProductReviews('p-10', (next) => {
    notifiedSummary = next;
  });

  const submitRes = await service.submitReview({
    productId: 'p-10',
    vendorId: 'v-1',
    rating: 5,
    comment: '<b>Brutal</b> calidad',
  });
  unsub();

  assert.equal(submitRes.ok, true);
  assert.equal(submitRes.verifiedPurchase, true);
  assert.equal(submitRes.review.comment, 'Brutal calidad');
  assert.equal(adapter.stats.listProductCalls, 2);
  assert.equal(notifiedSummary?.totalCount, 2);
  assert.equal(notifiedSummary?.avgRating, 4);
});

test('4. createReviewsService bloquea usuarios sin sesión y reseñas duplicadas', async () => {
  const adapter = createInMemoryReviewsAdapter({ session: null });
  const service = createReviewsService({
    authPort: adapter.authPort,
    reviewsPort: adapter.reviewsPort,
  });

  const noAuthRes = await service.submitReview({ productId: 'p-1', rating: 5, comment: 'Hola' });
  assert.equal(noAuthRes.ok, false);
  assert.equal(adapter.stats.submitCalls, 0);

  adapter.setSession({ uid: 'u-1', idToken: 'tok-1', name: 'Carlos' });
  const first = await service.submitReview({ productId: 'p-1', rating: 5, comment: 'Primera' });
  assert.equal(first.ok, true);

  const dup = await service.submitReview({ productId: 'p-1', rating: 4, comment: 'Segunda' });
  assert.equal(dup.ok, false);
  assert.match(dup.error, /Ya publicaste/);
});

test('5. createReviewsService.listUserReviews normaliza fechas sin .toDate() y ordena descendente', async () => {
  const adapter = createInMemoryReviewsAdapter({
    session: { uid: 'u-2', idToken: 'tok-2', name: 'Ana' },
    initialReviews: [
      { id: 'rev-a', productId: 'p1', userId: 'u-2', rating: 4, comment: 'Vieja', createdAt: '2026-10-01T00:00:00Z' },
      { id: 'rev-b', productId: 'p2', userId: 'u-2', rating: 5, comment: 'Nueva', createdAt: '2026-12-05T00:00:00Z' },
    ],
  });
  const service = createReviewsService({
    authPort: adapter.authPort,
    reviewsPort: adapter.reviewsPort,
  });

  const list = await service.listUserReviews();
  assert.deepEqual(
    list.map((r) => r.id),
    ['rev-b', 'rev-a']
  );
  assert.ok(list[0].dateLabel.length > 0);
});

test('6. privacyConsentCore marca wipePersonalization y apaga marketing al darse de baja', () => {
  const { trackingConsent, wipePersonalization } = privacyConsentCore.buildTrackingConsentState(
    { analytics: true, personalization: true, marketing: true },
    { personalization: false },
    { policyVersion: '2026.12.1', nowIso: () => '2026-12-10T10:00:00Z' }
  );
  assert.equal(trackingConsent.essential, true);
  assert.equal(trackingConsent.decided, true);
  assert.equal(trackingConsent.personalization, false);
  assert.equal(wipePersonalization, true);

  const unsubState = privacyConsentCore.buildMarketingUnsubscribeState(
    { push: true, orders: true, email: true, promos: true },
    { analytics: true, personalization: true, marketing: true },
    { nowIso: () => '2026-12-10T11:00:00Z' }
  );
  assert.equal(unsubState.notifications.email, false);
  assert.equal(unsubState.notifications.promos, false);
  assert.equal(unsubState.notifications.orders, true);
  assert.equal(unsubState.trackingConsent.marketing, false);
  assert.equal(unsubState.trackingConsent.analytics, true);
});

test('7. createPrivacyConsentService persiste consentimiento local y servidor al aceptar o rechazar cookies', async () => {
  const adapter = createInMemoryPrivacyAdapter({
    session: { uid: 'u-priv', idToken: 'tok-priv' },
  });
  const service = createPrivacyConsentService({
    authPort: adapter.authPort,
    statePort: adapter.statePort,
    privacyPort: adapter.privacyPort,
    policyVersion: '2026.12.1',
  });

  const accepted = await service.acceptAllCookies();
  assert.equal(accepted.ok, true);
  assert.equal(accepted.synced, true);
  assert.equal(adapter.getState().trackingConsent.analytics, true);
  assert.equal(adapter.serverConsentLog.length, 1);
  assert.equal(adapter.serverConsentLog[0].marketingOptIn, true);

  const rejected = await service.rejectOptionalCookies();
  assert.equal(rejected.wipePersonalization, true);
  assert.equal(adapter.getState().trackingConsent.marketing, false);
  assert.equal(adapter.serverConsentLog.length, 2);
});

test('8. createPrivacyConsentService sincroniza notificaciones y baja total de marketing', async () => {
  const adapter = createInMemoryPrivacyAdapter({
    session: { uid: 'u-notif', idToken: 'tok-notif' },
    initialConsent: { analytics: true, personalization: true, marketing: true },
    initialNotifications: { push: true, orders: true, email: true, promos: true },
  });
  const service = createPrivacyConsentService({
    authPort: adapter.authPort,
    statePort: adapter.statePort,
    privacyPort: adapter.privacyPort,
  });

  const prefRes = await service.updateNotificationPref('orders', false);
  assert.equal(prefRes.ok, true);
  assert.equal(prefRes.synced, true);
  assert.equal(adapter.getState().serverNotifications.orders, false);

  const unsubRes = await service.unsubscribeAllMarketing();
  assert.equal(unsubRes.ok, true);
  assert.equal(unsubRes.synced, true);
  assert.equal(adapter.getState().notifications.email, false);
  assert.equal(adapter.getState().notifications.promos, false);
  assert.equal(adapter.getState().trackingConsent.marketing, false);
  assert.equal(adapter.stats.unsubscribeCalls, 1);
  assert.equal(adapter.stats.legalConsentCalls, 1);
});

test('9. functions/index.js recordLegalConsent no bloquea usuarios no verificados y submitProductReview usa reviewsCore', () => {
  const fnSrc = fs.readFileSync(path.join(ROOT, 'functions', 'index.js'), 'utf8');
  assert.ok(fnSrc.includes("require('./security/reviewsCore')"));
  assert.ok(fnSrc.includes('reviewsCore.validateReviewSubmission'));

  const legalBlock = fnSrc.slice(
    fnSrc.indexOf('exports.recordLegalConsent'),
    fnSrc.indexOf('exports.unsubscribeEmail')
  );
  assert.equal(legalBlock.includes('email_verified'), false);
  assert.equal(legalBlock.includes('publicar reseñas'), false);
});

test('10. Vistas de reseñas ya no consultan ni escriben directo en Firestore ni extraen tokens manuales', () => {
  const files = [
    path.join(ROOT, 'src', 'components', 'product-detail', 'ProductReviews.js'),
    path.join(ROOT, 'src', 'components', 'ReviewsModal.js'),
    path.join(ROOT, 'src', 'components', 'RateOrderModal.js'),
    path.join(ROOT, 'src', 'screens', 'MyReviewsScreen.js'),
    path.join(ROOT, 'src', 'screens', 'VendorChatScreen.js'),
  ];
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    assert.ok(src.includes('getAppReviewsService'), `${path.basename(file)} debe usar getAppReviewsService`);
    assert.equal(src.includes('submitProductReviewApi'), false, `${path.basename(file)} no debe llamar pasamano`);
    assert.equal(src.includes("collection(db, 'reviews"), false, `${path.basename(file)} no debe acceder directo a reviews`);
  }
});

test('11. Vistas de privacidad delegan persistencia en getAppPrivacyService', () => {
  const files = [
    path.join(ROOT, 'src', 'components', 'CookiesPrivacySheet.js'),
    path.join(ROOT, 'src', 'screens', 'NotificationsSettingsScreen.js'),
    path.join(ROOT, 'src', 'screens', 'ConfigScreen.js'),
  ];
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    assert.ok(src.includes('getAppPrivacyService'), `${path.basename(file)} debe usar getAppPrivacyService`);
  }
  const cookiesSrc = fs.readFileSync(files[0], 'utf8');
  assert.equal(cookiesSrc.includes('recordLegalConsentApi'), false);
  const notifSrc = fs.readFileSync(files[1], 'utf8');
  assert.equal(notifSrc.includes('unsubscribeMarketingApi'), false);
});

test('12. Paridad 1:1 de reviewsCore.js entre Schopy y SchopyAdmin', () => {
  const appCore = fs.readFileSync(path.join(ROOT, 'functions', 'security', 'reviewsCore.js'), 'utf8');
  const adminCorePath = path.resolve(ROOT, '..', 'SchopyAdmin', 'functions', 'security', 'reviewsCore.js');
  assert.ok(fs.existsSync(adminCorePath), 'Debe existir espejo en SchopyAdmin');
  const adminCore = fs.readFileSync(adminCorePath, 'utf8');
  assert.equal(
    appCore.replace(/\r\n/g, '\n').trimEnd(),
    adminCore.replace(/\r\n/g, '\n').trimEnd()
  );
});

