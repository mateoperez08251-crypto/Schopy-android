'use strict';

/**
 * Coordinador puro de privacidad, cookies, notificaciones y baja de marketing
 * desacoplado de Firebase/Zustand mediante puertos (`authPort`, `statePort`, `privacyPort`).
 */

const {
  DEFAULT_POLICY_VERSION,
  buildTrackingConsentState,
  buildLegalConsentPayload,
  buildNotificationPatch,
  buildMarketingUnsubscribeState,
} = require('./privacyConsentCore');

function createPrivacyConsentService({
  authPort,
  statePort,
  privacyPort,
  policyVersion = DEFAULT_POLICY_VERSION,
  nowIso = () => new Date().toISOString(),
} = {}) {
  async function saveTrackingConsent(patch = {}) {
    const current = statePort?.getTrackingConsent?.() || {};
    const { trackingConsent, wipePersonalization } = buildTrackingConsentState(current, patch, {
      policyVersion,
      nowIso,
    });

    statePort?.applyTrackingConsent?.(trackingConsent);

    let synced = false;
    try {
      const session = await authPort?.getSession?.();
      if (session?.uid && session?.idToken && privacyPort?.recordLegalConsent) {
        const payload = buildLegalConsentPayload({
          trackingConsent,
          policyVersion,
          acceptedTerms: true,
          acceptedPrivacy: true,
        });
        const res = await privacyPort.recordLegalConsent(session.idToken, payload);
        synced = Boolean(res?.ok !== false);
      }
    } catch {
      synced = false;
    }

    return {
      ok: true,
      trackingConsent,
      wipePersonalization,
      synced,
    };
  }

  function acceptAllCookies() {
    return saveTrackingConsent({
      analytics: true,
      personalization: true,
      marketing: true,
    });
  }

  function rejectOptionalCookies() {
    return saveTrackingConsent({
      analytics: false,
      personalization: false,
      marketing: false,
    });
  }

  async function updateNotificationPref(key, value) {
    const current = statePort?.getNotifications?.() || {};
    const nextNotifications = buildNotificationPatch(current, key, value);
    if (!nextNotifications) {
      return { ok: false, error: 'Preferencia de notificación inválida.' };
    }

    statePort?.setNotificationPref?.(key, Boolean(value));

    let synced = false;
    try {
      const session = await authPort?.getSession?.();
      if (session?.uid && privacyPort?.saveUserNotifications) {
        await privacyPort.saveUserNotifications(session.uid, nextNotifications);
        synced = true;
      }
    } catch {
      synced = false;
    }

    return {
      ok: true,
      notifications: nextNotifications,
      synced,
    };
  }

  async function unsubscribeAllMarketing() {
    const currentNotifs = statePort?.getNotifications?.() || {};
    const currentConsent = statePort?.getTrackingConsent?.() || {};
    const { notifications, trackingConsent } = buildMarketingUnsubscribeState(
      currentNotifs,
      currentConsent,
      { policyVersion, nowIso }
    );

    statePort?.setNotificationPref?.('email', false);
    statePort?.setNotificationPref?.('promos', false);
    statePort?.applyTrackingConsent?.(trackingConsent);

    let synced = false;
    try {
      const session = await authPort?.getSession?.();
      if (session?.uid) {
        const tasks = [];
        if (privacyPort?.saveUserNotifications) {
          tasks.push(privacyPort.saveUserNotifications(session.uid, notifications));
        }
        if (session.idToken && privacyPort?.unsubscribeMarketing) {
          tasks.push(privacyPort.unsubscribeMarketing(session.idToken));
        }
        if (session.idToken && privacyPort?.recordLegalConsent) {
          const payload = buildLegalConsentPayload({
            trackingConsent,
            policyVersion,
            acceptedTerms: true,
            acceptedPrivacy: true,
          });
          tasks.push(privacyPort.recordLegalConsent(session.idToken, payload));
        }
        const results = await Promise.allSettled(tasks);
        synced =
          results.length > 0 && results.every((r) => r.status === 'fulfilled');
      }
    } catch {
      synced = false;
    }

    return {
      ok: true,
      notifications,
      trackingConsent,
      synced,
    };
  }

  return {
    saveTrackingConsent,
    acceptAllCookies,
    rejectOptionalCookies,
    updateNotificationPref,
    unsubscribeAllMarketing,
  };
}

module.exports = {
  createPrivacyConsentService,
};

