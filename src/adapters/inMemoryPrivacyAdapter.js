'use strict';

const {
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_TRACKING_CONSENT_BASE,
} = require('../domain/privacyConsentCore');

function createInMemoryPrivacyAdapter({
  session = { uid: 'user-1', idToken: 'tok-user-1' },
  initialConsent = {},
  initialNotifications = {},
} = {}) {
  let activeSession = session;
  let trackingConsent = { ...DEFAULT_TRACKING_CONSENT_BASE, ...initialConsent };
  let notifications = { ...DEFAULT_NOTIFICATION_PREFS, ...initialNotifications };

  const stats = {
    legalConsentCalls: 0,
    unsubscribeCalls: 0,
    notificationSaveCalls: 0,
  };
  const serverConsentLog = [];
  let serverNotifications = null;

  return {
    stats,
    serverConsentLog,
    getState: () => ({ trackingConsent, notifications, serverNotifications }),
    setSession(nextSession) {
      activeSession = nextSession;
    },

    authPort: {
      async getSession() {
        return activeSession;
      },
    },

    statePort: {
      getTrackingConsent() {
        return trackingConsent;
      },
      applyTrackingConsent(next) {
        trackingConsent = { ...next };
      },
      getNotifications() {
        return notifications;
      },
      setNotificationPref(key, value) {
        notifications = { ...notifications, [key]: Boolean(value) };
      },
    },

    privacyPort: {
      async recordLegalConsent(idToken, payload) {
        stats.legalConsentCalls++;
        if (!idToken) return { ok: false, error: 'Sin token' };
        serverConsentLog.push(payload);
        return { ok: true, id: `consent_${serverConsentLog.length}` };
      },
      async unsubscribeMarketing(idToken) {
        stats.unsubscribeCalls++;
        if (!idToken) return { ok: false, error: 'Sin token' };
        return { ok: true };
      },
      async saveUserNotifications(uid, nextNotifications) {
        stats.notificationSaveCalls++;
        if (!uid) return { ok: false };
        serverNotifications = { ...nextNotifications };
        return { ok: true };
      },
    },
  };
}

module.exports = {
  createInMemoryPrivacyAdapter,
};

