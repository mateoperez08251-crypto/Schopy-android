'use strict';

/**
 * Schopy — Módulo Profundo Puro de Cotización de Orden, Envío Dinámico,
 * Cupones y Fiscalidad DGII.
 *
 * Cero E/S y cero dependencias exclusivas de Node/React Native para que tanto
 * la app móvil (Metro/Hermes) como las Cloud Functions ejecuten las mismas
 * reglas en centavos enteros.
 */

const DEFAULT_TAX_RATE = 0; // ADR-0001: sin cobro ni desglose de ITBIS por ahora
const MAX_DISCOUNT_PERCENT = 0.5;
const MAX_DISCOUNT_AMOUNT_DOP = 5000;
const TAMPER_TOLERANCE_CENTS = 5;

const CANONICAL_PROVINCE_ALIASES = [
  { id: 'SD', terms: ['santo domingo', 'sd', 'distrito nacional', 'dn'] },
  { id: 'SDE', terms: ['santo domingo este', 'sde', 'santo domingo'] },
  { id: 'STG', terms: ['santiago', 'stgo'] },
  { id: 'PX', terms: ['la altagracia', 'punta cana', 'bavaro', 'higuey', 'px'] },
  { id: 'LRN', terms: ['la romana', 'lrn'] },
  { id: 'SPM', terms: ['san pedro de macoris', 'san pedro', 'spm'] },
  { id: 'LVG', terms: ['la vega', 'jarabacoa', 'constanza', 'lvg'] },
  { id: 'PR', terms: ['puerto plata', 'sosua', 'cabarete', 'pr'] },
  { id: 'SFM', terms: ['duarte', 'san francisco de macoris', 'sfm'] },
  { id: 'AZU', terms: ['azua', 'azu'] },
  { id: 'BNI', terms: ['peravia', 'bani', 'bni'] },
  { id: 'SJM', terms: ['san juan', 'san juan de la maguana', 'sjm'] },
  { id: 'MAO', terms: ['valverde', 'mao'] },
  { id: 'COT', terms: ['sanchez ramirez', 'cotui', 'cot'] },
  { id: 'SAB', terms: ['santiago rodriguez', 'sabaneta', 'sab'] },
  { id: 'BGV', terms: ['monsenor nouel', 'bonao', 'bgv'] },
  { id: 'ELS', terms: ['el seibo', 'seibo', 'miches', 'els'] },
  { id: 'HM', terms: ['hato mayor', 'hm'] },
  { id: 'MTS', terms: ['monte plata', 'mts'] },
  { id: 'NGA', terms: ['maria trinidad sanchez', 'nagua', 'nga'] },
  { id: 'PED', terms: ['pedernales', 'ped'] },
  { id: 'BAR', terms: ['barahona', 'bar'] },
  { id: 'IND', terms: ['independencia', 'jimani', 'ind'] },
  { id: 'ELP', terms: ['elias pina', 'comendador', 'elp'] },
  { id: 'MON', terms: ['montecristi', 'monte cristi', 'mon'] },
  { id: 'DAR', terms: ['dajabon', 'dar'] },
  { id: 'SPM2', terms: ['samana', 'las terrenas', 'las galeras', 'spm2'] },
  { id: 'SCR', terms: ['san cristobal'] },
  { id: 'BAH', terms: ['bahoruco'] },
  { id: 'ESP', terms: ['espallat', 'espaillat', 'moca'] },
  { id: 'HMI', terms: ['hermanas mirabal', 'salcedo'] },
  { id: 'SJO', terms: ['san jose de ocoa', 'ocoa'] },
];

function toCents(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function fromCents(cents) {
  const num = Number(cents);
  if (!Number.isFinite(num)) return 0;
  return +(Math.round(num) / 100).toFixed(2);
}

function formatRD(value) {
  return `RD$ ${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function normalizeText(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveCanonicalProvinceKeys({ provinciaId = null, provincia = '', city = '' } = {}) {
  const keys = new Set();
  const candidates = [provinciaId, provincia, city].map(normalizeText).filter(Boolean);
  for (const cand of candidates) {
    keys.add(cand);
    for (const entry of CANONICAL_PROVINCE_ALIASES) {
      const idNorm = entry.id.toLowerCase();
      if (cand === idNorm || entry.terms.some((t) => cand === t || cand.includes(t) || t.includes(cand))) {
        keys.add(idNorm);
        entry.terms.forEach((t) => keys.add(t));
      }
    }
  }
  return keys;
}

function zoneMatchesDestination(zone, destKeys) {
  if (!zone || !Array.isArray(zone.provinciaIds) || zone.provinciaIds.length === 0) return false;
  for (const rawProv of zone.provinciaIds) {
    const provKeys = resolveCanonicalProvinceKeys({ provincia: rawProv });
    for (const pk of provKeys) {
      if (destKeys.has(pk)) return true;
    }
  }
  return false;
}

function resolveUnitPrice(product, requestedColor) {
  if (!product) return NaN;
  const colores = Array.isArray(product.colores) ? product.colores : [];
  if (requestedColor && colores.length > 0) {
    const variant = colores.find(
      (c) => c?.id === requestedColor || c?.nombre === requestedColor || c?.name === requestedColor
    );
    if (variant && variant.price != null && Number.isFinite(Number(variant.price))) {
      return Number(variant.price);
    }
  }
  const base = product.sale_price ?? product.salePrice ?? product.price;
  return Number(base);
}

function normalizeCouponRule(raw = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const code = String(raw.code || raw.id || '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .toUpperCase()
    .slice(0, 32);
  if (!code) return null;

  const rawType = String(raw.type || '').toLowerCase();
  const freeShipping =
    raw.freeShipping === true || rawType === 'free_shipping' || rawType === 'freeshipping';

  let percent = 0;
  if (typeof raw.percent === 'number' && Number.isFinite(raw.percent) && raw.percent > 0) {
    percent = raw.percent > 1 ? raw.percent / 100 : raw.percent;
  } else if (rawType === 'percent' && Number(raw.discount) > 0) {
    const d = Number(raw.discount);
    percent = d > 1 ? d / 100 : d;
  }

  let amount = 0;
  if (typeof raw.amount === 'number' && Number.isFinite(raw.amount) && raw.amount > 0) {
    amount = raw.amount;
  } else if ((rawType === 'fixed' || rawType === 'amount') && Number(raw.discount) > 0) {
    amount = Number(raw.discount);
  }

  let expiresAtMs = null;
  if (raw.expiresAtMs != null && Number.isFinite(Number(raw.expiresAtMs))) {
    expiresAtMs = Number(raw.expiresAtMs);
  } else if (raw.expiresAt && typeof raw.expiresAt.toMillis === 'function') {
    expiresAtMs = raw.expiresAt.toMillis();
  } else if (typeof raw.expiresAt === 'string' && raw.expiresAt.trim()) {
    const rawStr = raw.expiresAt.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawStr)) {
      const parsed = Date.parse(`${rawStr}T23:59:59.999-04:00`);
      if (Number.isFinite(parsed)) expiresAtMs = parsed;
    } else {
      const parsed = Date.parse(rawStr);
      if (Number.isFinite(parsed)) expiresAtMs = parsed;
    }
  }

  const excludedRaw = Array.isArray(raw.excludedCategories)
    ? raw.excludedCategories
    : typeof raw.excludedCategories === 'string'
      ? raw.excludedCategories.split(',')
      : [];
  const excludedCategories = excludedRaw
    .map((c) => normalizeText(c))
    .filter(Boolean);

  const vendorIdRaw = raw.vendorId != null ? String(raw.vendorId).trim() : 'global';
  const vendorId = !vendorIdRaw || vendorIdRaw === 'global' ? 'global' : vendorIdRaw;

  const maxUses =
    raw.maxUses != null && raw.maxUses !== '' && Number.isFinite(Number(raw.maxUses))
      ? Math.max(1, Math.floor(Number(raw.maxUses)))
      : null;

  const maxDiscountAmount =
    raw.maxDiscountAmount != null &&
    raw.maxDiscountAmount !== '' &&
    Number.isFinite(Number(raw.maxDiscountAmount)) &&
    Number(raw.maxDiscountAmount) > 0
      ? Number(raw.maxDiscountAmount)
      : null;

  return {
    id: raw.id || code,
    code,
    type: freeShipping ? 'free_shipping' : percent > 0 ? 'percent' : 'fixed',
    percent: percent > 0 ? Math.min(percent, MAX_DISCOUNT_PERCENT) : 0,
    amount: amount > 0 ? amount : 0,
    freeShipping,
    maxDiscountAmount,
    minOrderAmount: Math.max(0, Number(raw.minOrderAmount || 0)),
    maxUses,
    usedCount: Math.max(0, Number(raw.usedCount || 0)),
    expiresAtMs,
    expiresAt: typeof raw.expiresAt === 'string' ? raw.expiresAt : null,
    vendorId,
    excludedCategories,
    active: raw.active !== false,
    publicVisible: raw.publicVisible !== false,
    singleUsePerUser: raw.singleUsePerUser !== false,
  };
}

function evaluateCoupon({
  items = null,
  subtotal = 0,
  couponCode = '',
  couponDoc = null,
  now = Date.now(),
  rustEngine = null,
} = {}) {
  const cleanCode = String(couponCode || '')
    .trim()
    .toUpperCase();
  if (!cleanCode) {
    return { valid: true, discount: 0, appliedCode: '', freeShipping: false, error: null, rule: null };
  }
  if (!/^[A-Z0-9_-]{1,32}$/.test(cleanCode)) {
    return {
      valid: false,
      discount: 0,
      appliedCode: '',
      freeShipping: false,
      error: 'Código de cupón inválido.',
      rule: null,
    };
  }

  const rule = normalizeCouponRule(couponDoc ? { code: cleanCode, ...couponDoc } : null);
  if (!rule || rule.active === false) {
    return {
      valid: false,
      discount: 0,
      appliedCode: '',
      freeShipping: false,
      error: 'El cupón no existe o está inactivo.',
      rule: null,
    };
  }

  if (rule.expiresAtMs && now > rule.expiresAtMs) {
    return {
      valid: false,
      discount: 0,
      appliedCode: '',
      freeShipping: false,
      error: 'El cupón ha expirado.',
      rule,
    };
  }

  if (rule.maxUses != null && rule.usedCount >= rule.maxUses) {
    return {
      valid: false,
      discount: 0,
      appliedCode: '',
      freeShipping: false,
      error: 'El cupón alcanzó su límite máximo de usos.',
      rule,
    };
  }

  const orderSubtotalCents = Math.max(0, toCents(subtotal));
  const minOrderCents = toCents(rule.minOrderAmount);
  if (orderSubtotalCents < minOrderCents) {
    return {
      valid: false,
      discount: 0,
      appliedCode: '',
      freeShipping: false,
      error: `El cupón requiere una compra mínima de ${formatRD(rule.minOrderAmount)}.`,
      rule,
    };
  }

  let eligibleSubtotalCents = orderSubtotalCents;
  if (Array.isArray(items) && items.length > 0 && (rule.vendorId !== 'global' || rule.excludedCategories.length > 0)) {
    eligibleSubtotalCents = 0;
    for (const it of items) {
      if (!it) continue;
      const qty = Math.max(0, Math.floor(Number(it.quantity ?? it.qty ?? 1)));
      if (qty <= 0) continue;
      if (rule.vendorId !== 'global' && String(it.vendorId || '') !== rule.vendorId) {
        continue;
      }
      const catNorm = normalizeText(it.category || '');
      if (catNorm && rule.excludedCategories.some((ex) => catNorm === ex || catNorm.includes(ex))) {
        continue;
      }
      eligibleSubtotalCents += Math.max(0, toCents(it.price)) * qty;
    }

    if (eligibleSubtotalCents <= 0) {
      return {
        valid: false,
        discount: 0,
        appliedCode: '',
        freeShipping: false,
        error: 'Este cupón no aplica a los artículos o tienda en tu pedido.',
        rule,
      };
    }
  }

  let discount = 0;
  if (!rule.freeShipping) {
    const eligibleSubtotal = fromCents(eligibleSubtotalCents);
    if (rustEngine && typeof rustEngine.computeCouponDiscountRust === 'function') {
      discount = rustEngine.computeCouponDiscountRust(eligibleSubtotal, {
        percent: rule.percent,
        amount: rule.amount,
      });
    } else {
      let rawCents = 0;
      if (rule.percent > 0) {
        const cappedPct = Math.min(rule.percent, MAX_DISCOUNT_PERCENT);
        rawCents = Math.round(eligibleSubtotal * cappedPct) * 100;
      } else if (rule.amount > 0) {
        rawCents = Math.round(rule.amount) * 100;
      }
      const capCents = Math.min(toCents(MAX_DISCOUNT_AMOUNT_DOP), eligibleSubtotalCents);
      discount = fromCents(Math.max(0, Math.min(rawCents, capCents)));
    }

    if (rule.maxDiscountAmount != null && discount > rule.maxDiscountAmount) {
      discount = fromCents(Math.min(toCents(discount), toCents(rule.maxDiscountAmount), eligibleSubtotalCents));
    }
  }

  return {
    valid: true,
    discount,
    appliedCode: rule.code,
    freeShipping: rule.freeShipping,
    error: null,
    rule,
  };
}

function resolveShippingQuote({
  subtotal = 0,
  weightKg = 0,
  destinationProvincia = '',
  destinationCity = '',
  destinationProvinciaId = null,
  shippingZones = [],
  shippingCompanies = [],
  globalSettings = null,
  allowGlobalFallbackWithoutAddress = false,
  couponFreeShipping = false,
} = {}) {
  const safeSubtotalCents = Math.max(0, toCents(subtotal));
  const safeWeightKg = Math.max(0, Number(weightKg) || 0);

  if (safeSubtotalCents === 0) {
    return {
      pendingAddress: false,
      cost: 0,
      isFree: true,
      companyId: null,
      companyName: 'Asignación automática',
      zoneId: null,
      zoneName: null,
      estimatedDays: null,
      freeThreshold: Number(globalSettings?.freeShippingThreshold || 0),
      source: 'empty',
    };
  }

  const destKeys = resolveCanonicalProvinceKeys({
    provinciaId: destinationProvinciaId,
    provincia: destinationProvincia,
    city: destinationCity,
  });

  const hasDestination = destKeys.size > 0;
  const companyList = Array.isArray(shippingCompanies) ? shippingCompanies : [];
  const companyMap = new Map();
  for (const c of companyList) {
    if (c && c.id) companyMap.set(String(c.id), c);
  }

  if (hasDestination && Array.isArray(shippingZones) && shippingZones.length > 0) {
    const candidates = [];

    for (const z of shippingZones) {
      if (!z || z.active === false) continue;
      if (!zoneMatchesDestination(z, destKeys)) continue;

      let company = null;
      if (z.companyId) {
        company = companyMap.get(String(z.companyId)) || null;
        if (company && company.active === false) continue;
        if (companyMap.size > 0 && !company) continue;
      }

      const thresholdCents = toCents(z.freeThreshold || 0);
      const isFreeByThreshold = thresholdCents > 0 && safeSubtotalCents >= thresholdCents;
      const baseCents = Math.max(0, toCents(z.baseRate || 0));
      const perKgCents = Math.max(0, toCents(z.perKgRate || 0));
      const rawCostCents = Math.max(0, baseCents + Math.round(safeWeightKg * perKgCents));
      const costCents = couponFreeShipping || isFreeByThreshold ? 0 : rawCostCents;
      const etaRaw = Number(z.estimatedDays || company?.defaultEstimatedDays || 0);
      const estimatedDays = Number.isFinite(etaRaw) && etaRaw > 0 ? Math.round(etaRaw) : null;
      const priority = Number.isFinite(Number(z.priority))
        ? Number(z.priority)
        : Number.isFinite(Number(company?.priority))
          ? Number(company.priority)
          : 100;

      candidates.push({
        costCents,
        isFree: costCents === 0,
        companyId: z.companyId ? String(z.companyId) : null,
        companyName:
          company?.name || z.companyName || 'Empresa registrada asignada',
        zoneId: z.id ? String(z.id) : null,
        zoneName: z.name || null,
        estimatedDays,
        priority,
        freeThreshold: Number(z.freeThreshold || 0),
        source: 'zone_company',
      });
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => {
        if (a.costCents !== b.costCents) return a.costCents - b.costCents;
        const etaA = a.estimatedDays ?? Number.MAX_SAFE_INTEGER;
        const etaB = b.estimatedDays ?? Number.MAX_SAFE_INTEGER;
        if (etaA !== etaB) return etaA - etaB;
        return a.priority - b.priority;
      });
      const best = candidates[0];
      return {
        pendingAddress: false,
        cost: fromCents(best.costCents),
        isFree: best.isFree,
        companyId: best.companyId,
        companyName: best.companyName,
        zoneId: best.zoneId,
        zoneName: best.zoneName,
        estimatedDays: best.estimatedDays,
        freeThreshold: best.freeThreshold,
        source: best.source,
      };
    }
  }

  const globalFeeCents = Math.max(0, toCents(globalSettings?.baseShippingFee || 0));
  const globalFreeThreshold = Math.max(0, Number(globalSettings?.freeShippingThreshold || 0));
  const globalThresholdCents = toCents(globalFreeThreshold);

  if (!hasDestination && !allowGlobalFallbackWithoutAddress) {
    return {
      pendingAddress: true,
      cost: couponFreeShipping ? 0 : 0,
      isFree: couponFreeShipping,
      companyId: null,
      companyName: 'Asignación automática',
      zoneId: null,
      zoneName: null,
      estimatedDays: null,
      freeThreshold: globalFreeThreshold,
      source: 'pending_address',
    };
  }

  const isFreeGlobal =
    couponFreeShipping ||
    (globalThresholdCents > 0 && safeSubtotalCents >= globalThresholdCents) ||
    globalFeeCents === 0;
  const fallbackCompany = companyList.find((c) => c && c.active !== false) || null;

  return {
    pendingAddress: false,
    cost: isFreeGlobal ? 0 : fromCents(globalFeeCents),
    isFree: isFreeGlobal,
    companyId: fallbackCompany?.id ? String(fallbackCompany.id) : null,
    companyName: fallbackCompany?.name || 'Asignación automática',
    zoneId: null,
    zoneName: null,
    estimatedDays: fallbackCompany?.defaultEstimatedDays || null,
    freeThreshold: globalFreeThreshold,
    source: globalSettings ? 'global_settings' : 'unconfigured',
  };
}

function computeOrderQuote({
  items = [],
  couponCode = '',
  couponDoc = null,
  shippingZones = [],
  shippingCompanies = [],
  globalSettings = null,
  destinationProvincia = '',
  destinationCity = '',
  destinationProvinciaId = null,
  weightKg = null,
  taxRate = DEFAULT_TAX_RATE,
  clientTotal = null,
  now = Date.now(),
  rustEngine = null,
  allowGlobalFallbackWithoutAddress = false,
  throwOnCouponError = false,
} = {}) {
  let subtotalCents = 0;
  let offerSavingsCents = 0;
  let computedWeight = 0;

  if (Array.isArray(items)) {
    for (const it of items) {
      if (!it) continue;
      const qty = Math.max(0, Math.floor(Number(it.quantity ?? it.qty ?? 1)));
      if (qty <= 0) continue;
      const unitCents = Math.max(0, toCents(it.price));
      const origCents = Math.max(0, toCents(it.originalPrice || 0));
      subtotalCents += unitCents * qty;
      if (origCents > unitCents) {
        offerSavingsCents += (origCents - unitCents) * qty;
      }
      computedWeight += Math.max(0, Number(it.weightKg ?? it.weight ?? 0)) * qty;
    }
  }

  const subtotal = fromCents(subtotalCents);
  const offerSavings = fromCents(offerSavingsCents);
  const effectiveWeight = weightKg != null ? Math.max(0, Number(weightKg) || 0) : computedWeight;

  const couponResult = evaluateCoupon({
    items,
    subtotal,
    couponCode,
    couponDoc,
    now,
    rustEngine,
  });

  if (throwOnCouponError && !couponResult.valid && couponResult.error) {
    throw new Error(couponResult.error);
  }

  const shippingQuote = resolveShippingQuote({
    subtotal,
    weightKg: effectiveWeight,
    destinationProvincia,
    destinationCity,
    destinationProvinciaId,
    shippingZones,
    shippingCompanies,
    globalSettings,
    allowGlobalFallbackWithoutAddress,
    couponFreeShipping: couponResult.freeShipping,
  });

  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  let taxes = 0;
  let total = 0;
  let discount = couponResult.discount;
  let totalTampered = false;

  if (rustEngine && typeof rustEngine.computeOrderTotalsRust === 'function') {
    const computed = rustEngine.computeOrderTotalsRust({
      subtotal,
      discount,
      shippingCost: shippingQuote.cost,
      taxRate: safeTaxRate,
      clientTotal,
    });
    taxes = computed.taxes;
    discount = computed.discount;
    total = computed.total;
    totalTampered = computed.totalTampered;
  } else {
    const clampedDiscountCents = Math.max(
      0,
      Math.min(toCents(discount), toCents(MAX_DISCOUNT_AMOUNT_DOP), subtotalCents)
    );
    const shippingCents = Math.max(0, toCents(shippingQuote.cost));
    const taxesCents = safeTaxRate > 0 ? Math.round(subtotalCents * safeTaxRate) : 0;
    const totalCents = Math.max(0, subtotalCents - clampedDiscountCents + shippingCents + taxesCents);
    discount = fromCents(clampedDiscountCents);
    taxes = fromCents(taxesCents);
    total = fromCents(totalCents);
    totalTampered =
      clientTotal != null &&
      Number.isFinite(Number(clientTotal)) &&
      Math.abs(toCents(clientTotal) - totalCents) > TAMPER_TOLERANCE_CENTS;
  }

  return {
    subtotal,
    offerSavings,
    discount,
    couponCode: couponResult.appliedCode,
    couponValid: couponResult.valid,
    couponError: couponResult.error,
    freeShippingFromCoupon: couponResult.freeShipping,
    shippingCost: shippingQuote.cost,
    shippingQuote,
    taxes,
    total,
    totalTampered,
  };
}

/**
 * Validación DGII (idéntica a rust-core/src/dgii.rs):
 * - RNC (9 dígitos): Mod-11 con pesos [7,9,8,6,5,4,3,2].
 * - Cédula (11 dígitos): Luhn Mod-10 con pesos [1,2,1,2,1,2,1,2,1,2].
 */
function validateDominicanTaxId(raw) {
  const digits = String(raw || '')
    .replace(/\D/g, '')
    .split('')
    .map((ch) => Number(ch));

  if (digits.length === 0 || digits.every((d) => d === 0)) {
    return { valid: false, kind: 'invalid', checksumVerified: false, digits: '' };
  }

  const digitsStr = digits.join('');
  if (digits.length === 9) {
    const weights = [7, 9, 8, 6, 5, 4, 3, 2];
    const sum = weights.reduce((acc, w, idx) => acc + digits[idx] * w, 0);
    const rem = sum % 11;
    const expected = rem === 0 ? 2 : rem === 1 ? 1 : 11 - rem;
    const ok = digits[8] === expected;
    return {
      valid: ok,
      kind: 'rnc',
      checksumVerified: ok,
      digits: digitsStr,
    };
  }

  if (digits.length === 11) {
    const weights = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2];
    const sum = weights.reduce((acc, w, idx) => {
      const prod = digits[idx] * w;
      return acc + (prod >= 10 ? Math.floor(prod / 10) + (prod % 10) : prod);
    }, 0);
    const expected = (10 - (sum % 10)) % 10;
    const ok = digits[10] === expected;
    return {
      valid: ok,
      kind: 'cedula',
      checksumVerified: ok,
      digits: digitsStr,
    };
  }

  return { valid: false, kind: 'invalid', checksumVerified: false, digits: digitsStr };
}

function fnv1a64Mod100M(str) {
  if (typeof BigInt === 'function') {
    let hash = 0xcbf29ce484222325n;
    const prime = 0x100000001b3n;
    const mask64 = 0xffffffffffffffffn;
    for (let i = 0; i < str.length; i += 1) {
      const code = str.charCodeAt(i);
      const bytes = code < 0x80 ? [code] : code < 0x800 ? [0xc0 | (code >> 6), 0x80 | (code & 0x3f)] : [code & 0xff];
      for (let b = 0; b < bytes.length; b += 1) {
        hash ^= BigInt(bytes[b]);
        hash = (hash * prime) & mask64;
      }
    }
    const num = Number(hash % 100000000n);
    return Math.max(1, num);
  }
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return Math.max(1, h % 100000000);
}

function deriveNcfCode(orderId, isB01 = false) {
  const str = String(orderId || '');
  const digits = str.replace(/[^0-9]/g, '');
  let tail;
  if (digits.length > 0) {
    tail = digits.slice(-8).padStart(8, '0');
  } else {
    tail = String(fnv1a64Mod100M(str)).padStart(8, '0');
  }
  return `${isB01 ? 'B01' : 'B02'}${tail}`;
}

function computeFiscalDocument(order = {}, { taxRate = DEFAULT_TAX_RATE, isB01 = false, buyerTaxId = '' } = {}) {
  const rawOrder = order && typeof order === 'object' ? order : {};
  const items = Array.isArray(rawOrder.items) ? rawOrder.items : [];
  let itemsCents = 0;
  for (const it of items) {
    if (!it) continue;
    const qty = Math.max(1, Math.floor(Number(it.quantity ?? it.qty ?? 1) || 1));
    itemsCents += Math.max(0, toCents(it.price)) * qty;
  }

  const subtotalVal =
    rawOrder.subtotal != null && Number.isFinite(Number(rawOrder.subtotal))
      ? Number(rawOrder.subtotal)
      : fromCents(itemsCents);
  const shippingVal = Number(rawOrder.shippingCost ?? rawOrder.shippingFee ?? 0) || 0;
  const discountVal = Number(rawOrder.discount ?? 0) || 0;
  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  const taxesVal =
    safeTaxRate === 0
      ? 0
      : rawOrder.taxes != null && Number.isFinite(Number(rawOrder.taxes))
        ? Number(rawOrder.taxes)
        : fromCents(Math.round(toCents(subtotalVal) * safeTaxRate));

  const computedTotalCents = Math.max(
    0,
    toCents(subtotalVal) - toCents(discountVal) + toCents(shippingVal) + toCents(taxesVal)
  );
  const totalVal =
    rawOrder.total != null && Number.isFinite(Number(rawOrder.total))
      ? Number(rawOrder.total)
      : rawOrder.amount != null && Number.isFinite(Number(rawOrder.amount))
        ? Number(rawOrder.amount)
        : fromCents(computedTotalCents);

  const rawId = String(rawOrder.id || rawOrder.orderNumber || 'SCH-00000001');
  const existingNcf = rawOrder.ncf ? String(rawOrder.ncf) : '';
  const tail = existingNcf.replace(/^[A-Z]\d{2}/i, '');
  const ncf =
    isB01 && tail.length === 8
      ? `B01${tail}`
      : existingNcf && !isB01
        ? existingNcf
        : deriveNcfCode(rawId, isB01);

  const statusLower = String(rawOrder.status || '').toLowerCase();
  const isPaid =
    rawOrder.paymentStatus === 'paid' ||
    ['delivered', 'entregado', 'completed', 'completado'].includes(statusLower);

  const payMethod = String(rawOrder.payMethod || rawOrder.paymentMethod || '').trim();
  const carrierName =
    rawOrder.carrier || rawOrder.shipping?.courier || 'Empresa registrada asignada';
  const taxIdValidation = buyerTaxId ? validateDominicanTaxId(buyerTaxId) : null;

  return {
    orderId: rawId,
    shortId: rawId.slice(0, 8).toUpperCase(),
    ncf,
    isB01,
    subtotal: fromCents(toCents(subtotalVal)),
    discount: fromCents(toCents(discountVal)),
    shippingCost: fromCents(toCents(shippingVal)),
    taxes: fromCents(toCents(taxesVal)),
    total: fromCents(toCents(totalVal)),
    isPaid,
    payMethod,
    carrierName,
    taxIdValidation,
  };
}

module.exports = {
  DEFAULT_TAX_RATE,
  MAX_DISCOUNT_PERCENT,
  MAX_DISCOUNT_AMOUNT_DOP,
  TAMPER_TOLERANCE_CENTS,
  toCents,
  fromCents,
  formatRD,
  normalizeText,
  resolveCanonicalProvinceKeys,
  zoneMatchesDestination,
  resolveUnitPrice,
  normalizeCouponRule,
  evaluateCoupon,
  resolveShippingQuote,
  computeOrderQuote,
  validateDominicanTaxId,
  deriveNcfCode,
  computeFiscalDocument,
};
