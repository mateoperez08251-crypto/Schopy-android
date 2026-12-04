/**
 * ┌─────────────────────────────────────────────┐
 * │         SCHOPY — SECURITY MIDDLEWARE        │
 * │  Rate limiting · Event logging · Sanitizer  │
 * └─────────────────────────────────────────────┘
 *
 * Todas las capas aquí son DEFENSA EN PROFUNDIDAD del lado del cliente.
 * Nunca reemplazan validaciones del servidor / Firebase Security Rules.
 */

import { SESSION_MAX_AGE_MS } from '../config/constants';
import { ENV } from '../config/env';

// ─── Rate Limiter en memoria ─────────────────────────────────────────────────

const _rateBuckets = {};

export const rateLimit = (key, maxHits = 5, windowMs = 60_000) => {
  const now = Date.now();
  const bucket = (_rateBuckets[key] || []).filter((t) => now - t < windowMs);

  if (bucket.length >= maxHits) {
    const oldest = bucket[0];
    const retryAfterMs = windowMs - (now - oldest);
    return { allowed: false, remaining: 0, retryAfterMs };
  }

  bucket.push(now);
  _rateBuckets[key] = bucket;
  return { allowed: true, remaining: maxHits - bucket.length, retryAfterMs: 0 };
};

export const resetRateLimit = (key) => {
  delete _rateBuckets[key];
};

// ─── Event Logger de Seguridad + Telemetría Remota ──────────────────────────

const _securityLog = [];
const MAX_LOG_SIZE = 100;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const SecurityEventType = {
  RATE_LIMITED: 'RATE_LIMITED',
  AUTH_SUCCESS: 'AUTH_SUCCESS',
  AUTH_FAILURE: 'AUTH_FAILURE',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  SUSPICIOUS_INPUT: 'SUSPICIOUS_INPUT',
  API_ERROR: 'API_ERROR',
  UNAUTHORIZED_NAV: 'UNAUTHORIZED_NAV',
  UNAUTHORIZED_ADMIN_ACCESS: 'UNAUTHORIZED_ADMIN_ACCESS',
  INVALID_UPLOAD: 'INVALID_UPLOAD',
  PRICE_MISMATCH: 'PRICE_MISMATCH',
  APP_CRASH: 'APP_CRASH',
  TOKEN_REFRESHED: 'TOKEN_REFRESHED',
};

const HIGH_SEVERITY_EVENTS = new Set([
  SecurityEventType.UNAUTHORIZED_NAV,
  SecurityEventType.UNAUTHORIZED_ADMIN_ACCESS,
  SecurityEventType.SUSPICIOUS_INPUT,
  SecurityEventType.RATE_LIMITED,
  SecurityEventType.INVALID_UPLOAD,
  SecurityEventType.PRICE_MISMATCH,
]);

const forwardTelemetryBestEffort = (type, details) => {
  if (!HIGH_SEVERITY_EVENTS.has(type)) return;
  const rl = rateLimit(`telemetry:${type}`, 5, 60_000);
  if (!rl.allowed) return;
  if (typeof fetch !== 'function' || !ENV.FUNCTIONS_BASE_URL) return;

  try {
    const url = `${ENV.FUNCTIONS_BASE_URL}/reportSecurityEvent`;
    if (!/^https:\/\/.+/i.test(url)) return;
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Schopy-Client': 'mobile-app',
      },
      body: JSON.stringify({
        type,
        severity:
          type === SecurityEventType.UNAUTHORIZED_ADMIN_ACCESS ||
          type === SecurityEventType.PRICE_MISMATCH
            ? 'HIGH'
            : 'WARN',
        details: sanitizeObject(details, 150),
      }),
    }).catch(() => {});
  } catch {
    // Best-effort non-blocking
  }
};

export const logSecurityEvent = (type, details = {}) => {
  const safeDetails = sanitizeObject(details, 200);
  const entry = {
    type,
    ts: new Date().toISOString(),
    ...safeDetails,
  };

  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[SECURITY] ${type}`, safeDetails);
  }

  _securityLog.push(entry);
  if (_securityLog.length > MAX_LOG_SIZE) {
    _securityLog.shift();
  }

  forwardTelemetryBestEffort(type, safeDetails);
};

export const getSecurityLog = () => [..._securityLog];

// ─── Sanitizador de Inputs ───────────────────────────────────────────────────

const CONTROL_CHAR_RE = /[\x00-\x1F\x7F]/g;
const SCRIPT_TAG_RE = /<script[\s\S]*?>[\s\S]*?<\/script>/gi;
const HTML_TAG_RE = /<[^>]*>/g;
const DANGEROUS_SCHEME_RE = /(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi;
const SQL_INJECT_RE = /('|--|;|\/\*|\*\/|xp_|exec\s|union\s|select\s|insert\s|drop\s)/gi;

export const sanitize = (input, maxLen = 500) => {
  if (typeof input !== 'string') return '';

  let clean = input.replace(CONTROL_CHAR_RE, '');
  let prev;
  do {
    prev = clean;
    clean = clean.replace(SCRIPT_TAG_RE, '').replace(HTML_TAG_RE, '');
  } while (clean !== prev);

  clean = clean
    .replace(/[<>]/g, '')
    .replace(DANGEROUS_SCHEME_RE, '')
    .trim()
    .slice(0, maxLen);

  if (SQL_INJECT_RE.test(clean)) {
    SQL_INJECT_RE.lastIndex = 0;
    clean = clean.replace(/'/g, "\\'").replace(/;/g, '');
  }

  return clean;
};

export const sanitizeObject = (obj, maxLen = 500, depth = 0) => {
  if (depth > 4) return {};
  if (Array.isArray(obj)) {
    return obj.slice(0, 50).map((item) => {
      if (typeof item === 'string') return sanitize(item, maxLen);
      if (item && typeof item === 'object') return sanitizeObject(item, maxLen, depth + 1);
      return item;
    });
  }
  if (typeof obj !== 'object' || obj === null) return {};

  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    if (typeof v === 'string') {
      out[k] = sanitize(v, maxLen);
    } else if (v && typeof v === 'object') {
      out[k] = sanitizeObject(v, maxLen, depth + 1);
    } else {
      out[k] = v;
    }
  }
  return out;
};

// ─── Comprobación de Integridad de Sesión ────────────────────────────────────

export const isSessionFresh = (loginTimestamp) => {
  if (!loginTimestamp) return false;
  return Date.now() - loginTimestamp < SESSION_MAX_AGE_MS;
};

export const isValidFirebaseUid = (uid) => {
  if (typeof uid !== 'string') return false;
  return /^[a-zA-Z0-9]{20,128}$/.test(uid);
};
