'use strict';

/**
 * Schopy — Módulo Profundo Puro de Catálogo Aprobado, Tiendas Públicas y Búsqueda.
 *
 * Cero E/S y cero dependencias exclusivas de Node/React Native para compartir las mismas reglas
 * entre la app móvil, Cloud Functions, RLS de Supabase y SchopyAdmin.
 */

const PUBLIC_PRODUCT_STATUSES = ['approved', 'aprobado', 'active', 'activo'];

const PUBLIC_VENDOR_COLUMNS =
  'id, store_name, logo_url, banner_url, rating, is_top_store, verified, city, description';

const DEFAULT_CATEGORIES = ['Todo', 'Electrónica', 'Hogar', 'Moda', 'Belleza', 'Juguetes'];

const PRICE_RANGES = [
  { id: 'any', label: 'Cualquier precio', min: 0, max: Infinity },
  { id: 'under500', label: 'Hasta RD$ 500', min: 0, max: 500 },
  { id: '500_1500', label: 'RD$ 500 – 1,500', min: 500, max: 1500 },
  { id: '1500_5000', label: 'RD$ 1,500 – 5,000', min: 1500, max: 5000 },
  { id: 'over5000', label: 'Más de RD$ 5,000', min: 5000, max: Infinity },
];

const PUBLIC_STATUS_POSTGREST_OR =
  '(status.is.null,status.eq.approved,status.eq.aprobado,status.eq.active,status.eq.activo)';

const SAFE_URL_RE = /^https:\/\/.+/i;

const SPANISH_CHAR_MAP = {
  á: 'a',
  à: 'a',
  ä: 'a',
  â: 'a',
  é: 'e',
  è: 'e',
  ë: 'e',
  ê: 'e',
  í: 'i',
  ì: 'i',
  ï: 'i',
  î: 'i',
  ó: 'o',
  ò: 'o',
  ö: 'o',
  ô: 'o',
  ú: 'u',
  ù: 'u',
  ü: 'u',
  û: 'u',
  ñ: 'n',
};

function sanitizePlainText(raw, maxLen = 150) {
  let clean = String(raw ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ');
  let prev;
  do {
    prev = clean;
    clean = clean.replace(/<[^>]*>/g, '');
  } while (clean !== prev);
  return clean.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function safeHttpsUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return SAFE_URL_RE.test(trimmed) ? trimmed : '';
}

function sanitizePostgrestSearchTerm(raw, maxLen = 80) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[(),*%\[\]\\{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isProductPubliclyVisible(product) {
  if (!product || typeof product !== 'object') return false;
  const rawStatus = product.status;
  if (rawStatus === null || rawStatus === undefined) return true;
  const key = String(rawStatus).trim().toLowerCase();
  if (!key) return true;
  return PUBLIC_PRODUCT_STATUSES.includes(key);
}

function parseTimestampMs(raw) {
  if (raw === null || raw === undefined || raw === '') return 0;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  }
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  if (typeof raw === 'object') {
    if (typeof raw.toMillis === 'function') {
      const ms = raw.toMillis();
      return Number.isFinite(ms) && ms > 0 ? ms : 0;
    }
    const secs = raw.seconds ?? raw._seconds;
    if (typeof secs === 'number' && Number.isFinite(secs) && secs > 0) {
      return secs * 1000;
    }
  }
  return 0;
}

function computeEffectiveDiscount(price, originalPrice) {
  const p = Number(price || 0);
  const o = Number(originalPrice || 0);
  if (!Number.isFinite(p) || !Number.isFinite(o) || p < 0 || o <= 0 || o <= p) {
    return { discountPct: 0, savings: 0 };
  }
  const pct = Math.max(1, Math.min(99, Math.round(100 - (p * 100) / o)));
  return {
    discountPct: pct,
    savings: +(o - p).toFixed(2),
  };
}

function normalizeCatalogProduct(raw, { optimizeImage } = {}) {
  if (!raw || typeof raw !== 'object') return null;

  const firstArrayImg = Array.isArray(raw.images)
    ? raw.images.find((u) => safeHttpsUrl(u))
    : '';
  const rawImg =
    safeHttpsUrl(raw.image_url) ||
    safeHttpsUrl(raw.imageUrl) ||
    safeHttpsUrl(raw.image) ||
    safeHttpsUrl(firstArrayImg);
  const imgUrl =
    rawImg && typeof optimizeImage === 'function'
      ? optimizeImage(rawImg, { width: 600, quality: 80 })
      : rawImg;

  const originalNum = raw.original_price ?? raw.originalPrice;
  const originalPrice =
    originalNum !== null && originalNum !== undefined && Number.isFinite(Number(originalNum)) && Number(originalNum) > 0
      ? Number(originalNum)
      : undefined;

  const saleNum = raw.sale_price ?? raw.salePrice;
  const salePrice =
    saleNum !== null && saleNum !== undefined && Number.isFinite(Number(saleNum)) && Number(saleNum) >= 0
      ? Number(saleNum)
      : undefined;

  const priceCandidate = salePrice !== undefined ? salePrice : Number(raw.price ?? 0);
  const price = Number.isFinite(priceCandidate) && priceCandidate >= 0 ? priceCandidate : 0;
  const { discountPct, savings } = computeEffectiveDiscount(price, originalPrice);

  const ratingNum = raw.rating !== null && raw.rating !== undefined && raw.rating !== ''
    ? Number(raw.rating)
    : NaN;
  const rating = Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum : null;

  const createdAt = raw.created_at ?? raw.createdAt ?? null;
  const createdAtMs =
    Number.isFinite(raw.createdAtMs) && raw.createdAtMs > 0
      ? raw.createdAtMs
      : parseTimestampMs(createdAt);

  const sold = Math.max(0, Number(raw.sold || 0) || 0);
  const titleText = sanitizePlainText(raw.title || raw.name || '', 150);

  return {
    ...raw,
    id: raw.id,
    title: titleText,
    name: titleText,
    description: sanitizePlainText(raw.description || '', 1200),
    brand: sanitizePlainText(raw.brand || '', 80),
    originalPrice,
    salePrice,
    price,
    discountPct,
    discount: discountPct,
    savings,
    stock: raw.stock,
    minimumStock: raw.minimum_stock ?? raw.minimumStock,
    category: sanitizePlainText(raw.category || '', 80),
    vendorId: raw.vendor_id ?? raw.vendorId ?? null,
    status: raw.status ?? null,
    isPublic: isProductPubliclyVisible(raw),
    freeShipping: Boolean(raw.free_shipping ?? raw.freeShipping),
    rating,
    sold,
    imageUrl: imgUrl,
    image: imgUrl,
    images: raw.images,
    kitImages: raw.kit_images ?? raw.kitImages,
    colores: raw.colores,
    dimensiones: raw.dimensiones,
    detalles: raw.detalles,
    specs: raw.specs,
    variants: raw.variants,
    flashDeal: Boolean(raw.flash_deal ?? raw.flashDeal),
    lastDay: Boolean(raw.last_day ?? raw.lastDay),
    isTopStore: Boolean(raw.is_top_store ?? raw.isTopStore),
    sku: raw.sku,
    location: raw.location,
    inspectionStatus: raw.inspection_status ?? raw.inspectionStatus,
    createdAt,
    createdAtMs,
  };
}

function normalizePublicVendor(raw) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  const storeName = sanitizePlainText(raw.store_name || raw.storeName || raw.name || '', 100);
  const logoUrl = safeHttpsUrl(raw.logo_url || raw.logoUrl || '');
  const bannerUrl = safeHttpsUrl(raw.banner_url || raw.bannerUrl || '');
  const ratingNum = raw.rating !== null && raw.rating !== undefined && raw.rating !== ''
    ? Number(raw.rating)
    : NaN;

  return {
    id: String(raw.id),
    store_name: storeName,
    name: storeName,
    logo_url: logoUrl,
    logoUrl,
    banner_url: bannerUrl,
    bannerUrl,
    rating: Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum : null,
    is_top_store: Boolean(raw.is_top_store ?? raw.isTopStore),
    isTopStore: Boolean(raw.is_top_store ?? raw.isTopStore),
    verified: Boolean(raw.verified),
    city: sanitizePlainText(raw.city || '', 80),
    description: sanitizePlainText(raw.description || '', 240),
  };
}

function normalizeCategoryRow(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    ...raw,
    name: sanitizePlainText(raw.name || '', 80),
    imageUrl: safeHttpsUrl(raw.image_url || raw.imageUrl || ''),
    orderIndex: Number(raw.order_index ?? raw.orderIndex ?? 0) || 0,
    createdAt: raw.created_at ?? raw.createdAt ?? null,
  };
}

function foldSpanish(input) {
  const str = String(input ?? '');
  let out = '';
  let prevSpace = true;

  for (let i = 0; i < str.length; i++) {
    const rawCh = str[i].toLowerCase();
    let mapped = null;
    if ((rawCh >= 'a' && rawCh <= 'z') || (rawCh >= '0' && rawCh <= '9')) {
      mapped = rawCh;
    } else if (SPANISH_CHAR_MAP[rawCh]) {
      mapped = SPANISH_CHAR_MAP[rawCh];
    }

    if (mapped !== null) {
      out += mapped;
      prevSpace = false;
    } else if (!prevSpace) {
      out += ' ';
      prevSpace = true;
    }
  }

  if (out.endsWith(' ')) {
    out = out.slice(0, -1);
  }
  return out;
}

function bigrams(str) {
  if (str.length < 2) return [];
  const raw = [];
  for (let i = 0; i < str.length - 1; i++) {
    raw.push(str.slice(i, i + 2));
  }
  raw.sort();
  const deduped = [];
  for (let i = 0; i < raw.length; i++) {
    if (i === 0 || raw[i] !== raw[i - 1]) {
      deduped.push(raw[i]);
    }
  }
  return deduped;
}

function bigramDiceScore(q, target) {
  if (q.length < 3 || target.length < 3) return 0;
  const qb = bigrams(q);
  const tb = bigrams(target);
  if (qb.length === 0 || tb.length === 0) return 0;

  let i = 0;
  let j = 0;
  let matches = 0;
  while (i < qb.length && j < tb.length) {
    if (qb[i] === tb[j]) {
      matches++;
      i++;
      j++;
    } else if (qb[i] < tb[j]) {
      i++;
    } else {
      j++;
    }
  }

  return Math.floor((matches * 2 * 700) / (qb.length + tb.length));
}

function scoreProductRelevance(query, product) {
  const sold = Math.max(0, Math.floor(Number(product?.sold || 0) || 0));
  const discountPct = Math.max(
    0,
    Math.floor(Number(product?.discountPct ?? product?.discount ?? 0) || 0)
  );
  const q = foldSpanish(query);
  if (!q) {
    return 100 + Math.min(sold, 500) + Math.min(discountPct, 90) * 2;
  }

  const t = foldSpanish(product?.name || product?.title || '');
  const c = foldSpanish(product?.category || '');
  const b = foldSpanish(product?.brand || '');

  let score = 0;
  if (t === q) {
    score += 3000;
  } else if (t.startsWith(q)) {
    score += 1800;
  } else if (t.includes(q)) {
    score += 1200;
  }

  const titleWords = t.split(' ').filter(Boolean);
  const queryTokens = q.split(' ').filter(Boolean);
  for (let i = 0; i < queryTokens.length; i++) {
    const tok = queryTokens[i];
    if (titleWords.includes(tok)) {
      score += 500;
    } else if (titleWords.some((w) => w.startsWith(tok))) {
      score += 300;
    } else if (t.includes(tok)) {
      score += 180;
    } else if (c.includes(tok) || b.includes(tok)) {
      score += 350;
    }
  }

  const diceTitle = bigramDiceScore(q, t);
  const diceCat = Math.floor(bigramDiceScore(q, c) / 2);
  score += Math.max(diceTitle, diceCat);

  if (score < 140) return 0;
  return score + Math.floor(Math.min(sold, 1000) / 4) + Math.min(discountPct, 80) * 2;
}

function sortProductList(list, sort, hasQuery) {
  const arr = [...list];
  switch (sort) {
    case 'price_asc':
      arr.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
      break;
    case 'price_desc':
      arr.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
      break;
    case 'newest':
      arr.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      break;
    case 'discount':
      arr.sort((a, b) => (b.discountPct || 0) - (a.discountPct || 0));
      break;
    case 'best_seller':
    case 'popular':
      arr.sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0));
      break;
    case 'worst_seller':
      arr.sort((a, b) => Number(a.sold || 0) - Number(b.sold || 0));
      break;
    case 'rating':
      arr.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
      break;
    case 'relevance':
    default:
      if (hasQuery) {
        arr.sort((a, b) => (b._searchScore || 0) - (a._searchScore || 0));
      }
      break;
  }
  return arr;
}

function filterAndRankCatalog(products, options = {}) {
  const source = Array.isArray(products) ? products : [];
  const {
    query = '',
    category = 'Todo',
    vendorId = null,
    priceRange = 'any',
    minPrice = null,
    maxPrice = null,
    minRating = 0,
    onlyDeals = false,
    freeShipping = false,
    freeShippingThreshold = null,
    sort = 'relevance',
    includeUnapproved = false,
  } = options;

  const foldedCat = foldSpanish(category);
  const filterByCat = foldedCat && foldedCat !== 'todo' && foldedCat !== 'todas';
  const range = PRICE_RANGES.find((r) => r.id === priceRange);
  const parsedMinPrice = minPrice !== null && minPrice !== undefined ? Number(minPrice) : null;
  const parsedMaxPrice = maxPrice !== null && maxPrice !== undefined ? Number(maxPrice) : null;
  const parsedMinRating = minRating && minRating !== 'any' ? Number(minRating) : 0;
  const threshold = Number(freeShippingThreshold);

  const normalized = [];
  for (let i = 0; i < source.length; i++) {
    const raw = source[i];
    if (!raw || typeof raw !== 'object') continue;
    if (!includeUnapproved && !isProductPubliclyVisible(raw)) continue;

    const p =
      typeof raw.discountPct === 'number' && typeof raw.createdAtMs === 'number'
        ? raw
        : normalizeCatalogProduct(raw);
    if (!p) continue;

    if (vendorId) {
      const pVid = p.vendorId ?? p.vendor_id ?? p.sellerId;
      if (String(pVid || '') !== String(vendorId)) continue;
    }

    if (filterByCat && foldSpanish(p.category || '') !== foldedCat) continue;

    const price = Number(p.price || 0);
    if (range && range.id !== 'any' && (price < range.min || price > range.max)) continue;
    if (parsedMinPrice !== null && Number.isFinite(parsedMinPrice) && price < parsedMinPrice) continue;
    if (parsedMaxPrice !== null && Number.isFinite(parsedMaxPrice) && price > parsedMaxPrice) continue;

    if (parsedMinRating > 0 && Number(p.rating || 0) < parsedMinRating) continue;
    if (onlyDeals && !(p.discountPct > 0)) continue;

    if (freeShipping) {
      const qualifies =
        p.freeShipping === true || (Number.isFinite(threshold) && threshold > 0 && price >= threshold);
      if (!qualifies) continue;
    }

    normalized.push(p);
  }

  const foldedQuery = foldSpanish(query);
  if (!foldedQuery) {
    const items = sortProductList(normalized, sort, false);
    return { items, exact: items, similar: [] };
  }

  const queryTokens = foldedQuery.split(' ').filter((t) => t.length >= 2);
  const exactRaw = [];
  const similarRaw = [];

  for (let i = 0; i < normalized.length; i++) {
    const p = normalized[i];
    const score = scoreProductRelevance(foldedQuery, p);
    if (score >= 140) {
      exactRaw.push({ ...p, _searchScore: score });
      continue;
    }

    const foldedDesc = foldSpanish(p.description || '');
    const foldedProdCat = foldSpanish(p.category || '');
    const matchesSimilar =
      foldedDesc.includes(foldedQuery) ||
      foldedProdCat.includes(foldedQuery) ||
      queryTokens.some((tok) => foldedDesc.includes(tok) || foldedProdCat.includes(tok));

    if (matchesSimilar) {
      similarRaw.push({ ...p, _searchScore: 0 });
    }
  }

  const exact = sortProductList(exactRaw, sort, true);
  const similar = sortProductList(similarRaw, sort, false);
  return {
    items: [...exact, ...similar],
    exact,
    similar,
  };
}

module.exports = {
  PUBLIC_PRODUCT_STATUSES,
  PUBLIC_VENDOR_COLUMNS,
  DEFAULT_CATEGORIES,
  PRICE_RANGES,
  PUBLIC_STATUS_POSTGREST_OR,
  sanitizePlainText,
  safeHttpsUrl,
  sanitizePostgrestSearchTerm,
  isProductPubliclyVisible,
  parseTimestampMs,
  computeEffectiveDiscount,
  normalizeCatalogProduct,
  normalizePublicVendor,
  normalizeCategoryRow,
  foldSpanish,
  bigramDiceScore,
  scoreProductRelevance,
  filterAndRankCatalog,
};
