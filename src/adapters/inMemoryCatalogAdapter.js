'use strict';

const {
  isProductPubliclyVisible,
  foldSpanish,
  computeEffectiveDiscount,
  scoreProductRelevance,
} = require('../../functions/security/catalogCore');

function createInMemoryCatalogAdapter({
  products = [],
  vendors = [],
  categories = [],
} = {}) {
  const stats = {
    fetchProductsPageCalls: 0,
    searchProductsCalls: 0,
    fetchProductByIdCalls: 0,
    fetchVendorProductsCalls: 0,
    fetchCategoriesCalls: 0,
    fetchVendorsBatchCalls: 0,
  };

  return {
    stats,

    async fetchProductsPage({ page = 0, limit = 24 } = {}) {
      stats.fetchProductsPageCalls++;
      const publicRows = products.filter(isProductPubliclyVisible);
      const from = page * limit;
      const items = publicRows.slice(from, from + limit);
      return {
        items,
        hasMore: from + items.length < publicRows.length,
      };
    },

    async searchProducts({ query = '', category = null, vendorId = null, onlyDeals = false, limit = 48 } = {}) {
      stats.searchProductsCalls++;
      const foldedCat = foldSpanish(category);
      const foldedQ = foldSpanish(query);
      return products
        .filter((p) => {
          if (!isProductPubliclyVisible(p)) return false;
          if (vendorId && String(p.vendor_id ?? p.vendorId ?? '') !== String(vendorId)) return false;
          if (foldedCat && foldedCat !== 'todo' && foldedCat !== 'todas') {
            if (foldSpanish(p.category || '') !== foldedCat) return false;
          }
          if (onlyDeals) {
            const sale = p.sale_price ?? p.salePrice ?? p.price;
            const orig = p.original_price ?? p.originalPrice;
            if (computeEffectiveDiscount(sale, orig).discountPct <= 0) return false;
          }
          if (foldedQ) {
            const title = p.title || p.name || '';
            const desc = foldSpanish(p.description || '');
            const cat = foldSpanish(p.category || '');
            const score = scoreProductRelevance(foldedQ, {
              name: title,
              category: p.category,
              brand: p.brand,
              sold: p.sold,
              discountPct: computeEffectiveDiscount(p.sale_price ?? p.price, p.original_price ?? p.originalPrice).discountPct,
            });
            return score >= 140 || desc.includes(foldedQ) || cat.includes(foldedQ);
          }
          return true;
        })
        .slice(0, limit);
    },

    async fetchProductById(productId) {
      stats.fetchProductByIdCalls++;
      const row = products.find((p) => String(p.id) === String(productId)) || null;
      if (!row || !isProductPubliclyVisible(row)) return null;
      return row;
    },

    async fetchVendorProducts(vendorId, { limit = 60 } = {}) {
      stats.fetchVendorProductsCalls++;
      return products
        .filter(
          (p) =>
            isProductPubliclyVisible(p) &&
            String(p.vendor_id ?? p.vendorId ?? '') === String(vendorId)
        )
        .slice(0, limit);
    },

    async fetchCategories() {
      stats.fetchCategoriesCalls++;
      return [...categories].sort(
        (a, b) => Number(a.order_index ?? a.orderIndex ?? 0) - Number(b.order_index ?? b.orderIndex ?? 0)
      );
    },

    async fetchVendorsBatch(vendorIds = []) {
      stats.fetchVendorsBatchCalls++;
      const wanted = new Set(vendorIds.map((v) => String(v)));
      return vendors.filter((v) => wanted.has(String(v.id)));
    },
  };
}

module.exports = {
  createInMemoryCatalogAdapter,
};

