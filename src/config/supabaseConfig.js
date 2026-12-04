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
 * Fetch resiliente para Supabase: añade timeout (12s), cabecera W3C traceparent
 * y deduplica peticiones GET idénticas concurrentes (clonando la Response).
 */
const resilientSupabaseFetch = async (input, init = {}) => {
  const method = String(init?.method || 'GET').toUpperCase();
  const url = typeof input === 'string' ? input : input?.url || '';
  const dedupeKey = method === 'GET' ? `GET:${url}` : null;

  if (dedupeKey && _inFlightGetRequests.has(dedupeKey)) {
    const sharedResp = await _inFlightGetRequests.get(dedupeKey);
    return sharedResp.clone();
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
      ...(init?.headers || {}),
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
  return resp.clone();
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
