/**
 * Protección CSRF (HMAC-SHA256 + validación de Origin/Referer + cabeceras personalizadas)
 * y helpers seguros para cookies de sesión (__Host-session HttpOnly; Secure; SameSite=Strict).
 */

const crypto = require('crypto');

const ALLOWED_CLIENT_HEADERS = new Set(['mobile-app', 'web-app', 'admin-web']);
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function generateCsrfToken(uid, secret, now = Date.now()) {
  if (!uid || !secret) throw new Error('UID y secreto requeridos para CSRF.');
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = `${uid}:${now}:${nonce}`;
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return `${now}.${nonce}.${sig}`;
}

function verifyCsrfToken(
  token,
  uid,
  secret,
  maxAgeMs = 2 * 60 * 60 * 1000,
  now = Date.now()
) {
  if (typeof token !== 'string' || !uid || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [tsStr, nonce, sigHex] = parts;
  if (!/^\d{10,16}$/.test(tsStr) || !/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(sigHex)) {
    return false;
  }

  const ts = Number(tsStr);
  if (!Number.isFinite(ts)) return false;
  if (now - ts > maxAgeMs || ts > now + 60_000) return false;

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${uid}:${tsStr}:${nonce}`)
    .digest('hex');

  const sigBuf = Buffer.from(sigHex, 'hex');
  const expBuf = Buffer.from(expectedHex, 'hex');
  if (sigBuf.length !== expBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (typeof cookieHeader !== 'string' || !cookieHeader) return cookies;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const rawVal = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

function buildSessionCookieHeader(
  sessionCookieValue,
  maxAgeSec = 5 * 24 * 60 * 60,
  isProd = true
) {
  const encoded = encodeURIComponent(sessionCookieValue);
  const parts = [
    `__Host-session=${encoded}`,
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`,
    'Path=/',
    'HttpOnly',
    ...(isProd ? ['Secure'] : []),
    'SameSite=Strict',
  ];
  return parts.join('; ');
}

function buildClearSessionCookieHeader(isProd = true) {
  const parts = [
    '__Host-session=',
    'Max-Age=0',
    'Path=/',
    'HttpOnly',
    ...(isProd ? ['Secure'] : []),
    'SameSite=Strict',
  ];
  return parts.join('; ');
}

function extractOriginFromReferer(referer) {
  if (typeof referer !== 'string' || !referer) return null;
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

/**
 * Valida protección CSRF en peticiones mutadoras:
 * 1) Exige header personalizado (X-Requested-With: XMLHttpRequest o X-Schopy-Client válido)
 * 2) Si hay Origin/Referer de navegador, exige que pertenezca a allowedOrigins
 * 3) Si se autentica vía cookie de sesión, exige X-CSRF-Token válido firmado por HMAC
 */
function enforceCsrf(req, { uid = null, secret = '', allowedOrigins = new Set() } = {}) {
  const method = (req.method || 'GET').toUpperCase();
  if (!STATE_CHANGING_METHODS.has(method)) {
    return { ok: true };
  }

  const headers = req.headers || {};
  const xRequestedWith = headers['x-requested-with'];
  const xSchopyClient = headers['x-schopy-client'];

  if (
    xRequestedWith !== 'XMLHttpRequest' &&
    !ALLOWED_CLIENT_HEADERS.has(xSchopyClient)
  ) {
    return {
      ok: false,
      error: 'Cabecera anti-CSRF requerida (X-Requested-With).',
    };
  }

  const origin = headers.origin;
  const refererOrigin = extractOriginFromReferer(headers.referer);
  const browserOrigin = origin || refererOrigin;
  if (browserOrigin && allowedOrigins.size > 0 && !allowedOrigins.has(browserOrigin)) {
    return { ok: false, error: 'Origen CSRF no autorizado.' };
  }

  const cookies = parseCookies(headers.cookie);
  const hasSessionCookie = Boolean(cookies['__Host-session'] || cookies.__session);
  if (hasSessionCookie) {
    const csrfToken = headers['x-csrf-token'];
    if (!verifyCsrfToken(csrfToken, uid, secret)) {
      return { ok: false, error: 'Token CSRF inválido o expirado.' };
    }
  }

  return { ok: true };
}

module.exports = {
  generateCsrfToken,
  verifyCsrfToken,
  parseCookies,
  buildSessionCookieHeader,
  buildClearSessionCookieHeader,
  enforceCsrf,
};

