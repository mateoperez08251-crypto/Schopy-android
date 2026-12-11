'use strict';

/**
 * Suite de verificación de cumplimiento legal, accesibilidad WCAG 2.2 AA,
 * rendimiento y controles Red-Team para Schopy.
 *
 * Ejecutar: npm run test:compliance
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

function loadEsModuleAsCommonJs(relPath, extraMocks = {}) {
  const fullPath = path.join(ROOT, relPath);
  const orig = fs.readFileSync(fullPath, 'utf8');
  const src = orig
    .replace(/import\s+[\s\S]*?\s+from\s+['"][^'"]+['"];?/g, '')
    .replace(/export\s+const\s+/g, 'const ')
    .replace(/export\s+async\s+function\s+/g, 'async function ')
    .replace(/export\s+function\s+/g, 'function ')
    .replace(/export\s+default\s+([a-zA-Z0-9_]+);?/g, '');

  const exportNames = [];
  for (const m of orig.matchAll(/export\s+(?:const|(?:async\s+)?function)\s+([a-zA-Z0-9_]+)/g)) {
    exportNames.push(m[1]);
  }
  const mod = { exports: {} };
  const mockKeys = Object.keys(extraMocks);
  const mockVals = Object.values(extraMocks);
  const fn = new Function(
    ...mockKeys,
    'module',
    'exports',
    `${src}\nmodule.exports = { ${exportNames.join(', ')} };`
  );
  fn(...mockVals, mod, mod.exports);
  return mod.exports;
}

function hexToLuminance(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.slice(0, 6);
  const nums = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * nums[0] + 0.7152 * nums[1] + 0.0722 * nums[2];
}

function contrastRatio(fgHex, bgHex) {
  const l1 = hexToLuminance(fgHex);
  const l2 = hexToLuminance(bgHex);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function walkSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.expo', 'dist', 'Anthropic-Cybersecurity-Skills'].includes(entry.name)) {
      continue;
    }
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSourceFiles(p, out);
    else if (/\.(js|jsx)$/i.test(entry.name)) out.push(p);
  }
  return out;
}

async function run() {
  console.log('\n=== Schopy Compliance, Performance & Red-Team Suite ===\n');

  // 1. WCAG 2.2 AA Color Contrast
  await test('1. WCAG 2.2 AA contrast ratios (>= 4.5:1) in colors.js and DetailTheme.js', () => {
    const { colors, darkColors } = loadEsModuleAsCommonJs('src/theme/colors.js');
    const { THEME } = loadEsModuleAsCommonJs('src/theme/DetailTheme.js');

    assert.ok(contrastRatio(colors.primary, '#FFFFFF') >= 4.5, 'colors.primary vs white');
    assert.ok(contrastRatio(colors.primary, colors.background) >= 4.5, 'colors.primary vs background');
    assert.ok(contrastRatio(colors.textMuted, colors.background) >= 4.5, 'colors.textMuted vs background');
    assert.ok(contrastRatio(colors.textLight, colors.background) >= 4.5, 'colors.textLight vs background');
    assert.ok(contrastRatio('#FFFFFF', colors.success) >= 4.5, 'white vs success');
    assert.ok(contrastRatio('#FFFFFF', colors.danger) >= 4.5, 'white vs danger');

    assert.ok(contrastRatio(darkColors.primary, '#FFFFFF') >= 4.5, 'dark primary vs white');
    assert.ok(contrastRatio(darkColors.primaryAccent, darkColors.surface) >= 4.5, 'dark primaryAccent vs surface');
    assert.ok(contrastRatio(darkColors.textMuted, darkColors.surface) >= 4.5, 'dark muted vs surface');
    assert.ok(contrastRatio(darkColors.textLight, darkColors.surface) >= 4.5, 'dark light vs surface');

    assert.ok(contrastRatio(THEME.orange, '#FFFFFF') >= 4.5, 'DetailTheme orange vs white');
    assert.ok(contrastRatio(THEME.green, '#FFFFFF') >= 4.5, 'DetailTheme green vs white');
    assert.ok(contrastRatio(THEME.textMuted, '#FFFFFF') >= 4.5, 'DetailTheme muted vs white');
  });

  // 2. Legal Policies Completeness
  await test('2. Legal policies define Privacy, Terms 18+, Refund, Controller and Retention schedule', () => {
    const policies = loadEsModuleAsCommonJs('src/config/legalPolicies.js');
    assert.ok(typeof policies.LEGAL_POLICY_VERSION === 'string' && policies.LEGAL_POLICY_VERSION.length >= 4);
    assert.ok(policies.LEGAL_CONTROLLER && policies.LEGAL_CONTROLLER.privacyEmail);
    assert.ok(Array.isArray(policies.DATA_RETENTION_SCHEDULE) && policies.DATA_RETENTION_SCHEDULE.length >= 4);
    assert.ok(Array.isArray(policies.TERMS_SECTIONS) && policies.TERMS_SECTIONS.length >= 4);
    assert.ok(Array.isArray(policies.PRIVACY_SECTIONS) && policies.PRIVACY_SECTIONS.length >= 4);
    assert.ok(Array.isArray(policies.REFUND_SECTIONS) && policies.REFUND_SECTIONS.length >= 4);
  });

  // 3. Tracker Blocking Until Explicit Consent
  await test('3. Tracker consent defaults to blocked (analytics=false) until explicit accept', () => {
    const consent = loadEsModuleAsCommonJs('src/utils/consentManager.js', {
      LEGAL_POLICY_VERSION: '2026-12',
    });
    assert.strictEqual(consent.DEFAULT_TRACKING_CONSENT.analytics, false);
    assert.strictEqual(consent.DEFAULT_TRACKING_CONSENT.personalization, false);
    assert.strictEqual(consent.DEFAULT_TRACKING_CONSENT.marketing, false);
    assert.strictEqual(consent.canTrackAnalytics(null), false);
    assert.strictEqual(consent.canTrackAnalytics(consent.DEFAULT_TRACKING_CONSENT), false);
    assert.strictEqual(consent.canTrackAnalytics({ decided: false, analytics: true }), false);
    assert.strictEqual(consent.canTrackAnalytics({ decided: true, analytics: true, personalization: false }), true);
    assert.strictEqual(consent.canSendMarketing({ decided: true, marketing: false }), false);

    const settingsSrc = fs.readFileSync(path.join(ROOT, 'src/store/slices/createSettingsSlice.js'), 'utf8');
    assert.match(settingsSrc, /analytics:\s*false/);
    assert.match(settingsSrc, /marketing:\s*false/);
  });

  // 4. Email Unsubscribe HMAC Tokens + RFC 8058 Headers
  await test('4. Email unsubscribe tokens sign, verify, and include RFC 8058 1-click footer & headers', () => {
    const testSecret = 'test_secret_compliance_key_123456';
    const emailSvc = require('../functions/compliance/emailService');
    const token = emailSvc.createUnsubscribeToken(
      { uid: 'usr_123', email: 'cliente@schopy.app' },
      testSecret
    );
    const verified = emailSvc.verifyUnsubscribeToken(token, testSecret);
    assert.strictEqual(verified.ok, true);
    assert.strictEqual(verified.uid, 'usr_123');
    assert.strictEqual(verified.email, 'cliente@schopy.app');

    const tampered = `${token.slice(0, -4)}XXXX`;
    assert.strictEqual(emailSvc.verifyUnsubscribeToken(tampered, testSecret).ok, false);

    const url = emailSvc.buildUnsubscribeUrl(
      'https://us-central1-schopy.cloudfunctions.net',
      { uid: 'usr_123', email: 'cliente@schopy.app' },
      testSecret
    );
    const headers = emailSvc.buildUnsubscribeHeaders(url);
    assert.strictEqual(headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
    assert.ok(headers['List-Unsubscribe'].includes('unsubscribeEmail?token='));

    const footer = emailSvc.appendUnsubscribeFooter({
      html: '<p>Oferta real</p>',
      text: 'Oferta real',
      unsubscribeUrl: url,
    });
    assert.ok(footer.html.includes('Darme de baja'));
    assert.ok(footer.text.includes('unsubscribeEmail?token='));
  });

  // 5. Redis Cache Layer + Invalidation
  await test('5. Redis cache module supports get/set/invalidatePrefix and cacheGetOrSet', async () => {
    const cache = require('../functions/cache/redisCache');
    cache.clearLocalCache();
    await cache.cacheSet('catalog:page:1', { items: [1, 2, 3] }, 60);
    const hit = await cache.cacheGet('catalog:page:1');
    assert.deepStrictEqual(hit, { items: [1, 2, 3] });

    await cache.cacheInvalidatePrefix('catalog:');
    const afterInvalidate = await cache.cacheGet('catalog:page:1');
    assert.strictEqual(afterInvalidate, null);

    let factoryCalls = 0;
    const v1 = await cache.cacheGetOrSet('catalog:page:2', 60, async () => {
      factoryCalls += 1;
      return { ok: true };
    });
    const v2 = await cache.cacheGetOrSet('catalog:page:2', 60, async () => {
      factoryCalls += 1;
      return { ok: false };
    });
    assert.strictEqual(factoryCalls, 1);
    assert.strictEqual(v1.cached, false);
    assert.strictEqual(v2.cached, true);
    assert.deepStrictEqual(v1.value, v2.value);
  });

  // 6. OpenTelemetry traceparent Parsing + Span Tracing
  await test('6. OpenTelemetry tracer parses W3C traceparent and records slow-span metadata', async () => {
    const otel = require('../functions/observability/otelTracer');
    const mockReq = {
      method: 'GET',
      path: '/getCatalogPage',
      headers: { traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01' },
    };
    const ctx = otel.parseOrCreateTraceContext(mockReq);
    assert.strictEqual(ctx.traceId, '4bf92f3577b34da6a3ce929d0e0e4736');
    assert.strictEqual(ctx.parentSpanId, '00f067aa0ba902b7');
    assert.ok(ctx.spanId && ctx.spanId.length === 16);

    const headersSet = {};
    let finishedSpan = null;
    const mockRes = {
      statusCode: 200,
      headersSent: false,
      setHeader: (k, v) => { headersSet[k] = v; },
    };
    process.env.NODE_ENV = 'test';
    await otel.withServerSpan(
      'testSpan',
      mockReq,
      mockRes,
      {
        slowThresholdMs: 0,
        onSpanFinish: (s) => { finishedSpan = s; },
      },
      async () => 'done'
    );
    assert.strictEqual(headersSet['X-Trace-Id'], '4bf92f3577b34da6a3ce929d0e0e4736');
    assert.match(headersSet['Server-Timing'], /^app;dur=\d+/);
    assert.strictEqual(finishedSpan.slow, true);
  });

  // 7. Image Optimizer + Lazy Loading / Alt + No Fake Dark Patterns
  await test('7. Image optimizer outputs WebP/AVIF URLs, all <Image> tags have alt/accessibilityLabel, 0 fake countdowns', () => {
    const imgOpt = loadEsModuleAsCommonJs('src/utils/imageOptimizer.js');
    const unsplash = imgOpt.optimizeImageUrl('https://images.unsplash.com/photo-123456', {
      width: 400,
      format: 'webp',
    });
    assert.ok(unsplash.includes('fm=webp'));
    assert.ok(unsplash.includes('w=400'));

    const srcFiles = walkSourceFiles(path.join(ROOT, 'src'));
    const missingAlt = [];
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const imgRegex = /<Image\b[\s\S]*?>/g;
      let match;
      while ((match = imgRegex.exec(content)) !== null) {
        const tag = match[0];
        if (!/accessibilityLabel\s*=/.test(tag) || !/\balt\s*=/.test(tag)) {
          missingAlt.push(path.relative(ROOT, file));
        }
      }
      assert.ok(!/¡OFERTA RELÁMPAGO! Termina en/i.test(content), `Fake countdown text still in ${file}`);
      assert.ok(!/¡Stock Crítico!/i.test(content), `Fake scarcity text still in ${file}`);
    }
    assert.deepStrictEqual(missingAlt, [], `Images missing alt/accessibilityLabel: ${missingAlt.join(', ')}`);
  });

  // 8. Red-Team: IP Spoofing, URL/Deep-Link Injection, Prompt Auto-Send, Auth Rules & Memory Hygiene
  await test('8. Red-Team protections block IP spoofing, deep-link XSS/injection, auto-prompt send, and unverified admin', () => {
    const { getClientIp } = require('../functions/security/headers');
    const spoofedReq = {
      ip: '203.0.113.50',
      headers: { 'x-forwarded-for': '127.0.0.1, 198.51.100.9, 203.0.113.50' },
    };
    assert.strictEqual(getClientIp(spoofedReq), '203.0.113.50');

    const forwardedReq = {
      headers: { 'x-forwarded-for': '10.0.0.1, 198.51.100.77' },
    };
    assert.strictEqual(getClientIp(forwardedReq), '198.51.100.77');

    const safeLink = loadEsModuleAsCommonJs('src/utils/safeLinking.js', {
      Linking: { canOpenURL: async () => false, openURL: async () => {} },
      sanitize: (v, max) => String(v || '').slice(0, max || 200),
      logSecurityEvent: () => {},
      SecurityEventType: {
        SUSPICIOUS_INPUT: 'SUSPICIOUS_INPUT',
        UNAUTHORIZED_ADMIN_ACCESS: 'UNAUTHORIZED_ADMIN_ACCESS',
      },
    });
    assert.strictEqual(safeLink.sanitizeRouteId('prod-123_abc'), 'prod-123_abc');
    assert.strictEqual(safeLink.sanitizeRouteId('../admin?bypass=true'), '');
    assert.strictEqual(safeLink.sanitizeRouteId('<script>alert(1)</script>'), '');
    assert.strictEqual(safeLink.validateSafeExternalUrl('javascript:alert(1)'), '');
    assert.strictEqual(safeLink.validateSafeExternalUrl('https://evil.example/phish'), '');
    assert.strictEqual(
      safeLink.validateSafeExternalUrl('https://schopy.app/producto/1'),
      'https://schopy.app/producto/1'
    );
    assert.strictEqual(safeLink.isSafeIncomingDeepLink('schopy://admin/ai-chat'), false);
    assert.strictEqual(safeLink.isSafeIncomingDeepLink('schopy://producto/item-42'), true);

    const supportSrc = fs.readFileSync(path.join(ROOT, 'src/screens/SupportChatScreen.js'), 'utf8');
    assert.ok(!/sendUserMessage\s*\(\s*preMessage\s*\)/.test(supportSrc), 'SupportChatScreen must not auto-send preMessage');

    const firestoreRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
    assert.match(firestoreRules, /email_verified == true/);
    assert.match(
      firestoreRules,
      /match \/reviews\/\{reviewId\} \{[\s\S]{0,240}allow create: if isAdmin\(\);/
    );

    const storageRules = fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8');
    assert.match(storageRules, /email_verified == true/);

    const indexSrc = fs.readFileSync(path.join(ROOT, 'index.js'), 'utf8');
    assert.match(indexSrc, /__REACT_DEVTOOLS_GLOBAL_HOOK__/);

    const authSliceSrc = fs.readFileSync(path.join(ROOT, 'src/store/slices/createAuthSlice.js'), 'utf8');
    assert.match(authSliceSrc, /clearApiReadCache\(\)/);
  });

  // 9. Pre-rendered Legal HTML Pages
  await test('9. Pre-rendered static legal pages exist and include keyboard-accessible markup', () => {
    for (const page of ['public/privacidad.html', 'public/terminos.html', 'public/reembolsos.html']) {
      const full = path.join(ROOT, page);
      assert.ok(fs.existsSync(full), `Missing ${page}`);
      const html = fs.readFileSync(full, 'utf8');
      assert.match(html, /<main/i);
      assert.match(html, /Saltar al contenido/i);
      assert.match(html, /:focus-visible/);
      assert.match(html, /Schopy/i);
    }
    const privHtml = fs.readFileSync(path.join(ROOT, 'public/privacidad.html'), 'utf8');
    assert.match(privHtml, /Detalle de Datos Recopilados y Finalidad/);
    assert.match(privHtml, /Inventario de Cookies y Almacenamiento Local/);
    assert.match(privHtml, /Destinatarios, Subencargados y Transferencias Internacionales/);
  });

  // 10. Unified Privacy Policy Parity & Zero Legacy Mentions
  await test('10. Unified privacy policy defines detailed tables without ITBIS (18%) or Supabase', () => {
    const policies = loadEsModuleAsCommonJs('src/config/legalPolicies.js');
    assert.strictEqual(policies.LEGAL_POLICY_VERSION, '2026-12-v2');
    assert.ok(Array.isArray(policies.DATA_CATEGORIES_COLLECTED) && policies.DATA_CATEGORIES_COLLECTED.length >= 6);
    assert.ok(Array.isArray(policies.COOKIES_AND_STORAGE_TABLE) && policies.COOKIES_AND_STORAGE_TABLE.length >= 6);
    assert.ok(Array.isArray(policies.THIRD_PARTY_PROCESSORS) && policies.THIRD_PARTY_PROCESSORS.length >= 4);
    assert.ok(policies.PRIVACY_SECTIONS.length >= 10);

    const serialized = JSON.stringify(policies);
    assert.doesNotMatch(serialized, /ITBIS\s*\(18%\)/i);
    assert.doesNotMatch(serialized, /Supabase/i);

    const termsSrc = fs.readFileSync(path.join(ROOT, 'src/screens/TermsScreen.js'), 'utf8');
    assert.doesNotMatch(termsSrc, /soporte@schopy\.do/i);
  });

  // 11. Backend Retention Cleanup, Scheduled Cron & Full Anonymization
  await test('11. runRetentionCleanup purges audit logs and guest carts only, while keeping user carts', async () => {
    const { runRetentionCleanup } = require('../functions/compliance/retentionPolicy');
    const deletedPaths = [];
    const docsByCol = {
      password_resets: [{ id: 'pr1', ref: { path: 'password_resets/pr1' }, data: () => ({}) }],
      rate_limits: [{ id: 'rl1', ref: { path: 'rate_limits/rl1' }, data: () => ({}) }],
      security_audit_logs: [{ id: 'aud1', ref: { path: 'security_audit_logs/aud1' }, data: () => ({}) }],
      carts: [
        { id: 'web_guest_old', ref: { path: 'carts/web_guest_old' }, data: () => ({ platform: 'web' }) },
        { id: 'uid_authenticated_1', ref: { path: 'carts/uid_authenticated_1' }, data: () => ({ platform: 'web' }) },
      ],
    };

    const mockDb = {
      collection(col) {
        return {
          where() {
            return {
              limit() {
                return {
                  async get() {
                    const docs = docsByCol[col] || [];
                    return { empty: docs.length === 0, size: docs.length, docs };
                  },
                };
              },
            };
          },
        };
      },
      batch() {
        const ops = [];
        return {
          delete(ref) { ops.push(ref.path); },
          async commit() { deletedPaths.push(...ops); },
        };
      },
    };

    const res = await runRetentionCleanup(mockDb, Date.UTC(2026, 11, 10));
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.passwordResetsRemoved, 1);
    assert.strictEqual(res.rateLimitsRemoved, 1);
    assert.strictEqual(res.securityAuditLogsRemoved, 1);
    assert.strictEqual(res.anonCartsRemoved, 1);
    assert.ok(deletedPaths.includes('carts/web_guest_old'));
    assert.ok(!deletedPaths.includes('carts/uid_authenticated_1'));

    const fnIndex = fs.readFileSync(path.join(ROOT, 'functions/index.js'), 'utf8');
    assert.match(fnIndex, /exports\.scheduledRetentionCleanup\s*=\s*onSchedule\(/);
    assert.match(fnIndex, /'shipping\.phone':\s*'\[anonimizado\]'/);
    assert.match(fnIndex, /'shipping\.street':\s*'\[anonimizado\]'/);
    assert.match(fnIndex, /'shipping\.sector':\s*'\[anonimizado\]'/);
    assert.match(fnIndex, /'shipping\.name':\s*'Usuario eliminado'/);
  });

  console.log(`\nResultado: ${passed} pasaron, ${failed} fallaron.`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
