import { LEGAL_POLICY_VERSION } from '../config/legalPolicies';

export const DEFAULT_TRACKING_CONSENT = {
  decided: false,
  essential: true,
  analytics: false,
  personalization: false,
  marketing: false,
  version: LEGAL_POLICY_VERSION,
  updatedAt: null,
};

let _storeGetter = null;

export function registerConsentStoreGetter(getterFn) {
  _storeGetter = typeof getterFn === 'function' ? getterFn : null;
}

function resolveConsent(stateOrConsent) {
  if (stateOrConsent && typeof stateOrConsent === 'object') {
    if ('trackingConsent' in stateOrConsent) {
      return { ...DEFAULT_TRACKING_CONSENT, ...(stateOrConsent.trackingConsent || {}) };
    }
    return { ...DEFAULT_TRACKING_CONSENT, ...stateOrConsent };
  }
  if (_storeGetter) {
    const st = _storeGetter();
    return { ...DEFAULT_TRACKING_CONSENT, ...(st?.trackingConsent || {}) };
  }
  return { ...DEFAULT_TRACKING_CONSENT };
}

/**
 * Bloquea cualquier rastreo de analítica hasta aceptación explícita.
 */
export function canTrackAnalytics(stateOrConsent) {
  const c = resolveConsent(stateOrConsent);
  return Boolean(c.decided && c.analytics === true);
}

/**
 * Bloquea perfilado de intereses/búsquedas hasta aceptación explícita.
 */
export function canTrackPersonalization(stateOrConsent) {
  const c = resolveConsent(stateOrConsent);
  return Boolean(c.decided && c.personalization === true);
}

/**
 * Bloquea rastreo de marketing hasta aceptación explícita.
 */
export function canSendMarketing(stateOrConsent) {
  const c = resolveConsent(stateOrConsent);
  return Boolean(c.decided && c.marketing === true);
}

