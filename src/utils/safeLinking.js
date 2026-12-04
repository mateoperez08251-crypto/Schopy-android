// Sanitización estricta de URLs, Deep-Links y parámetros de ruta (Anti-URL-Injection & Path Traversal)

import { Linking } from 'react-native';
import { sanitize, logSecurityEvent, SecurityEventType } from '../middleware/security';

const SAFE_ROUTE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const ALLOWED_EXTERNAL_HOSTS = new Set([
  'schopy.app',
  'www.schopy.app',
  'play.google.com',
]);

/**
 * Valida identificadores provenientes de URL / deep-links / route.params.
 * Bloquea traversal (`../`, `%2f`), operadores SQL/NoSQL y scripts.
 */
export function sanitizeRouteId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return '';
  const value = String(raw).trim();
  if (!value) return '';

  if (
    value.includes('..') ||
    value.includes('/') ||
    value.includes('\\') ||
    value.includes('%') ||
    !SAFE_ROUTE_ID_RE.test(value)
  ) {
    logSecurityEvent(SecurityEventType.SUSPICIOUS_INPUT, {
      context: 'route_id',
      sample: sanitize(value, 64),
    });
    return '';
  }

  return value;
}

export function sanitizeRouteText(raw, maxLen = 200) {
  if (typeof raw !== 'string') return '';
  return sanitize(raw, maxLen);
}

/**
 * Valida URLs externas antes de invocar Linking.openURL.
 * Permite solo HTTPS sin credenciales embebidas o el store link oficial de Schopy.
 */
export function validateSafeExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return '';

  if (trimmed === 'market://details?id=com.schopy.app') {
    return trimmed;
  }

  if (!/^https:\/\/.+/i.test(trimmed)) {
    logSecurityEvent(SecurityEventType.SUSPICIOUS_INPUT, {
      context: 'external_url_scheme_blocked',
      sample: sanitize(trimmed, 80),
    });
    return '';
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return '';
    }
    if (!ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase())) {
      logSecurityEvent(SecurityEventType.SUSPICIOUS_INPUT, {
        context: 'external_url_host_blocked',
        host: sanitize(parsed.hostname, 64),
      });
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export async function safeOpenExternalUrl(rawUrl) {
  const safeUrl = validateSafeExternalUrl(rawUrl);
  if (!safeUrl) return false;
  try {
    const supported = await Linking.canOpenURL(safeUrl);
    if (!supported && !safeUrl.startsWith('https://')) return false;
    await Linking.openURL(safeUrl);
    return true;
  } catch {
    return false;
  }
}

/**
 * Filtra y rechaza deep-links externos dirigidos a rutas administrativas o con payloads sospechosos.
 */
export function isSafeIncomingDeepLink(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (/admin/i.test(trimmed) || /(?:javascript|vbscript|data):/i.test(trimmed)) {
    logSecurityEvent(SecurityEventType.UNAUTHORIZED_ADMIN_ACCESS, {
      context: 'deep_link_blocked',
      sample: sanitize(trimmed, 80),
    });
    return false;
  }
  return true;
}

