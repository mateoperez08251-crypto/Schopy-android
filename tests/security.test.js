const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const { hashPassword, verifyPassword } = require('../functions/security/passwordHash');
const {
  escapeHtml,
  sanitizeInput,
  sanitizePayloadObject,
  sanitizeHttpsUrl,
  validateStrongPassword,
  validateUploadBuffer,
  sanitizePostgrestSearch,
  validateJsonBodySize,
} = require('../functions/security/validators');
const {
  checkRateLimitServer,
  _clearRateLimitBucketsForTest,
} = require('../functions/security/rateLimiter');
const { enforceCors } = require('../functions/security/headers');
const {
  generateCsrfToken,
  verifyCsrfToken,
  buildSessionCookieHeader,
  enforceCsrf,
} = require('../functions/security/csrf');
const {
  createResetTokenRecord,
  validateResetTokenRecord,
} = require('../functions/security/passwordReset');
const { calculateVerifiedOrder } = require('../functions/security/orderPricing');
const {
  recordSecurityAudit,
  _clearAuditSpikeStateForTest,
} = require('../functions/security/auditLogger');

const ROOT = path.resolve(__dirname, '..');

function makeMockRes() {
  const headers = {};
  let statusCode = 200;
  let jsonBody = null;
  let rawBody = null;
  return {
    headers,
    get statusCode() {
      return statusCode;
    },
    get jsonBody() {
      return jsonBody;
    },
    get rawBody() {
      return rawBody;
    },
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(obj) {
      jsonBody = obj;
      return this;
    },
    send(val) {
      rawBody = val;
      return this;
    },
  };
}

test('1. Password hashing uses scrypt with unique random salts and timing-safe verify', async () => {
  const h1 = await hashPassword('SchopyPass2026!');
  const h2 = await hashPassword('SchopyPass2026!');

  assert.ok(h1.startsWith('scrypt$16384$8$1$'));
  assert.notEqual(h1, h2, 'Salts deben ser únicos');
  assert.equal(await verifyPassword('SchopyPass2026!', h1), true);
  assert.equal(await verifyPassword('WrongPass2026!', h1), false);
  assert.equal(await verifyPassword('SchopyPass2026!', h1.slice(0, -4) + '0000'), false);
});

test('2. Input validators: password complexity, XSS escaping, nested script strip, URL & prototype pollution', async () => {
  const clientValidators = await import('../src/utils/validators.js');

  assert.equal(clientValidators.validatePassword('12345678', { requireComplexity: true }).ok, false);
  assert.equal(clientValidators.validatePassword('password', { requireComplexity: true }).ok, false);
  assert.equal(validateStrongPassword('weak').ok, false);
  assert.equal(validateStrongPassword('alllowercase1').ok, false);
  assert.equal(validateStrongPassword('Schopy2026!').ok, true);

  const xss = '<script>alert(1)</script><img src=x onerror=alert(1)>';
  const escaped = clientValidators.escapeHtml(xss);
  assert.equal(escaped.includes('<'), false);
  assert.equal(escaped.includes('>'), false);
  assert.equal(escapeHtml(xss), escaped);

  const nestedScript = '<scr<script>ipt>alert(1)</script>Hola';
  const stripped = sanitizeInput(nestedScript);
  assert.equal(stripped.toLowerCase().includes('script'), false);
  assert.equal(stripped.includes('<'), false);

  assert.equal(clientValidators.sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(clientValidators.sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(clientValidators.sanitizeUrl('http://evil.com/x'), '');
  assert.equal(clientValidators.sanitizeUrl('https://schopy.app/p/1'), 'https://schopy.app/p/1');
  assert.equal(sanitizeHttpsUrl('javascript:alert(1)'), '');

  const polluted = JSON.parse('{"name":"<b>Ana</b>","__proto__":{"isAdmin":true},"constructor":{"bad":1}}');
  const cleanObj = sanitizePayloadObject(polluted);
  assert.equal(cleanObj.name, 'Ana');
  assert.equal(Object.prototype.hasOwnProperty.call(cleanObj, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(cleanObj, 'constructor'), false);
});

test('3. Rate limiter enforces sliding window limit per key', async () => {
  _clearRateLimitBucketsForTest();
  const now = 1_700_000_000_000;

  for (let i = 0; i < 5; i++) {
    const res = await checkRateLimitServer({ key: 'login:test', maxHits: 5, windowMs: 60_000, now: now + i });
    assert.equal(res.allowed, true);
  }

  const blocked = await checkRateLimitServer({ key: 'login:test', maxHits: 5, windowMs: 60_000, now: now + 10 });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);

  const otherKey = await checkRateLimitServer({ key: 'login:other', maxHits: 5, windowMs: 60_000, now: now + 10 });
  assert.equal(otherKey.allowed, true);
});

test('4. Strict CORS allowlist & HTTP Security Headers', () => {
  const resAllowed = makeMockRes();
  const allowed = enforceCors(
    { method: 'POST', headers: { origin: 'https://schopy.app' } },
    resAllowed,
    { NODE_ENV: 'production' }
  );
  assert.equal(allowed.allowed, true);
  assert.equal(resAllowed.headers['access-control-allow-origin'], 'https://schopy.app');
  assert.ok(resAllowed.headers['strict-transport-security'].includes('max-age='));
  assert.equal(resAllowed.headers['x-content-type-options'], 'nosniff');
  assert.equal(resAllowed.headers['x-frame-options'], 'DENY');
  assert.ok(resAllowed.headers['content-security-policy'].includes("frame-ancestors 'none'"));
  assert.equal(resAllowed.headers['referrer-policy'], 'no-referrer');

  const resBlocked = makeMockRes();
  const blocked = enforceCors(
    { method: 'POST', headers: { origin: 'https://evil-attacker.com' } },
    resBlocked,
    { NODE_ENV: 'production' }
  );
  assert.equal(blocked.allowed, false);
  assert.equal(resBlocked.statusCode, 403);
});

test('5. Session cookie attributes & HMAC CSRF protection', () => {
  const cookie = buildSessionCookieHeader('abc.session.value', 3600, true);
  assert.ok(cookie.startsWith('__Host-session='));
  assert.ok(cookie.includes('HttpOnly'));
  assert.ok(cookie.includes('Secure'));
  assert.ok(cookie.includes('SameSite=Strict'));

  const secret = 'test-hmac-secret-32-chars-minimum!';
  const token = generateCsrfToken('user123', secret, 1_700_000_000_000);
  assert.equal(verifyCsrfToken(token, 'user123', secret, 7_200_000, 1_700_000_010_000), true);
  assert.equal(verifyCsrfToken(token, 'otherUser', secret, 7_200_000, 1_700_000_010_000), false);
  assert.equal(verifyCsrfToken(token.slice(0, -2) + 'ff', 'user123', secret, 7_200_000, 1_700_000_010_000), false);
  assert.equal(verifyCsrfToken(token, 'user123', secret, 7_200_000, 1_700_010_000_000), false);

  const allowedOrigins = new Set(['https://schopy.app']);
  assert.equal(
    enforceCsrf(
      { method: 'POST', headers: { origin: 'https://schopy.app' } },
      { uid: 'user123', secret, allowedOrigins }
    ).ok,
    false,
    'Debe exigir X-Requested-With / X-Schopy-Client'
  );

  const freshToken = generateCsrfToken('user123', secret);
  assert.equal(
    enforceCsrf(
      {
        method: 'POST',
        headers: {
          origin: 'https://schopy.app',
          'x-requested-with': 'XMLHttpRequest',
          cookie: '__Host-session=abc',
          'x-csrf-token': freshToken,
        },
      },
      { uid: 'user123', secret, allowedOrigins }
    ).ok,
    true
  );
});

test('6. Password recovery tokens expire after 15 minutes and are single-use', () => {
  const t0 = 1_700_000_000_000;
  const { rawToken, record } = createResetTokenRecord({
    uid: 'uid123',
    email: 'user@schopy.app',
    now: t0,
  });

  assert.equal(validateResetTokenRecord(record, rawToken, t0 + 5 * 60_000).ok, true);
  assert.equal(validateResetTokenRecord(record, rawToken, t0 + 16 * 60_000).ok, false);
  assert.equal(validateResetTokenRecord({ ...record, used: true }, rawToken, t0 + 1000).ok, false);
  assert.equal(validateResetTokenRecord(record, 'tampered_token_1234567890', t0 + 1000).ok, false);
});

test('7. Upload validation blocks SVG XSS, executables, spoofed headers, and oversized files', async () => {
  const clientValidators = await import('../src/utils/validators.js');

  const jpegMagic = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const exeMagic = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
  const svgSpoof = Buffer.from('<svg onload=alert(1)>');

  assert.equal(
    validateUploadBuffer({ mimeType: 'image/jpeg', sizeBytes: 1024, fileName: 'foto.jpg', headerBytes: jpegMagic }).ok,
    true
  );
  assert.equal(
    validateUploadBuffer({ mimeType: 'image/png', sizeBytes: 1024, fileName: 'foto.png', headerBytes: pngMagic }).ok,
    true
  );
  assert.equal(
    validateUploadBuffer({ mimeType: 'image/svg+xml', sizeBytes: 500, fileName: 'xss.svg', headerBytes: svgSpoof }).ok,
    false
  );
  assert.equal(
    validateUploadBuffer({ mimeType: 'image/jpeg', sizeBytes: 1024, fileName: 'malware.jpg', headerBytes: exeMagic }).ok,
    false
  );
  assert.equal(
    validateUploadBuffer({ mimeType: 'image/jpeg', sizeBytes: 1024, fileName: 'spoof.jpg', headerBytes: svgSpoof }).ok,
    false
  );
  assert.equal(
    validateUploadBuffer({ mimeType: 'image/jpeg', sizeBytes: 8 * 1024 * 1024, fileName: 'big.jpg', headerBytes: jpegMagic }).ok,
    false
  );
  assert.equal(
    validateUploadBuffer({ mimeType: 'image/jpeg', sizeBytes: 1024, fileName: 'foto.jpg' }).ok,
    false,
    'Sin headerBase64 no se puede verificar el contenido: debe fallar'
  );

  assert.equal(
    clientValidators.validateMediaAsset({ uri: 'file:///tmp/evil.svg', mimeType: 'image/svg+xml', fileSize: 100 }).ok,
    false
  );
  assert.equal(
    clientValidators.validateMediaAsset({ uri: 'file:///tmp/big.jpg', mimeType: 'image/jpeg', fileSize: 7 * 1024 * 1024 }).ok,
    false
  );
  assert.equal(
    clientValidators.validateMediaAsset({ uri: 'file:///tmp/ok.webp', mimeType: 'image/webp', fileSize: 500_000 }).ok,
    true
  );
});

test('8. Server-side order pricing defeats client price tampering and enforces pending_verification', () => {
  const catalog = new Map([
    ['prod-1', { id: 'prod-1', title: 'Tenis Pro', price: 100, stock: 5, status: 'approved', vendor_id: 'v1' }],
    ['prod-out', { id: 'prod-out', title: 'Agotado', price: 50, stock: 0, status: 'approved', vendor_id: 'v1' }],
  ]);

  const verified = calculateVerifiedOrder({
    items: [{ id: 'prod-1', price: 0.01, quantity: 1 }],
    catalogById: catalog,
    shipping: { provincia: 'Santo Domingo' },
    shippingCompanies: [{ id: 'c1', name: 'Empresa RD', active: true }],
    shippingZones: [{ id: 'z1', name: 'SD', companyId: 'c1', provinciaIds: ['Santo Domingo'], baseRate: 150, perKgRate: 0, freeThreshold: 1500, active: true }],
    clientTotals: { total: 0.01 },
  });

  assert.equal(verified.subtotal, 100);
  assert.equal(verified.taxes, 0);
  assert.equal(verified.shippingCost, 150);
  assert.equal(verified.total, 250);
  assert.equal(verified.tamperDetected, true);
  assert.equal(verified.paymentStatus, 'pending_verification');

  assert.throws(() =>
    calculateVerifiedOrder({
      items: [{ id: 'prod-out', price: 50, quantity: 1 }],
      catalogById: catalog,
    })
  );
});

test('9. Security audit logger redacts secrets and triggers spike alerts', async () => {
  _clearAuditSpikeStateForTest();
  const t0 = 1_700_000_000_000;

  let lastResult;
  for (let i = 0; i < 5; i++) {
    lastResult = await recordSecurityAudit({
      type: 'UNAUTHORIZED_ADMIN_ACCESS',
      severity: 'HIGH',
      uid: 'attacker-1',
      ip: '203.0.113.42',
      details: { token: 'secret-jwt-value', password: '123', screen: 'AdminAIChat' },
      now: t0 + i * 1000,
    });
  }

  assert.equal(lastResult.entry.details.token, '[REDACTED]');
  assert.equal(lastResult.entry.details.password, '[REDACTED]');
  assert.notEqual(lastResult.entry.ipHash, '203.0.113.42');
  assert.equal(lastResult.spike.spiked, true);
  assert.equal(lastResult.spike.count, 5);
});

test('10. Static infrastructure rules, headers, manifest, and secret purge checks', () => {
  const firestoreRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.equal(firestoreRules.includes('schopy.do@gmail.com'), false);
  assert.equal(firestoreRules.includes('allow get: if true'), false);
  assert.ok(firestoreRules.includes('allow create: if false'));
  assert.match(firestoreRules, /hasAny\(\[\s*'role',\s*'isAdmin',\s*'admin'/);

  const storageRules = fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8');
  assert.equal(/match\s+\/\{allPaths=\*\*\}\s*\{\s*allow\s+read:\s*if\s+true/m.test(storageRules), false);
  assert.ok(storageRules.includes('isSafeImage()'));
  assert.ok(storageRules.includes('underMaxMB('));

  const firebaseJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8'));
  const headers = firebaseJson.hosting.headers[0].headers.map((h) => h.key);
  assert.ok(headers.includes('Strict-Transport-Security'));
  assert.ok(headers.includes('Content-Security-Policy'));
  assert.ok(headers.includes('X-Frame-Options'));
  assert.ok(headers.includes('X-Content-Type-Options'));

  const manifest = fs.readFileSync(
    path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
    'utf8'
  );
  assert.ok(manifest.includes('android:usesCleartextTraffic="false"'));
  assert.ok(manifest.includes('android:allowBackup="false"'));
  assert.equal(/AIza[A-Za-z0-9_-]{20,}/.test(manifest), false);

  const appJson = fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8');
  assert.equal(/AIza[A-Za-z0-9_-]{20,}/.test(appJson), false);

  const startLog = fs.readFileSync(path.join(ROOT, '.expo', 'dev', 'logs', 'start.log'), 'utf8');
  assert.equal(/gsk_[A-Za-z0-9]{10,}/.test(startLog), false);

  assert.equal(fs.existsSync(path.join(ROOT, 'check_chats.js')), false);
  assert.equal(fs.existsSync(path.join(ROOT, 'src', 'utils', 'usersDb.js')), false);
});

test('11. Hardening v2: fail-closed CSRF, PostgREST escaping, body limits, coupon maxUses, order state-machine & Android prod manifest', () => {
  const { _testHelpers } = require('../functions/index');

  // 1. Fail-closed CSRF secret in production
  assert.throws(() => _testHelpers.getCsrfSecret({ NODE_ENV: 'production' }));
  assert.equal(
    _testHelpers.getCsrfSecret({ NODE_ENV: 'production', CSRF_HMAC_SECRET: 'valid-32-char-prod-secret-value!' }),
    'valid-32-char-prod-secret-value!'
  );
  assert.ok(_testHelpers.getCsrfSecret({ NODE_ENV: 'test' }).length >= 16);

  // 2. PostgREST search wildcard / filter injection escaping
  const cleanedSearch = sanitizePostgrestSearch('iphone%,(id.eq.1)*\\');
  assert.equal(/[%,()*\\]/.test(cleanedSearch), false);
  assert.ok(cleanedSearch.includes('iphone'));

  // 3. Body size limits in JSON requests
  const bigHeaderRes = validateJsonBodySize({ headers: { 'content-length': '200000' } }, 65536);
  assert.equal(bigHeaderRes.ok, false);
  assert.equal(bigHeaderRes.statusCode, 413);
  assert.equal(validateJsonBodySize({ body: { ok: true } }, 65536).ok, true);

  // 4. Coupon maxUses enforcement
  const catalog = new Map([
    ['prod-1', { id: 'prod-1', title: 'Tenis Pro', price: 100, stock: 5, status: 'approved', vendor_id: 'v1' }],
  ]);
  assert.throws(
    () =>
      calculateVerifiedOrder({
        items: [{ id: 'prod-1', price: 100, quantity: 1 }],
        couponCode: 'VIP20',
        couponDoc: { active: true, percent: 0.2, maxUses: 5, usedCount: 5 },
        catalogById: catalog,
      }),
    /límite máximo/
  );

  // 5. Firestore rules: coupons admin-only, vendor email_verified, order state-machine, coupon_redemptions
  const firestoreRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.ok(firestoreRules.includes('allow read, write: if isAdmin();'));
  assert.ok(firestoreRules.includes("request.resource.data.sender == 'user'"));
  assert.match(
    firestoreRules,
    /match \/reviews\/\{reviewId\} \{[\s\S]{0,240}allow create: if isAdmin\(\);/
  );

  // 5b. Reviews are created only through the Cloud Function via the reviews service/adapter
  const reviewsModal = fs.readFileSync(path.join(ROOT, 'src', 'components', 'ReviewsModal.js'), 'utf8');
  assert.equal(reviewsModal.includes("addDoc(collection(db, 'reviews')"), false);
  assert.ok(reviewsModal.includes('getAppReviewsService'));
  const vendorChat = fs.readFileSync(path.join(ROOT, 'src', 'screens', 'VendorChatScreen.js'), 'utf8');
  assert.equal(vendorChat.includes("collection(db, 'reviews')"), false);
  assert.ok(vendorChat.includes('getAppReviewsService'));
  const reviewsAdapter = fs.readFileSync(path.join(ROOT, 'src', 'adapters', 'firebaseReviewsAdapter.js'), 'utf8');
  assert.ok(reviewsAdapter.includes('submitProductReviewApi'));

  assert.ok(firestoreRules.includes('isValidVendorOrderStatus'));
  assert.ok(firestoreRules.includes('isValidCourierOrderStatus'));
  assert.ok(firestoreRules.includes('coupon_redemptions'));
  assert.match(firestoreRules, /function isApprovedVendor\(\)\s*\{\s*return isAuth\(\)\s*&&\s*request\.auth\.token\.email_verified == true/);

  // 6. Storage rules: aligned vendor owner check with email verification
  const storageRules = fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8');
  assert.ok(storageRules.includes('isVerifiedVendorOwner'));

  // 7. Android prod manifest stripped dev scheme & overlay permission
  const manifest = fs.readFileSync(
    path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
    'utf8'
  );
  assert.equal(manifest.includes('SYSTEM_ALERT_WINDOW'), false);
  assert.equal(manifest.includes('exp+schopy'), false);
  assert.ok(manifest.includes('android:scheme="schopy"'));

  // 8. Cloud Functions hardening markers
  const fnIndex = fs.readFileSync(path.join(ROOT, 'functions', 'index.js'), 'utf8');
  assert.ok(fnIndex.includes('unsub_public'));
  assert.ok(fnIndex.includes('SUPABASE_SECRETS'));
  assert.ok(fnIndex.includes('x-firebase-appcheck'));
  assert.ok(fnIndex.includes('db.runTransaction'));
  assert.ok(fnIndex.includes('coupon_redemptions'));
});

test('12. Unsubscribe tokens expire after 180 days and reject tampered payloads', () => {
  const { createUnsubscribeToken, verifyUnsubscribeToken } = require('../functions/compliance/emailService');
  const secret = 'test-unsubscribe-secret-32-chars-min!!';

  const fresh = createUnsubscribeToken({ email: 'user@schopy.app' }, secret);
  assert.equal(verifyUnsubscribeToken(fresh, secret).ok, true);

  const oldPayload = Buffer.from(
    JSON.stringify({ email: 'user@schopy.app', iat: Date.now() - 200 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const oldSig = crypto.createHmac('sha256', secret).update(oldPayload).digest('base64url');
  assert.equal(verifyUnsubscribeToken(`${oldPayload}.${oldSig}`, secret).ok, false);

  const noIatPayload = Buffer.from(JSON.stringify({ email: 'user@schopy.app' })).toString('base64url');
  const noIatSig = crypto.createHmac('sha256', secret).update(noIatPayload).digest('base64url');
  assert.equal(verifyUnsubscribeToken(`${noIatPayload}.${noIatSig}`, secret).ok, false);
});

test('13. Hardening v3 (H1-H6): groqProxy verified email & quota, public projections reviews_public/ads_public, App Check & RLS', () => {
  const { _testHelpers } = require('../functions/index');
  assert.equal(_testHelpers.getUtcDateKey(Date.UTC(2026, 11, 4, 15, 0, 0)), '2026-12-04');

  const fnIndex = fs.readFileSync(path.join(ROOT, 'functions', 'index.js'), 'utf8');
  assert.ok(fnIndex.includes('UNVERIFIED_AI_ATTEMPT'));
  assert.ok(fnIndex.includes('AI_DAILY_QUOTA_EXCEEDED'));
  assert.ok(fnIndex.includes('ai_usage_daily'));
  assert.ok(fnIndex.includes("collection('reviews_public')"));

  const firestoreRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.ok(firestoreRules.includes('match /reviews_public/{reviewId}'));
  assert.ok(firestoreRules.includes('match /ads_public/{adId}'));
  assert.match(firestoreRules, /match \/reviews\/\{reviewId\} \{[\s\S]{0,180}allow read: if isAdmin\(\)/);
  assert.match(firestoreRules, /match \/ads\/\{adId\} \{[\s\S]{0,160}allow read: if isAdmin\(\)/);

  const rlsSql = fs.readFileSync(path.join(ROOT, 'supabase', 'security_rls.sql'), 'utf8');
  assert.ok(rlsSql.includes('public.messages'));
  assert.ok(rlsSql.includes('messages_select_participant'));
  assert.ok(rlsSql.includes('storage_objects_select_owner'));

  const fbCfg = fs.readFileSync(path.join(ROOT, 'src', 'config', 'firebaseConfig.js'), 'utf8');
  assert.ok(fbCfg.includes('ReCaptchaEnterpriseProvider'));
});

test('14. Public tracking endpoint sanitizes PII and restricts live driver location to in_transit', () => {
  const { _testHelpers } = require('../functions/index');
  const sensitiveOrder = {
    status: 'in_transit',
    userId: 'uid_secret_123',
    userEmail: 'cliente@privado.do',
    phone: '809-555-0199',
    idCard: '001-0123456-7',
    clientName: 'María Pérez',
    driver: 'Carlos Gómez',
    companyName: 'Envíos Cibao',
    shipping: {
      address: 'Calle Secreta #42, Apto 3B',
      city: 'La Vega',
      provincia: 'La Vega',
      lat: 19.221948,
      lng: -70.528914,
    },
  };

  const trackingTransit = _testHelpers.sanitizePublicTrackingPayload(
    'SCH-998877',
    sensitiveOrder,
    'Logística Schopy RD',
    { lat: 19.214444, lng: -70.519999, updatedAtMs: 1765400000000 }
  );

  assert.equal(trackingTransit.status, 'in_transit');
  assert.equal(trackingTransit.driverFirstName, 'Carlos');
  assert.equal(trackingTransit.destinationCity, 'La Vega');
  assert.deepEqual(trackingTransit.destinationCoords, { lat: 19.222, lng: -70.529 });
  assert.deepEqual(trackingTransit.driverLocation, {
    lat: 19.214,
    lng: -70.52,
    updatedAtMs: 1765400000000,
  });

  const serialized = JSON.stringify(trackingTransit);
  assert.doesNotMatch(serialized, /uid_secret_123/);
  assert.doesNotMatch(serialized, /cliente@privado\.do/);
  assert.doesNotMatch(serialized, /809-555-0199/);
  assert.doesNotMatch(serialized, /001-0123456-7/);
  assert.doesNotMatch(serialized, /Calle Secreta/);
  assert.doesNotMatch(serialized, /María Pérez/);

  const trackingDelivered = _testHelpers.sanitizePublicTrackingPayload(
    'SCH-998877',
    { ...sensitiveOrder, status: 'delivered' },
    'Logística Schopy RD',
    { lat: 19.214444, lng: -70.519999 }
  );
  assert.equal(trackingDelivered.driverLocation, null, 'driverLocation solo debe exponerse en in_transit');

  const firestoreRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.match(firestoreRules, /match \/tracking_public\/\{trackingCode\}/);
  assert.match(firestoreRules, /allow list: if false;/);
  assert.match(firestoreRules, /match \/manifests\/\{manifestId\}/);
  assert.match(firestoreRules, /match \/audit_logs\/\{logId\}/);
});



