'use strict';

function createInMemoryReviewsAdapter({
  session = { uid: 'user-1', idToken: 'tok-user-1', name: 'Carlos RD' },
  initialReviews = [],
  orders = [],
} = {}) {
  const reviews = [...initialReviews];
  const stats = {
    listProductCalls: 0,
    listUserCalls: 0,
    submitCalls: 0,
  };

  let activeSession = session;

  return {
    stats,
    reviews,
    setSession(nextSession) {
      activeSession = nextSession;
    },

    authPort: {
      async getSession() {
        return activeSession;
      },
    },

    reviewsPort: {
      async listProductReviews(productId) {
        stats.listProductCalls++;
        return reviews.filter((r) => String(r.productId || '') === String(productId));
      },

      async listUserReviews(uid) {
        stats.listUserCalls++;
        return reviews.filter((r) => String(r.userId || '') === String(uid));
      },

      async submitReview(idToken, payload) {
        stats.submitCalls++;
        if (!idToken || !activeSession?.uid) {
          return { ok: false, error: 'Sesión expirada.' };
        }

        const uid = activeSession.uid;
        const duplicate = reviews.some((r) => {
          if (String(r.userId || '') !== uid) return false;
          if (payload.productId) {
            return String(r.productId || '') === String(payload.productId);
          }
          return !r.productId && String(r.vendorId || '') === String(payload.vendorId || '');
        });
        if (duplicate) {
          return {
            ok: false,
            error: payload.productId
              ? 'Ya publicaste una reseña para este producto.'
              : 'Ya publicaste una reseña para este vendedor.',
          };
        }

        const verifiedPurchase = orders.some((o) => {
          if (String(o.userId || '') !== uid) return false;
          const items = Array.isArray(o.items) ? o.items : [];
          return items.some((it) =>
            payload.productId
              ? String(it?.id || '') === String(payload.productId)
              : Boolean(payload.vendorId) &&
                String(it?.vendorId || it?.vendor_id || '') === String(payload.vendorId)
          );
        });

        const id = `rev_${reviews.length + 1}`;
        const record = {
          id,
          productId: payload.productId,
          vendorId: payload.vendorId,
          reviewType: payload.reviewType,
          userId: uid,
          userName: activeSession.name || 'Usuario',
          rating: payload.rating,
          comment: payload.comment,
          verifiedPurchase,
          createdAtMs: Date.now(),
        };
        reviews.unshift(record);
        return { ok: true, id, verifiedPurchase, userName: record.userName };
      },
    },
  };
}

module.exports = {
  createInMemoryReviewsAdapter,
};

