// ─── Schopy — Central Constants ───────────────────────────────────────────────
// Single source of truth for every magic number in the app.
// Import from here; never hardcode values in screens, slices, or middleware.

// ── Checkout / Pricing ────────────────────────────────────────────────────────
export const FREE_SHIPPING_THRESHOLD = 1500;  // RD$ — pedidos >= esto = envío gratis
export const SHIPPING_COST           = 5.98;  // USD fijo cuando no aplica envío gratis
export const TAX_RATE                = 0.18;  // ITBIS dominicano 18%

// ── Session / Auth ────────────────────────────────────────────────────────────
export const SESSION_MAX_AGE_MS        = 7 * 24 * 60 * 60 * 1000;  // 7 días máx.
export const TOKEN_REFRESH_INTERVAL_MS = 55 * 60 * 1000;           // 55 min
export const IDLE_TIMEOUT_MS           = 30 * 60 * 1000;           // 30 min sin actividad

// ── Login Rate Limiting ───────────────────────────────────────────────────────
// Estas constantes estaban referenciadas en createAuthSlice pero nunca definidas
// (bug silencioso — el lockout nunca disparaba). Ahora están definidas aquí.
export const MAX_LOGIN_ATTEMPTS = 5;                    // intentos fallidos antes de lockout
export const LOGIN_WINDOW_MS    = 15 * 60 * 1000;      // ventana de conteo: 15 min
export const LOGIN_LOCK_MS      = 30 * 60 * 1000;      // duración del lockout: 30 min

// ── Support Chat ──────────────────────────────────────────────────────────────
export const MAX_BOT_RESPONSES = 5; // respuestas del bot antes de escalar a humano

// ── Firestore Collection Names ────────────────────────────────────────────────
// Un solo lugar para renombrar colecciones sin buscar en todo el proyecto.
export const COLLECTIONS = {
  PRODUCTS:        'products',
  CATEGORIES:      'categories',
  ORDERS:          'orders',
  CARTS:           'carts',
  USERS:           'users',
  BANNERS:         'banners',
  DYNAMIC_BANNERS: 'dynamic_banners',
  CHATS:           'chats',
  RATINGS:         'ratings',
};

// ── Banner Groups (Firestore field values) ────────────────────────────────────
export const BANNER_GROUPS = {
  HERO:    'hero',
  OFERTAS: 'ofertas',
  DYNAMIC: 'dinamico',
};
