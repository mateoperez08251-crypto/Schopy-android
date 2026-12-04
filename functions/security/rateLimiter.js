/**
 * Rate Limiter del servidor (ventana deslizante en memoria + respaldo opcional en Firestore).
 */

const crypto = require('crypto');

const MAX_BUCKET_KEYS = 10_000;
const _memoryBuckets = new Map();

function hashBucketKey(rawKey) {
  return crypto.createHash('sha256').update(String(rawKey)).digest('hex').slice(0, 32);
}

function pruneIfNeeded(now, windowMs) {
  if (_memoryBuckets.size < MAX_BUCKET_KEYS) return;
  for (const [k, timestamps] of _memoryBuckets.entries()) {
    const fresh = timestamps.filter((t) => now - t < windowMs);
    if (fresh.length === 0) _memoryBuckets.delete(k);
    else _memoryBuckets.set(k, fresh);
  }
  if (_memoryBuckets.size >= MAX_BUCKET_KEYS) {
    const firstKey = _memoryBuckets.keys().next().value;
    if (firstKey !== undefined) _memoryBuckets.delete(firstKey);
  }
}

async function checkRateLimitServer({
  key,
  maxHits = 10,
  windowMs = 60_000,
  db = null,
  now = Date.now(),
}) {
  const bucketKey = String(key || 'anonymous');
  pruneIfNeeded(now, windowMs);

  const existing = (_memoryBuckets.get(bucketKey) || []).filter(
    (t) => now - t < windowMs
  );

  if (existing.length >= maxHits) {
    const retryAfterMs = Math.max(1000, windowMs - (now - existing[0]));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil(retryAfterMs / 1000),
      limit: maxHits,
    };
  }

  existing.push(now);
  _memoryBuckets.set(bucketKey, existing);

  // Persistencia opcional distribuida para producción
  if (db) {
    const docId = hashBucketKey(bucketKey);
    const ref = db.collection('rate_limits').doc(docId);
    try {
      const allowedFromDb = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const hits = snap.exists && Array.isArray(snap.data()?.hits)
          ? snap.data().hits.filter((t) => now - t < windowMs)
          : [];
        if (hits.length >= maxHits) {
          return {
            allowed: false,
            retryAfterSec: Math.ceil(Math.max(1000, windowMs - (now - hits[0])) / 1000),
          };
        }
        hits.push(now);
        tx.set(ref, { hits, updatedAtMs: now }, { merge: true });
        return { allowed: true, remaining: Math.max(0, maxHits - hits.length) };
      });
      if (!allowedFromDb.allowed) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: allowedFromDb.retryAfterSec,
          limit: maxHits,
        };
      }
      return {
        allowed: true,
        remaining: allowedFromDb.remaining,
        retryAfterSec: 0,
        limit: maxHits,
      };
    } catch {
      // Fallback al estado en memoria si Firestore transitorio falla
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxHits - existing.length),
    retryAfterSec: 0,
    limit: maxHits,
  };
}

function applyRateLimitHeaders(res, rlResult) {
  if (!res || !rlResult) return;
  res.setHeader('X-RateLimit-Limit', String(rlResult.limit));
  res.setHeader('X-RateLimit-Remaining', String(rlResult.remaining));
  if (!rlResult.allowed && rlResult.retryAfterSec > 0) {
    res.setHeader('Retry-After', String(rlResult.retryAfterSec));
  }
}

function _clearRateLimitBucketsForTest() {
  _memoryBuckets.clear();
}

module.exports = {
  checkRateLimitServer,
  applyRateLimitHeaders,
  _clearRateLimitBucketsForTest,
};

