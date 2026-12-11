'use strict';

/**
 * Núcleo puro de consentimiento de privacidad, rastreadores y preferencias de marketing.
 */

const DEFAULT_POLICY_VERSION = '2026.12.1';
const NOTIFICATION_KEYS = ['push', 'orders', 'email', 'promos'];

const DEFAULT_NOTIFICATION_PREFS = {
  push: true,
  orders: true,
  email: false,
  promos: false,
};

const DEFAULT_TRACKING_CONSENT_BASE = {
  decided: false,
  essential: true,
  analytics: false,
  personalization: false,
  marketing: false,
  version: DEFAULT_POLICY_VERSION,
  updatedAt: null,
};

function buildTrackingConsentState(
  current = {},
  patch = {},
  { policyVersion = DEFAULT_POLICY_VERSION, nowIso = () => new Date().toISOString() } = {}
) {
  const base = current && typeof current === 'object' ? current : {};
  const delta = patch && typeof patch === 'object' ? patch : {};

  const trackingConsent = {
    ...DEFAULT_TRACKING_CONSENT_BASE,
    ...base,
    analytics: Boolean(delta.analytics !== undefined ? delta.analytics : base.analytics),
    personalization: Boolean(
      delta.personalization !== undefined ? delta.personalization : base.personalization
    ),
    marketing: Boolean(delta.marketing !== undefined ? delta.marketing : base.marketing),
    essential: true,
    decided: true,
    version: policyVersion || DEFAULT_POLICY_VERSION,
    updatedAt: nowIso(),
  };

  return {
    trackingConsent,
    wipePersonalization: !trackingConsent.personalization,
  };
}

function buildLegalConsentPayload({
  trackingConsent = {},
  policyVersion = DEFAULT_POLICY_VERSION,
  acceptedTerms = true,
  acceptedPrivacy = true,
} = {}) {
  return {
    acceptedTerms: Boolean(acceptedTerms),
    acceptedPrivacy: Boolean(acceptedPrivacy),
    policyVersion: policyVersion || DEFAULT_POLICY_VERSION,
    marketingOptIn: Boolean(trackingConsent.marketing),
    trackingConsent: {
      essential: true,
      analytics: Boolean(trackingConsent.analytics),
      personalization: Boolean(trackingConsent.personalization),
      marketing: Boolean(trackingConsent.marketing),
    },
  };
}

function buildNotificationPatch(currentNotifications = {}, key, value) {
  if (!NOTIFICATION_KEYS.includes(String(key))) {
    return null;
  }
  const base =
    currentNotifications && typeof currentNotifications === 'object'
      ? currentNotifications
      : DEFAULT_NOTIFICATION_PREFS;
  return {
    ...DEFAULT_NOTIFICATION_PREFS,
    ...base,
    [key]: Boolean(value),
  };
}

function buildMarketingUnsubscribeState(
  currentNotifications = {},
  currentConsent = {},
  opts = {}
) {
  const baseNotifs =
    currentNotifications && typeof currentNotifications === 'object'
      ? currentNotifications
      : DEFAULT_NOTIFICATION_PREFS;
  const notifications = {
    ...DEFAULT_NOTIFICATION_PREFS,
    ...baseNotifs,
    email: false,
    promos: false,
  };

  const { trackingConsent, wipePersonalization } = buildTrackingConsentState(
    currentConsent,
    { marketing: false },
    opts
  );

  return {
    notifications,
    trackingConsent,
    wipePersonalization,
  };
}

module.exports = {
  DEFAULT_POLICY_VERSION,
  NOTIFICATION_KEYS,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_TRACKING_CONSENT_BASE,
  buildTrackingConsentState,
  buildLegalConsentPayload,
  buildNotificationPatch,
  buildMarketingUnsubscribeState,
};

