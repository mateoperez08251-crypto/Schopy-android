/**
 * Cabeceras de seguridad HTTP y política estricta de CORS.
 */

const { isIP } = require('net');

const PROD_ALLOWED_ORIGINS = [
  'https://schopy.app',
  'https://www.schopy.app',
  'https://schopy.web.app',
  'https://schopy.firebaseapp.com',
  'https://schopy-web-rd.web.app',
  'https://schopy-web-rd.firebaseapp.com',
  'https://admin.schopy.app',
  'https://schopy-admin.web.app',
  'https://schopy-admin.firebaseapp.com',
];

const DEV_LOCAL_ORIGINS = [
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://localhost:8081',
  'http://127.0.0.1:8081',
  'http://localhost:5173',
  'http://localhost:3000',
];

function getAllowedOrigins(env = process.env) {
  const custom = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isLocalEnv =
    env.FUNCTIONS_EMULATOR === 'true' || env.NODE_ENV === 'test';

  return new Set([
    ...PROD_ALLOWED_ORIGINS,
    ...custom,
    ...(isLocalEnv ? DEV_LOCAL_ORIGINS : []),
  ]);
}

function applySecurityHeaders(res) {
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=63072000; includeSubDomains; preload'
  );
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, private'
  );
}

/**
 * Aplica cabeceras de seguridad y valida CORS estrictamente contra allowlist.
 * Las peticiones sin header Origin (app móvil nativa con Bearer token) se permiten.
 */
function enforceCors(req, res, env = process.env) {
  applySecurityHeaders(res);

  const allowedOrigins = getAllowedOrigins(env);
  const origin = req.headers?.origin;

  if (origin) {
    if (!allowedOrigins.has(origin)) {
      res.status(403).json({ error: 'Origen no autorizado por CORS.' });
      return { allowed: false, preflightHandled: true, allowedOrigins };
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, X-Requested-With, X-CSRF-Token, X-Schopy-Client, X-Firebase-AppCheck, traceparent'
    );
    res.setHeader('Access-Control-Max-Age', '600');
    res.setHeader('Vary', 'Origin');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return { allowed: true, preflightHandled: true, allowedOrigins };
  }

  return { allowed: true, preflightHandled: false, allowedOrigins };
}

/**
 * Obtiene la IP cliente de forma resistente a spoofing de X-Forwarded-For:
 * prioriza req.ip y, si lee x-forwarded-for, toma el último salto válido añadido por el proxy.
 */
function getClientIp(req) {
  const directIp = String(req?.ip || '').trim();
  if (directIp && isIP(directIp)) {
    return directIp;
  }

  const fwd = req?.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    const parts = fwd.split(',').map((s) => s.trim()).filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      if (isIP(parts[i])) {
        return parts[i];
      }
    }
  }

  const sockIp = String(req?.socket?.remoteAddress || '').trim();
  return isIP(sockIp) ? sockIp : '';
}

module.exports = {
  PROD_ALLOWED_ORIGINS,
  getAllowedOrigins,
  applySecurityHeaders,
  enforceCors,
  getClientIp,
};

