'use strict';

/**
 * Coordinador puro de reseñas verificadas desacoplado de Firebase/HTTP
 * mediante `authPort` y `reviewsPort`.
 */

const {
  isValidResourceId,
  validateReviewSubmission,
  normalizeReviewRecord,
  summarizeReviews,
} = require('../../functions/security/reviewsCore');

function createReviewsService({
  authPort,
  reviewsPort,
  now = () => Date.now(),
} = {}) {
  const productReviewsCache = new Map();
  const listeners = new Map();

  function notifyProductListeners(productId, summary) {
    const set = listeners.get(productId);
    if (!set || set.size === 0) return;
    for (const cb of set) {
      try {
        cb(summary);
      } catch {
        // Non-fatal
      }
    }
  }

  function subscribeProductReviews(productId, listener) {
    const id = String(productId || '').trim();
    if (!isValidResourceId(id) || typeof listener !== 'function') {
      return () => {};
    }
    if (!listeners.has(id)) {
      listeners.set(id, new Set());
    }
    const set = listeners.get(id);
    set.add(listener);
    return () => {
      set.delete(listener);
      if (set.size === 0) listeners.delete(id);
    };
  }

  async function listProductReviews(productId, { forceRefresh = false } = {}) {
    const id = String(productId || '').trim();
    if (!isValidResourceId(id)) {
      return summarizeReviews([]);
    }
    if (!forceRefresh && productReviewsCache.has(id)) {
      return productReviewsCache.get(id);
    }
    if (!reviewsPort?.listProductReviews) {
      return summarizeReviews([]);
    }

    const rawList = await reviewsPort.listProductReviews(id);
    const summary = summarizeReviews(rawList);
    productReviewsCache.set(id, summary);
    return summary;
  }

  async function listUserReviews(uid = null) {
    let targetUid = uid ? String(uid).trim() : '';
    if (!targetUid && authPort?.getSession) {
      const session = await authPort.getSession();
      targetUid = session?.uid ? String(session.uid).trim() : '';
    }
    if (!targetUid || !reviewsPort?.listUserReviews) {
      return [];
    }

    const rawList = await reviewsPort.listUserReviews(targetUid);
    const normalized = (Array.isArray(rawList) ? rawList : [])
      .map(normalizeReviewRecord)
      .filter(Boolean);
    normalized.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    return normalized;
  }

  async function submitReview({
    productId = null,
    vendorId = null,
    rating,
    comment = '',
  } = {}) {
    const validation = validateReviewSubmission({ productId, vendorId, rating, comment });
    if (!validation.ok) {
      return validation;
    }

    const session = await authPort?.getSession?.();
    if (!session?.uid || !session?.idToken) {
      return { ok: false, error: 'Vuelve a iniciar sesión para enviar tu reseña.' };
    }

    if (!reviewsPort?.submitReview) {
      return { ok: false, error: 'Servicio de reseñas no disponible.' };
    }

    const payload = validation.payload;
    const res = await reviewsPort.submitReview(session.idToken, payload);
    if (!res?.ok) {
      return {
        ok: false,
        error: res?.error || 'No se pudo enviar la reseña. Inténtalo de nuevo.',
      };
    }

    const createdMs = now();
    const review = normalizeReviewRecord({
      id: res.id || `rev_${createdMs}`,
      productId: payload.productId,
      vendorId: payload.vendorId,
      reviewType: payload.reviewType,
      userId: session.uid,
      userName: res.userName || session.name || 'Usuario',
      rating: payload.rating,
      comment: payload.comment,
      verifiedPurchase: Boolean(res.verifiedPurchase),
      createdAtMs: createdMs,
    });

    let summary = null;
    if (payload.productId) {
      productReviewsCache.delete(payload.productId);
      summary = await listProductReviews(payload.productId, { forceRefresh: true });
      notifyProductListeners(payload.productId, summary);
    }

    return {
      ok: true,
      id: review.id,
      verifiedPurchase: review.verifiedPurchase,
      review,
      summary,
    };
  }

  function clearCache(productId = null) {
    if (productId) {
      productReviewsCache.delete(String(productId));
    } else {
      productReviewsCache.clear();
    }
  }

  return {
    listProductReviews,
    listUserReviews,
    submitReview,
    subscribeProductReviews,
    clearCache,
  };
}

module.exports = {
  createReviewsService,
};

