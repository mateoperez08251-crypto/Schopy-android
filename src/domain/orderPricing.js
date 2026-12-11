/**
 * Adaptador cliente del módulo profundo puro `functions/security/pricingCore.js`.
 * Carga en caché reglas reales de `shipping_zones`, `shipping_companies` y `settings/global`
 * configuradas desde D:\SchopyAdmin.
 */
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import pricingCore from '../../functions/security/pricingCore';

const CACHE_TTL_MS = 120_000;
let _cachedConfig = null;
let _cachedAt = 0;
let _inflight = null;

export async function loadClientShippingConfig(db, { forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && _cachedConfig && now - _cachedAt < CACHE_TTL_MS) {
    return _cachedConfig;
  }
  if (!db) {
    return { shippingZones: [], shippingCompanies: [], globalSettings: null };
  }
  if (_inflight && !forceRefresh) {
    return _inflight;
  }

  _inflight = (async () => {
    try {
      const [zonesSnap, companiesSnap, globalSnap] = await Promise.all([
        getDocs(collection(db, 'shipping_zones')).catch(() => null),
        getDocs(collection(db, 'shipping_companies')).catch(() => null),
        getDoc(doc(db, 'settings', 'global')).catch(() => null),
      ]);

      const next = {
        shippingZones: zonesSnap ? zonesSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
        shippingCompanies: companiesSnap
          ? companiesSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
          : [],
        globalSettings: globalSnap && globalSnap.exists() ? globalSnap.data() : null,
      };
      _cachedConfig = next;
      _cachedAt = Date.now();
      return next;
    } catch {
      return (
        _cachedConfig || {
          shippingZones: [],
          shippingCompanies: [],
          globalSettings: null,
        }
      );
    } finally {
      _inflight = null;
    }
  })();

  return _inflight;
}

export function clearClientShippingCache() {
  _cachedConfig = null;
  _cachedAt = 0;
}

export const {
  DEFAULT_TAX_RATE,
  MAX_DISCOUNT_PERCENT,
  MAX_DISCOUNT_AMOUNT_DOP,
  toCents,
  fromCents,
  formatRD,
  resolveUnitPrice,
  normalizeCouponRule,
  evaluateCoupon,
  resolveShippingQuote,
  computeOrderQuote,
  validateDominicanTaxId,
  deriveNcfCode,
  computeFiscalDocument,
} = pricingCore;

export default pricingCore;

