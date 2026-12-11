'use strict';

/**
 * Coordinador puro del módulo de catálogo, tiendas públicas y búsqueda
 * desacoplado de Supabase/red mediante `catalogPort`.
 */

const {
  DEFAULT_CATEGORIES,
  sanitizePostgrestSearchTerm,
  isProductPubliclyVisible,
  normalizeCatalogProduct,
  normalizePublicVendor,
  normalizeCategoryRow,
  filterAndRankCatalog,
} = require('../../functions/security/catalogCore');

const DEFAULT_VENDOR_TTL_MS = 5 * 60 * 1000;
const VALID_RESOURCE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function isValidId(id) {
  return typeof id === 'string' && VALID_RESOURCE_ID_RE.test(id);
}

function createCatalogService({
  catalogPort,
  optimizeImage = null,
  vendorCacheTtlMs = DEFAULT_VENDOR_TTL_MS,
  now = () => Date.now(),
} = {}) {
  const vendorCache = new Map();
  const vendorInFlight = new Map();
  const productCache = new Map();

  function getCachedVendor(vendorId) {
    const id = String(vendorId || '').trim();
    if (!isValidId(id)) return null;
    const entry = vendorCache.get(id);
    if (!entry) return null;
    if (entry.expiresAt <= now()) {
      vendorCache.delete(id);
      return null;
    }
    return entry.data;
  }

  function cacheVendors(rawList) {
    const exp = now() + Math.max(1000, vendorCacheTtlMs);
    const out = {};
    for (const raw of Array.isArray(rawList) ? rawList : []) {
      const normalized = normalizePublicVendor(raw);
      if (!normalized) continue;
      vendorCache.set(normalized.id, { data: normalized, expiresAt: exp });
      out[normalized.id] = normalized;
    }
    return out;
  }

  async function fetchVendorsBatch(vendorIds = []) {
    const uniqueIds = [
      ...new Set(
        (Array.isArray(vendorIds) ? vendorIds : [])
          .map((v) => String(v || '').trim())
          .filter((v) => isValidId(v))
      ),
    ].slice(0, 50);

    const result = {};
    const missing = [];

    for (const id of uniqueIds) {
      const cached = getCachedVendor(id);
      if (cached) {
        result[id] = cached;
      } else {
        missing.push(id);
      }
    }

    if (missing.length === 0 || !catalogPort?.fetchVendorsBatch) {
      return result;
    }

    const toQuery = [];
    const pendingPromises = [];
    const resolvers = new Map();

    for (const id of missing) {
      if (vendorInFlight.has(id)) {
        pendingPromises.push(
          vendorInFlight.get(id).then((v) => {
            if (v) result[id] = v;
          })
        );
      } else {
        toQuery.push(id);
        let resFn;
        const p = new Promise((resolve) => {
          resFn = resolve;
        });
        vendorInFlight.set(id, p);
        resolvers.set(id, resFn);
      }
    }

    if (toQuery.length > 0) {
      try {
        const fetched = await catalogPort.fetchVendorsBatch(toQuery);
        const mapped = cacheVendors(fetched);
        for (const id of toQuery) {
          const vendor = mapped[id] || null;
          if (vendor) result[id] = vendor;
          resolvers.get(id)?.(vendor);
          vendorInFlight.delete(id);
        }
      } catch {
        for (const id of toQuery) {
          resolvers.get(id)?.(null);
          vendorInFlight.delete(id);
        }
      }
    }

    if (pendingPromises.length > 0) {
      await Promise.all(pendingPromises);
    }

    return result;
  }

  async function fetchVendor(vendorId) {
    const id = String(vendorId || '').trim();
    if (!isValidId(id)) return null;
    const map = await fetchVendorsBatch([id]);
    return map[id] || null;
  }

  function normalizePublicProducts(rawRows) {
    const out = [];
    for (const row of Array.isArray(rawRows) ? rawRows : []) {
      if (!isProductPubliclyVisible(row)) continue;
      const prod = normalizeCatalogProduct(row, { optimizeImage });
      if (!prod || prod.id === undefined || prod.id === null) continue;
      productCache.set(String(prod.id), prod);
      out.push(prod);
    }
    return out;
  }

  async function fetchCatalogPage({ page = 0, limit = 24 } = {}) {
    const safePage = Math.max(0, Math.floor(Number(page) || 0));
    const safeLimit = Math.max(1, Math.min(60, Math.floor(Number(limit) || 24)));

    if (!catalogPort?.fetchProductsPage) {
      return { items: [], page: safePage, hasMore: false };
    }

    const res = await catalogPort.fetchProductsPage({ page: safePage, limit: safeLimit });
    const rawRows = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
    const items = normalizePublicProducts(rawRows);
    const hasMore =
      typeof res?.hasMore === 'boolean' ? res.hasMore : rawRows.length >= safeLimit;

    const uniqueVids = [...new Set(items.map((p) => p.vendorId).filter((v) => isValidId(String(v || ''))))].slice(0, 12);
    if (uniqueVids.length > 0) {
      fetchVendorsBatch(uniqueVids).catch(() => {});
    }

    return { items, page: safePage, hasMore };
  }

  async function searchCatalog({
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
    limit = 48,
    localProducts = [],
  } = {}) {
    const cleanQuery = sanitizePostgrestSearchTerm(query, 80);
    const hasCategory = Boolean(category && category !== 'Todo' && category !== 'Todas');
    const shouldQueryRemote =
      Boolean(catalogPort?.searchProducts) &&
      (cleanQuery.length >= 2 || Boolean(vendorId) || hasCategory || Boolean(onlyDeals));

    let remoteRows = [];
    if (shouldQueryRemote) {
      try {
        const res = await catalogPort.searchProducts({
          query: cleanQuery,
          category: hasCategory ? category : null,
          vendorId: vendorId || null,
          onlyDeals: Boolean(onlyDeals),
          limit: Math.max(1, Math.min(100, Math.floor(Number(limit) || 48))),
        });
        remoteRows = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
      } catch {
        remoteRows = [];
      }
    }

    const normalizedRemote = normalizePublicProducts(remoteRows);
    const byId = new Map();

    for (const p of normalizedRemote) {
      byId.set(String(p.id), p);
    }
    for (const rawLocal of Array.isArray(localProducts) ? localProducts : []) {
      if (!isProductPubliclyVisible(rawLocal)) continue;
      const key = String(rawLocal?.id ?? '');
      if (!key || byId.has(key)) continue;
      const normalized =
        typeof rawLocal.discountPct === 'number' && typeof rawLocal.createdAtMs === 'number'
          ? rawLocal
          : normalizeCatalogProduct(rawLocal, { optimizeImage });
      if (normalized) byId.set(key, normalized);
    }

    const merged = Array.from(byId.values());
    return filterAndRankCatalog(merged, {
      query,
      category,
      vendorId,
      priceRange,
      minPrice,
      maxPrice,
      minRating,
      onlyDeals,
      freeShipping,
      freeShippingThreshold,
      sort,
    });
  }

  async function fetchProductById(productId) {
    const id = String(productId || '').trim();
    if (!isValidId(id)) return null;

    const cached = productCache.get(id);
    if (cached && isProductPubliclyVisible(cached)) {
      return cached;
    }

    if (!catalogPort?.fetchProductById) return null;
    try {
      const raw = await catalogPort.fetchProductById(id);
      if (!raw || !isProductPubliclyVisible(raw)) return null;
      const prod = normalizeCatalogProduct(raw, { optimizeImage });
      if (!prod) return null;
      productCache.set(String(prod.id), prod);
      if (prod.vendorId) {
        fetchVendor(String(prod.vendorId)).catch(() => {});
      }
      return prod;
    } catch {
      return null;
    }
  }

  async function fetchVendorProducts(vendorId, { limit = 60 } = {}) {
    const id = String(vendorId || '').trim();
    if (!isValidId(id)) return [];
    if (!catalogPort?.fetchVendorProducts) {
      return Array.from(productCache.values()).filter(
        (p) => String(p.vendorId || '') === id && isProductPubliclyVisible(p)
      );
    }
    try {
      const rows = await catalogPort.fetchVendorProducts(id, {
        limit: Math.max(1, Math.min(100, Math.floor(Number(limit) || 60))),
      });
      return normalizePublicProducts(rows);
    } catch {
      return [];
    }
  }

  async function fetchCategories() {
    if (!catalogPort?.fetchCategories) {
      return { rawCategories: [], categories: [...DEFAULT_CATEGORIES] };
    }
    try {
      const rows = await catalogPort.fetchCategories();
      const rawCategories = (Array.isArray(rows) ? rows : [])
        .map(normalizeCategoryRow)
        .filter((c) => c && c.name);
      const names = rawCategories.map((c) => c.name);
      return {
        rawCategories,
        categories: names.length > 0 ? ['Todo', ...names] : [...DEFAULT_CATEGORIES],
      };
    } catch {
      return { rawCategories: [], categories: [...DEFAULT_CATEGORIES] };
    }
  }

  function clearCaches() {
    vendorCache.clear();
    vendorInFlight.clear();
    productCache.clear();
  }

  return {
    fetchCatalogPage,
    searchCatalog,
    fetchProductById,
    fetchVendorProducts,
    fetchCategories,
    getCachedVendor,
    fetchVendor,
    fetchVendorsBatch,
    clearCaches,
  };
}

module.exports = {
  DEFAULT_VENDOR_TTL_MS,
  createCatalogService,
};

