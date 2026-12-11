import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../config/firebaseConfig';
import { useStore } from '../store/useStore';
import { LEGAL_POLICY_VERSION } from '../config/legalPolicies';
import { recordLegalConsentApi, unsubscribeMarketingApi } from '../middleware/apiMiddleware';
import { createPrivacyConsentService } from '../domain/privacyConsentServiceCore';

export function createFirebasePrivacyPorts() {
  return {
    authPort: {
      async getSession() {
        const fbUser = auth?.currentUser;
        if (!fbUser?.uid) return null;
        const idToken = await fbUser.getIdToken().catch(() => null);
        return {
          uid: fbUser.uid,
          idToken,
        };
      },
    },

    statePort: {
      getTrackingConsent() {
        return useStore.getState()?.trackingConsent || {};
      },
      applyTrackingConsent(nextConsent) {
        useStore.getState()?.setTrackingConsent?.(nextConsent);
      },
      getNotifications() {
        return useStore.getState()?.notifications || {};
      },
      setNotificationPref(key, value) {
        useStore.getState()?.setNotificationPref?.(key, value);
      },
    },

    privacyPort: {
      async recordLegalConsent(idToken, payload) {
        return recordLegalConsentApi(idToken, payload);
      },
      async unsubscribeMarketing(idToken) {
        return unsubscribeMarketingApi(idToken);
      },
      async saveUserNotifications(uid, notifications) {
        await setDoc(
          doc(db, 'users', uid),
          {
            notifications,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      },
    },
  };
}

let _singletonPrivacyService = null;

export function getAppPrivacyService() {
  if (!_singletonPrivacyService) {
    _singletonPrivacyService = createPrivacyConsentService({
      ...createFirebasePrivacyPorts(),
      policyVersion: LEGAL_POLICY_VERSION,
    });
  }
  return _singletonPrivacyService;
}

