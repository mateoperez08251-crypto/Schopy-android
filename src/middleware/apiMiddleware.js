/**
 * ┌─────────────────────────────────────────────┐
 * │       SCHOPY — API MIDDLEWARE               │
 * │  HTTPS · Timeout · Retry · Anti-CSRF        │
 * │  Deduplicación · Caché lectura · OpenTel    │
 * └─────────────────────────────────────────────┘
 */

import { ENV } from '../config/env';
import { logSecurityEvent, SecurityEventType } from './security';
import { withClientSpan } from '../utils/telemetry';

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const RETRY_DELAY_BASE_MS = 500;
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

const _inFlightRequests = new Map();
const _readCache = new Map();
const MAX_READ_CACHE = 100;

const isAllowedUrl = (url) => {
  if (typeof url !== 'string') return false;
  if (/^https:\/\/.+/i.test(url)) return true;
  if (
    typeof __DEV__ !== 'undefined' &&
    __DEV__ &&
    /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?(\/|$)/i.test(url)
  ) {
    return true;
  }
  return false;
};

const fetchWithTimeout = (
  url,
  options = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
  externalSignal = null
) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let onExternalAbort = null;
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      onExternalAbort = () => controller.abort();
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return fetch(url, { ...options, signal: controller.signal }).finally(() => {
    clearTimeout(timer);
    if (externalSignal && onExternalAbort) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  });
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const setReadCache = (key, data, ttlMs) => {
  if (!key || !ttlMs || ttlMs <= 0) return;
  if (_readCache.size >= MAX_READ_CACHE) {
    const oldestKey = _readCache.keys().next().value;
    if (oldestKey) _readCache.delete(oldestKey);
  }
  _readCache.set(key, {
    data,
    expiresAt: Date.now() + ttlMs,
  });
};

export const clearApiReadCache = () => {
  _readCache.clear();
};

export const apiFetch = async (
  url,
  {
    headers = {},
    method = 'GET',
    body = undefined,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxRetries = MAX_RETRIES,
    actionName = 'api_call',
    dedupeKey = null,
    cacheTtlMs = 0,
    signal = null,
  } = {}
) => {
  if (!isAllowedUrl(url)) {
    logSecurityEvent(SecurityEventType.API_ERROR, {
      action: actionName,
      error: 'insecure_protocol_blocked',
    });
    return {
      ok: false,
      error: 'Conexión bloqueada: solo se permiten peticiones HTTPS seguras.',
    };
  }

  if (dedupeKey && cacheTtlMs > 0) {
    const cached = _readCache.get(dedupeKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
    _readCache.delete(dedupeKey);
  }

  if (dedupeKey && _inFlightRequests.has(dedupeKey) && !signal) {
    return _inFlightRequests.get(dedupeKey);
  }

  const execute = () =>
    withClientSpan(`api:${actionName}`, async (trace) => {
      const safeHeaders = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Schopy-Client': 'mobile-app',
        Accept: 'application/json',
        traceparent: trace.header,
        ...headers,
      };

      const fetchOptions = {
        method,
        headers: safeHeaders,
        ...(body !== undefined && { body: JSON.stringify(body) }),
      };

      let lastError = null;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        if (signal?.aborted) {
          return { ok: false, aborted: true, error: 'Solicitud cancelada.' };
        }
        try {
          const response = await fetchWithTimeout(url, fetchOptions, timeoutMs, signal);

          if (response.ok) {
            const data = await response.json().catch(() => null);
            const result = { ok: true, data, status: response.status };
            if (dedupeKey && cacheTtlMs > 0) {
              setReadCache(dedupeKey, result, cacheTtlMs);
            }
            return result;
          }

          if (RETRYABLE_STATUS.has(response.status) && attempt < maxRetries) {
            const waitMs = RETRY_DELAY_BASE_MS * Math.pow(2, attempt);
            await delay(waitMs);
            continue;
          }

          const errData = await response.json().catch(() => ({}));
          const errMsg = errData?.error?.message || errData?.error || `HTTP ${response.status}`;

          logSecurityEvent(SecurityEventType.API_ERROR, {
            action: actionName,
            status: response.status,
            attempt,
          });

          return { ok: false, status: response.status, error: errMsg };
        } catch (err) {
          lastError = err;
          if (signal?.aborted) {
            return { ok: false, aborted: true, error: 'Solicitud cancelada.' };
          }

          const isAborted = err?.name === 'AbortError';
          const isNetErr = err?.message?.includes('Network request failed');

          if ((isAborted || isNetErr) && attempt < maxRetries) {
            const waitMs = RETRY_DELAY_BASE_MS * Math.pow(2, attempt);
            await delay(waitMs);
            continue;
          }

          logSecurityEvent(SecurityEventType.API_ERROR, {
            action: actionName,
            error: isAborted ? 'timeout' : err?.message,
            attempt,
          });

          return {
            ok: false,
            error: isAborted
              ? 'La solicitud tardó demasiado. Verifica tu conexión.'
              : err?.message || 'Error de red inesperado.',
          };
        }
      }

      return {
        ok: false,
        error: lastError?.message || 'Error desconocido después de varios reintentos.',
      };
    });

  const promise = execute().finally(() => {
    if (dedupeKey && !signal) {
      _inFlightRequests.delete(dedupeKey);
    }
  });

  if (dedupeKey && !signal) {
    _inFlightRequests.set(dedupeKey, promise);
  }

  return promise;
};

const fnUrl = (name) => `${ENV.FUNCTIONS_BASE_URL}/${name}`;

export const groqFetch = (userToken, payload, { signal = null, dedupeKey = null } = {}) =>
  apiFetch(fnUrl('groqProxy'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: payload,
    timeoutMs: 25_000,
    maxRetries: 1,
    actionName: 'groq_proxy',
    dedupeKey,
    cacheTtlMs: payload?.mode === 'search' ? 120_000 : 0,
    signal,
  });

export const createVerifiedOrderApi = (userToken, payload) =>
  apiFetch(fnUrl('createVerifiedOrder'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: payload,
    timeoutMs: 20_000,
    maxRetries: 0,
    actionName: 'create_verified_order',
  });

export const requestPasswordResetApi = (email) =>
  apiFetch(fnUrl('requestPasswordReset'), {
    method: 'POST',
    body: { email },
    timeoutMs: 15_000,
    maxRetries: 0,
    actionName: 'request_password_reset',
  });

export const publishAdminBannerApi = (userToken, payload) =>
  apiFetch(fnUrl('publishAdminBanner'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: payload,
    timeoutMs: 15_000,
    maxRetries: 0,
    actionName: 'publish_admin_banner',
  });

export const logoutSessionApi = (userToken) =>
  apiFetch(fnUrl('logoutSession'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: {},
    timeoutMs: 10_000,
    maxRetries: 0,
    actionName: 'logout_session',
  });

export const reportSecurityEventApi = (payload, userToken = null) =>
  apiFetch(fnUrl('reportSecurityEvent'), {
    method: 'POST',
    headers: userToken ? { Authorization: `Bearer ${userToken}` } : {},
    body: payload,
    timeoutMs: 10_000,
    maxRetries: 0,
    actionName: 'report_security_event',
  });

export const recordLegalConsentApi = (userToken, payload) =>
  apiFetch(fnUrl('recordLegalConsent'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: payload,
    timeoutMs: 10_000,
    maxRetries: 1,
    actionName: 'record_legal_consent',
  });

export const deleteUserAccountApi = (userToken) =>
  apiFetch(fnUrl('deleteUserAccount'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: { confirmDeletion: true },
    timeoutMs: 20_000,
    maxRetries: 0,
    actionName: 'delete_user_account',
  });

export const exportUserDataApi = (userToken) =>
  apiFetch(fnUrl('exportUserData'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: {},
    timeoutMs: 20_000,
    maxRetries: 0,
    actionName: 'export_user_data',
  });

export const submitProductReviewApi = (userToken, payload) =>
  apiFetch(fnUrl('submitProductReview'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: payload,
    timeoutMs: 15_000,
    maxRetries: 0,
    actionName: 'submit_product_review',
  });

export const unsubscribeMarketingApi = (userToken) =>
  apiFetch(fnUrl('unsubscribeEmail'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: { action: 'unsubscribe_all' },
    timeoutMs: 10_000,
    maxRetries: 1,
    actionName: 'unsubscribe_email',
  });

export const quoteOrderApi = (payload, userToken = null) =>
  apiFetch(fnUrl('quoteOrder'), {
    method: 'POST',
    headers: userToken ? { Authorization: `Bearer ${userToken}` } : {},
    body: payload,
    timeoutMs: 12_000,
    maxRetries: 1,
    actionName: 'quote_order',
  });

export const listAvailableCouponsApi = () =>
  apiFetch(fnUrl('listAvailableCoupons'), {
    method: 'GET',
    timeoutMs: 12_000,
    maxRetries: 1,
    actionName: 'list_available_coupons',
    cacheTtlMs: 60_000,
  });

export const requestOrderCancellationApi = (userToken, payload) =>
  apiFetch(fnUrl('requestOrderCancellation'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: payload,
    timeoutMs: 15_000,
    maxRetries: 0,
    actionName: 'request_order_cancellation',
  });

export const requestOrderReturnApi = (userToken, payload) =>
  apiFetch(fnUrl('requestOrderReturn'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: payload,
    timeoutMs: 20_000,
    maxRetries: 0,
    actionName: 'request_order_return',
  });
