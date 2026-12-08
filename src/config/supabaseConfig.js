import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { ENV } from './env';
import { createTraceparent } from '../utils/telemetry';

const supabaseUrl = ENV.SUPABASE_URL;
const supabaseAnonKey = ENV.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn('Faltan credenciales de Supabase. Revisa el archivo .env de la aplicación móvil.');
  }
}

const SUPABASE_TIMEOUT_MS = 12_000;
const _inFlightGetRequests = new Map();

/**
 * Convierte Headers, pares [k, v] u objeto plano a un objeto Record<string, string>
 * para compatibilidad con Expo 56 NativeRequest.start en Android.
 */
function normalizeHeaders(rawHeaders) {
  const out = {};
  if (!rawHeaders) return out;
  if (typeof rawHeaders.forEach === 'function') {
    rawHeaders.forEach((value, key) => {
      if (key != null && value != null && typeof value !== 'object') {
        out[String(key)] = String(value);
      }
    });
    return out;
  }
  if (Array.isArray(rawHeaders)) {
    for (const entry of rawHeaders) {
      if (Array.isArray(entry) && entry.length >= 2 && entry[0] != null && entry[1] != null && typeof entry[1] !== 'object') {
        out[String(entry[0])] = String(entry[1]);
      }
    }
    return out;
  }
  if (typeof rawHeaders === 'object') {
    for (const [key, value] of Object.entries(rawHeaders)) {
      if (value != null && typeof value !== 'object') {
        out[key] = String(value);
      }
    }
  }
  return out;
}

/**
 * Fetch resiliente para Supabase: añade timeout (12s), cabecera W3C traceparent
 * y deduplica peticiones GET idénticas concurrentes (clonando la Response).
 */
const resilientSupabaseFetch = async (input, init = {}) => {
  const method = String(init?.method || 'GET').toUpperCase();
  const url = typeof input === 'string' ? input : input?.url || '';
  const dedupeKey = method === 'GET' ? `GET:${url}` : null;

  if (dedupeKey && _inFlightGetRequests.has(dedupeKey)) {
    const sharedResp = await _inFlightGetRequests.get(dedupeKey);
    return typeof sharedResp?.clone === 'function' ? sharedResp.clone() : sharedResp;
  }

  const runFetch = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SUPABASE_TIMEOUT_MS);

    let onExternalAbort = null;
    if (init?.signal) {
      if (init.signal.aborted) {
        clearTimeout(timer);
        controller.abort();
      } else {
        onExternalAbort = () => controller.abort();
        init.signal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const trace = createTraceparent();
    const headers = {
      ...normalizeHeaders(init?.headers),
      traceparent: trace.header,
    };

    try {
      return await fetch(input, {
        ...init,
        headers,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
      if (init?.signal && onExternalAbort) {
        init.signal.removeEventListener('abort', onExternalAbort);
      }
    }
  };

  if (!dedupeKey) {
    return runFetch();
  }

  const promise = runFetch().finally(() => {
    _inFlightGetRequests.delete(dedupeKey);
  });
  _inFlightGetRequests.set(dedupeKey, promise);

  const resp = await promise;
  return typeof resp?.clone === 'function' ? resp.clone() : resp;
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Ya que usamos Firebase Auth, no necesitamos persistencia local de Supabase Auth
    persistSession: false,
  },
  global: {
    fetch: resilientSupabaseFetch,
  },
});
