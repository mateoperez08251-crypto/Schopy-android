import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE = (
  __ENV.TARGET_BASE_URL || 'http://host.docker.internal:5001/schopy/us-central1'
).replace(/\/+$/, '');
const PROFILE = (__ENV.PROFILE || 'smoke').toLowerCase();

const server5xxErrors = new Counter('server_5xx_errors');
const rateLimited429 = new Counter('rate_limited_429');
const authBlocked401 = new Counter('auth_blocked_401');

const PROFILES = {
  smoke: {
    vus: 5,
    duration: '15s',
  },
  load: {
    vus: 30,
    duration: '45s',
  },
  spike: {
    stages: [
      { duration: '5s', target: 10 },
      { duration: '10s', target: 100 },
      { duration: '10s', target: 100 },
      { duration: '5s', target: 0 },
    ],
  },
};

export const options = {
  ...(PROFILES[PROFILE] || PROFILES.smoke),
  thresholds: {
    server_5xx_errors: ['count==0'],
    http_req_duration: ['p(95)<1500'],
  },
};

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
  'X-Schopy-Client': 'k6-loadtest',
};

function recordStatusMetrics(res) {
  if (res.status >= 500 || res.status === 0) {
    server5xxErrors.add(1);
  }
  if (res.status === 429) {
    rateLimited429.add(1);
  }
  if (res.status === 401 || res.status === 403) {
    authBlocked401.add(1);
  }
}

export default function () {
  // 1. Lectura paginada de catálogo aprobado (pública)
  const catalogRes = http.get(`${BASE}/getCatalogPage?page=0&limit=24`, {
    headers: { Accept: 'application/json', 'X-Schopy-Client': 'k6-loadtest' },
  });
  recordStatusMetrics(catalogRes);
  check(catalogRes, {
    'getCatalogPage 200 o 429': (r) => r.status === 200 || r.status === 429,
  });

  // 2. Cupones públicos disponibles
  const couponsRes = http.get(`${BASE}/listAvailableCoupons`, {
    headers: { Accept: 'application/json', 'X-Schopy-Client': 'k6-loadtest' },
  });
  recordStatusMetrics(couponsRes);
  check(couponsRes, {
    'listAvailableCoupons 200 o 429': (r) => r.status === 200 || r.status === 429,
  });

  // 3. Cotización de orden en servidor (sin escribir en DB)
  const quoteRes = http.post(
    `${BASE}/quoteOrder`,
    JSON.stringify({
      items: [],
      shipping: { provincia: 'Santo Domingo' },
    }),
    { headers: JSON_HEADERS }
  );
  recordStatusMetrics(quoteRes);
  check(quoteRes, {
    'quoteOrder sin 5xx': (r) => [200, 400, 429].includes(r.status),
  });

  // 4. Endpoint autenticado sin token -> debe fallar cerrado (401 o 429), nunca 5xx
  const unauthReviewRes = http.post(
    `${BASE}/submitProductReview`,
    JSON.stringify({ productId: 'prod-load-1', rating: 5, comment: 'Test carga' }),
    { headers: JSON_HEADERS }
  );
  recordStatusMetrics(unauthReviewRes);
  check(unauthReviewRes, {
    'submitProductReview fail-closed (401/429)': (r) =>
      r.status === 401 || r.status === 403 || r.status === 429,
  });

  sleep(0.2);
}

