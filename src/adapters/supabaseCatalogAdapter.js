import { supabase } from '../config/supabaseConfig';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { isValidResourceId } from '../utils/validators';
import {
  PUBLIC_STATUS_POSTGREST_OR,
  PUBLIC_VENDOR_COLUMNS,
  sanitizePostgrestSearchTerm,
} from '../domain/catalog';
import { createCatalogService } from '../domain/catalogServiceCore';

function buildSearchOrClause(cleanQuery) {
  const tokens = cleanQuery
    .split(/\s+/)
    .map((t) => sanitizePostgrestSearchTerm(t, 40))
    .filter((t) => t.length >= 2)
    .slice(0, 3);

  const clauses = [];
  for (const tok of tokens) {
    clauses.push(
      `title.ilike.*${tok}*`,
      `description.ilike.*${tok}*`,
      `category.ilike.*${tok}*`,
      `brand.ilike.*${tok}*`
    );
  }
  return clauses.join(',');
}

export function createSupabaseCatalogAdapter({ client = supabase } = {}) {
  return {
    async fetchProductsPage({ page = 0, limit = 24 } = {}) {
      const from = Math.max(0, page) * limit;
      const to = from + limit - 1;
      const { data, error } = await client
        .from('products')
        .select('*')
        .or(PUBLIC_STATUS_POSTGREST_OR)
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) {
        if (typeof __DEV__ !== 'undefined' && __DEV__) {
          console.warn('Error fetching products:', error?.message || error);
        }
        return { items: [], hasMore: false };
      }
      const items = Array.isArray(data) ? data : [];
      return {
        items,
        hasMore: items.length === limit,
      };
    },

    async searchProducts({
      query = '',
      category = null,
      vendorId = null,
      onlyDeals = false,
      limit = 48,
    } = {}) {
      let q = client
        .from('products')
        .select('*')
        .or(PUBLIC_STATUS_POSTGREST_OR);

      if (vendorId && isValidResourceId(String(vendorId))) {
        q = q.eq('vendor_id', String(vendorId));
      }
      if (category && category !== 'Todo' && category !== 'Todas') {
        q = q.eq('category', String(category));
      }
      if (onlyDeals) {
        q = q.not('original_price', 'is', null);
      }

      const cleanQuery = sanitizePostgrestSearchTerm(query, 80);
      if (cleanQuery) {
        const orClause = buildSearchOrClause(cleanQuery);
        if (orClause) {
          q = q.or(orClause);
        }
      }

      const { data, error } = await q
        .order('created_at', { ascending: false })
        .limit(Math.max(1, Math.min(100, limit)));

      if (error || !Array.isArray(data)) {
        return [];
      }
      return data;
    },

    async fetchProductById(productId) {
      const id = String(productId || '').trim();
      if (!isValidResourceId(id)) return null;

      const { data, error } = await client
        .from('products')
        .select('*')
        .eq('id', id)
        .or(PUBLIC_STATUS_POSTGREST_OR)
        .maybeSingle();

      if (error || !data) return null;
      return data;
    },

    async fetchVendorProducts(vendorId, { limit = 60 } = {}) {
      const id = String(vendorId || '').trim();
      if (!isValidResourceId(id)) return [];

      const { data, error } = await client
        .from('products')
        .select('*')
        .eq('vendor_id', id)
        .or(PUBLIC_STATUS_POSTGREST_OR)
        .order('created_at', { ascending: false })
        .limit(Math.max(1, Math.min(100, limit)));

      if (error || !Array.isArray(data)) return [];
      return data;
    },

    async fetchCategories() {
      const { data, error } = await client
        .from('categories')
        .select('*')
        .order('order_index', { ascending: true });

      if (error || !Array.isArray(data)) return [];
      return data;
    },

    async fetchVendorsBatch(vendorIds = []) {
      const validIds = [
        ...new Set(
          (Array.isArray(vendorIds) ? vendorIds : [])
            .map((v) => String(v || '').trim())
            .filter((v) => isValidResourceId(v))
        ),
      ].slice(0, 50);

      if (validIds.length === 0) return [];

      const { data, error } = await client
        .from('public_vendors')
        .select(PUBLIC_VENDOR_COLUMNS)
        .in('id', validIds);

      if (error || !Array.isArray(data)) return [];
      return data;
    },
  };
}

let _singletonService = null;

export function getAppCatalogService() {
  if (!_singletonService) {
    _singletonService = createCatalogService({
      catalogPort: createSupabaseCatalogAdapter(),
      optimizeImage: optimizeImageUrl,
    });
  }
  return _singletonService;
}

