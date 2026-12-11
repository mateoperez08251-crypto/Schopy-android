// Runtime environment validator & secret leak guard.
// Ensures required EXPO_PUBLIC_* vars exist, enforces HTTPS endpoints, and
// prevents accidental server secrets from being bundled into client builds.

const FORBIDDEN_CLIENT_ENV_PATTERNS = [
  /^EXPO_PUBLIC_GROQ_API_KEY$/i,
  /^EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY$/i,
  /^EXPO_PUBLIC_.*SECRET/i,
  /^EXPO_PUBLIC_.*PRIVATE_KEY/i,
  /^EXPO_PUBLIC_ADMIN_KEY/i,
];

const scanForLeakedServerSecrets = () => {
  if (typeof process === 'undefined' || !process.env) return [];
  const leaked = [];
  for (const key of Object.keys(process.env)) {
    const val = process.env[key];
    if (!val) continue;
    if (FORBIDDEN_CLIENT_ENV_PATTERNS.some((re) => re.test(key))) {
      leaked.push(key);
      // Redact from runtime env immediately
      delete process.env[key];
    }
  }
  return leaked;
};

const assertHttpsUrl = (rawUrl, name, fallback) => {
  const value = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!value) return fallback;
  if (!/^https:\/\/.+/i.test(value)) {
    const isLocalDev =
      typeof __DEV__ !== 'undefined' &&
      __DEV__ &&
      /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?(\/|$)/i.test(value);
    if (!isLocalDev) {
      throw new Error(`[ENV_SECURITY] ${name} debe usar HTTPS obligatorio.`);
    }
  }
  return value.replace(/\/+$/, '');
};

const leakedKeys = scanForLeakedServerSecrets();
if (leakedKeys.length > 0 && typeof __DEV__ !== 'undefined' && __DEV__) {
  throw new Error(
    `[ENV_SECURITY] Secretos de servidor expuestos en el cliente: ${leakedKeys.join(', ')}. Muévelos a Firebase Cloud Functions Secrets.`
  );
}

export const ENV = {
  FIREBASE_API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  FIREBASE_AUTH_DOMAIN: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  FIREBASE_PROJECT_ID: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  FIREBASE_STORAGE_BUCKET: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  FIREBASE_MESSAGING_SENDER_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  FIREBASE_APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
  SUPABASE_URL: assertHttpsUrl(
    process.env.EXPO_PUBLIC_SUPABASE_URL,
    'EXPO_PUBLIC_SUPABASE_URL',
    ''
  ),
  SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
  FUNCTIONS_BASE_URL: assertHttpsUrl(
    process.env.EXPO_PUBLIC_FUNCTIONS_BASE_URL,
    'EXPO_PUBLIC_FUNCTIONS_BASE_URL',
    'https://us-central1-schopy.cloudfunctions.net'
  ),
  RECAPTCHA_ENTERPRISE_SITE_KEY: String(
    process.env.EXPO_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY || ''
  ).trim(),
  USE_FIREBASE_EMULATORS:
    typeof __DEV__ !== 'undefined' &&
    __DEV__ &&
    String(process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS || '').toLowerCase() === 'true',
  EMULATOR_HOST: String(process.env.EXPO_PUBLIC_EMULATOR_HOST || '').trim() || '127.0.0.1',
};

export const validateClientEnv = () => {
  const missing = [];
  if (!ENV.FIREBASE_API_KEY) missing.push('EXPO_PUBLIC_FIREBASE_API_KEY');
  if (!ENV.FIREBASE_PROJECT_ID) missing.push('EXPO_PUBLIC_FIREBASE_PROJECT_ID');
  if (!ENV.SUPABASE_URL) missing.push('EXPO_PUBLIC_SUPABASE_URL');
  if (!ENV.SUPABASE_ANON_KEY) missing.push('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  return { ok: missing.length === 0, missing };
};

