/**
 * Caché distribuida Redis vía Upstash REST API (UPSTASH_REDIS_REST_URL / TOKEN)
 * con fallback automático LRU acotado en memoria cuando Redis no está configurado.
 */

const REDIS_TIMEOUT_MS = 2500;
const MAX_LOCAL_ENTRIES = 500;
const localLru = new Map();

function getRedisConfig() {
  const url = String(process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = String(process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token || !/^https:\/\/.+/i.test(url)) return null;
  return { url, token };
}

async function execRedisCommand(commandArgs) {
  const cfg = getRedisConfig();
  if (!cfg) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REDIS_TIMEOUT_MS);

  try {
    const resp = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commandArgs),
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data?.result ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function localGet(key) {
  const entry = localLru.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    localLru.delete(key);
    return null;
  }
  // Reinsertar para mantener orden LRU
  localLru.delete(key);
  localLru.set(key, entry);
  return entry.value;
}

function localSet(key, value, ttlSec) {
  if (localLru.has(key)) {
    localLru.delete(key);
  } else if (localLru.size >= MAX_LOCAL_ENTRIES) {
    const oldestKey = localLru.keys().next().value;
    if (oldestKey) localLru.delete(oldestKey);
  }
  localLru.set(key, {
    value,
    expiresAt: Date.now() + Math.max(1, Number(ttlSec) || 60) * 1000,
  });
}

async function cacheGet(key) {
  if (!key) return null;
  const localHit = localGet(key);
  if (localHit !== null) return localHit;

  const raw = await execRedisCommand(['GET', key]);
  if (raw == null) return null;

  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    localSet(key, parsed, 30);
    return parsed;
  } catch {
    return raw;
  }
}

async function cacheSet(key, value, ttlSec = 60) {
  if (!key) return;
  const safeTtl = Math.max(1, Math.min(86_400, Math.floor(Number(ttlSec) || 60)));
  localSet(key, value, safeTtl);

  try {
    const serialized = JSON.stringify(value);
    await execRedisCommand(['SET', key, serialized, 'EX', String(safeTtl)]);
  } catch {
    // Fallback local activo si Redis no responde
  }
}

async function cacheDel(key) {
  if (!key) return;
  localLru.delete(key);
  await execRedisCommand(['DEL', key]);
}

async function cacheInvalidatePrefix(prefix) {
  if (!prefix) return 0;
  let removed = 0;
  for (const key of Array.from(localLru.keys())) {
    if (key.startsWith(prefix)) {
      localLru.delete(key);
      removed += 1;
    }
  }
  return removed;
}

async function cacheGetOrSet(key, ttlSec, loaderFn) {
  const existing = await cacheGet(key);
  if (existing !== null && existing !== undefined) {
    return { value: existing, cached: true };
  }
  const fresh = await loaderFn();
  if (fresh !== undefined && fresh !== null) {
    await cacheSet(key, fresh, ttlSec);
  }
  return { value: fresh, cached: false };
}

function clearLocalCache() {
  localLru.clear();
}

module.exports = {
  cacheGet,
  cacheSet,
  cacheDel,
  cacheInvalidatePrefix,
  cacheGetOrSet,
  clearLocalCache,
};

