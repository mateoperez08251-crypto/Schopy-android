'use strict';

/**
 * Schopy — Módulo Profundo Puro de Reseñas Verificadas y Resumen de Calificaciones.
 *
 * Cero E/S y cero dependencias exclusivas de Node/React Native para compartir reglas
 * de validación, sanitización, normalización y agregación de histograma 1-5 estrellas
 * entre la app móvil, Cloud Functions y SchopyAdmin.
 */

const MIN_RATING = 1;
const MAX_RATING = 5;
const MAX_REVIEW_COMMENT_LENGTH = 1000;
const VALID_RESOURCE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function sanitizeReviewText(raw, maxLen = MAX_REVIEW_COMMENT_LENGTH) {
  let clean = String(raw ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ');
  let prev;
  do {
    prev = clean;
    clean = clean.replace(/<[^>]*>/g, '');
  } while (clean !== prev);
  return clean.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function isValidResourceId(raw) {
  return typeof raw === 'string' && VALID_RESOURCE_ID_RE.test(raw);
}

function extractReviewTimestampMs(raw) {
  if (raw === null || raw === undefined || raw === '') return 0;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  }
  if (raw instanceof Date) {
    const ms = raw.getTime();
    return Number.isFinite(ms) && ms > 0 ? ms : 0;
  }
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  if (typeof raw === 'object') {
    if (typeof raw.toMillis === 'function') {
      const ms = raw.toMillis();
      return Number.isFinite(ms) && ms > 0 ? ms : 0;
    }
    if (typeof raw.toDate === 'function') {
      const d = raw.toDate();
      const ms = d instanceof Date ? d.getTime() : NaN;
      return Number.isFinite(ms) && ms > 0 ? ms : 0;
    }
    const secs = raw.seconds ?? raw._seconds;
    if (typeof secs === 'number' && Number.isFinite(secs) && secs > 0) {
      return secs * 1000;
    }
  }
  return 0;
}

function validateReviewSubmission({
  productId = null,
  vendorId = null,
  rating,
  comment = '',
} = {}) {
  const rawProductId = productId != null ? String(productId).trim() : '';
  const cleanProductId = rawProductId && isValidResourceId(rawProductId) ? rawProductId : null;
  if (rawProductId && !cleanProductId) {
    return { ok: false, error: 'Producto inválido para reseña.' };
  }

  const rawVendorId = vendorId != null ? String(vendorId).trim() : '';
  const cleanVendorId = rawVendorId && isValidResourceId(rawVendorId) ? rawVendorId : null;
  if (rawVendorId && !cleanVendorId) {
    return { ok: false, error: 'Vendedor inválido para reseña.' };
  }

  if (!cleanProductId && !cleanVendorId) {
    return { ok: false, error: 'Producto, vendedor o calificación inválida.' };
  }

  const numericRating = Number(rating);
  const intRating = Number.isFinite(numericRating) ? Math.floor(numericRating) : NaN;
  if (!Number.isFinite(intRating) || intRating < MIN_RATING || intRating > MAX_RATING) {
    return { ok: false, error: 'Selecciona una calificación entre 1 y 5 estrellas.' };
  }

  const cleanComment = sanitizeReviewText(comment, MAX_REVIEW_COMMENT_LENGTH);
  return {
    ok: true,
    payload: {
      productId: cleanProductId,
      vendorId: cleanVendorId,
      rating: intRating,
      comment: cleanComment,
      reviewType: cleanProductId ? 'product' : 'service',
    },
  };
}

function normalizeReviewRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const createdAtMs = Number.isFinite(raw.createdAtMs) && raw.createdAtMs > 0
    ? raw.createdAtMs
    : extractReviewTimestampMs(raw.createdAt);

  let dateLabel = sanitizeReviewText(raw.dateLabel || raw.date || '', 40);
  if (!dateLabel && createdAtMs > 0) {
    try {
      dateLabel = new Date(createdAtMs).toLocaleDateString('es-DO');
    } catch {
      dateLabel = '';
    }
  }

  const rawRating = Number(raw.rating);
  const clampedRating = Number.isFinite(rawRating)
    ? Math.max(MIN_RATING, Math.min(MAX_RATING, Math.round(rawRating)))
    : 0;

  return {
    ...raw,
    id: raw.id != null ? String(raw.id) : '',
    productId: raw.productId != null ? String(raw.productId) : null,
    vendorId: raw.vendorId != null ? String(raw.vendorId) : null,
    reviewType: raw.reviewType || (raw.productId ? 'product' : 'service'),
    userName: sanitizeReviewText(raw.userName || raw.user || 'Usuario', 80) || 'Usuario',
    rating: clampedRating,
    comment: sanitizeReviewText(raw.comment || raw.text || '', MAX_REVIEW_COMMENT_LENGTH),
    verifiedPurchase: raw.verifiedPurchase === true,
    variant: sanitizeReviewText(raw.variant || '', 120),
    createdAt: raw.createdAt ?? null,
    createdAtMs,
    dateLabel,
  };
}

function summarizeReviews(rawReviews = []) {
  const normalized = (Array.isArray(rawReviews) ? rawReviews : [])
    .map(normalizeReviewRecord)
    .filter((r) => r && r.rating >= MIN_RATING);

  normalized.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

  const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingSum = 0;

  for (let i = 0; i < normalized.length; i++) {
    const r = normalized[i];
    ratingSum += r.rating;
    if (starCounts[r.rating] !== undefined) {
      starCounts[r.rating] += 1;
    }
  }

  const totalCount = normalized.length;
  const avgRating = totalCount > 0 ? +(ratingSum / totalCount).toFixed(2) : 0;
  const lowCount = starCounts[3] + starCounts[2] + starCounts[1];
  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = starCounts[stars] || 0;
    return {
      stars,
      count,
      percent: totalCount > 0 ? Math.round((count / totalCount) * 100) : 0,
    };
  });

  return {
    reviews: normalized,
    totalCount,
    avgRating,
    starCounts,
    lowCount,
    distribution,
  };
}

function filterReviewsByStar(reviews = [], starFilter = 'all') {
  const list = Array.isArray(reviews) ? reviews : [];
  if (starFilter === 5 || starFilter === '5') {
    return list.filter((r) => Math.round(Number(r?.rating || 0)) === 5);
  }
  if (starFilter === 4 || starFilter === '4') {
    return list.filter((r) => Math.round(Number(r?.rating || 0)) === 4);
  }
  if (starFilter === 'low') {
    return list.filter((r) => Math.round(Number(r?.rating || 0)) <= 3);
  }
  return list;
}

function sortReviewsByRating(reviews = []) {
  return [...(Array.isArray(reviews) ? reviews : [])].sort((a, b) => {
    const rDiff = Number(b?.rating || 0) - Number(a?.rating || 0);
    if (rDiff !== 0) return rDiff;
    return Number(b?.createdAtMs || 0) - Number(a?.createdAtMs || 0);
  });
}

module.exports = {
  MIN_RATING,
  MAX_RATING,
  MAX_REVIEW_COMMENT_LENGTH,
  VALID_RESOURCE_ID_RE,
  sanitizeReviewText,
  isValidResourceId,
  extractReviewTimestampMs,
  validateReviewSubmission,
  normalizeReviewRecord,
  summarizeReviews,
  filterReviewsByStar,
  sortReviewsByRating,
};
