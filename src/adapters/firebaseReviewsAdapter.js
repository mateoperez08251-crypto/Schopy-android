import { collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../config/firebaseConfig';
import { submitProductReviewApi } from '../middleware/apiMiddleware';
import { createReviewsService } from '../domain/reviewsServiceCore';

export function createFirebaseReviewsPorts() {
  return {
    authPort: {
      async getSession() {
        const fbUser = auth?.currentUser;
        if (!fbUser?.uid) return null;
        const idToken = await fbUser.getIdToken().catch(() => null);
        if (!idToken) return null;
        return {
          uid: fbUser.uid,
          idToken,
          name: fbUser.displayName || '',
        };
      },
    },

    reviewsPort: {
      async listProductReviews(productId) {
        const q = query(
          collection(db, 'reviews_public'),
          where('productId', '==', productId)
        );
        const snap = await getDocs(q);
        return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
      },

      async listUserReviews(uid) {
        const q = query(
          collection(db, 'reviews'),
          where('userId', '==', uid)
        );
        const snap = await getDocs(q);
        return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
      },

      async submitReview(idToken, payload) {
        return submitProductReviewApi(idToken, payload);
      },
    },
  };
}

let _singletonReviewsService = null;

export function getAppReviewsService() {
  if (!_singletonReviewsService) {
    _singletonReviewsService = createReviewsService(createFirebaseReviewsPorts());
  }
  return _singletonReviewsService;
}

