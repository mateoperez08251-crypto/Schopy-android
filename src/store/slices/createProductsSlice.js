import { supabase } from '../../config/supabaseConfig';
import { getAppCatalogService } from '../../adapters/supabaseCatalogAdapter';
import { DEFAULT_CATEGORIES } from '../../domain/catalog';

const PRODUCT_PAGE_SIZE = 24;

let _productsInFlight = null;
let _categoriesInFlight = null;

function mergeCatalogItems(existing, incoming) {
  const incomingList = Array.isArray(incoming) ? incoming : [];
  if (incomingList.length === 0) return existing;

  const incomingById = new Map(incomingList.map((item) => [String(item.id), item]));
  const updated = existing.map((item) => {
    const replacement = incomingById.get(String(item.id));
    if (replacement) {
      incomingById.delete(String(item.id));
      return replacement;
    }
    return item;
  });
  return [...updated, ...Array.from(incomingById.values())];
}

export const createProductsSlice = (set, get) => ({
  products: [],
  productsLoaded: false,
  productsPage: 0,
  hasMoreProducts: true,
  loadingMoreProducts: false,
  productsUnsub: null,

  categories: [...DEFAULT_CATEGORIES],
  rawCategories: [],
  categoriesLoaded: false,
  categoriesUnsub: null,

  fetchProductsPage: async (page = 0, { replace = false } = {}) => {
    if (_productsInFlight) return _productsInFlight;

    _productsInFlight = (async () => {
      try {
        const { items, hasMore } = await getAppCatalogService().fetchCatalogPage({
          page,
          limit: PRODUCT_PAGE_SIZE,
        });

        set((s) => {
          if (replace || page === 0) {
            return {
              products: items,
              productsLoaded: true,
              productsPage: 0,
              hasMoreProducts: hasMore,
              loadingMoreProducts: false,
            };
          }
          const existingIds = new Set(s.products.map((p) => p.id));
          const appended = items.filter((p) => !existingIds.has(p.id));
          return {
            products: [...s.products, ...appended],
            productsLoaded: true,
            productsPage: page,
            hasMoreProducts: hasMore,
            loadingMoreProducts: false,
          };
        });

        if (typeof get()._applyWishlist === 'function') {
          get()._applyWishlist();
        }
      } catch (err) {
        if (typeof __DEV__ !== 'undefined' && __DEV__) {
          console.warn('Error fetching products:', err?.message || err);
        }
        set({ productsLoaded: true, loadingMoreProducts: false });
      } finally {
        _productsInFlight = null;
      }
    })();

    return _productsInFlight;
  },

  loadMoreProducts: async () => {
    const { hasMoreProducts, loadingMoreProducts, productsPage, fetchProductsPage } = get();
    if (!hasMoreProducts || loadingMoreProducts) return;
    set({ loadingMoreProducts: true });
    await fetchProductsPage(productsPage + 1, { replace: false });
  },

  refreshProducts: async () => {
    await get().fetchProductsPage(0, { replace: true });
  },

  fetchProductById: async (productId) => {
    const product = await getAppCatalogService().fetchProductById(productId);
    if (!product) return null;

    set((s) => ({
      products: mergeCatalogItems(s.products, [product]),
    }));
    if (typeof get()._applyWishlist === 'function') {
      get()._applyWishlist();
    }
    return product;
  },

  searchCatalogRemote: async (options = {}) => {
    const localProducts = get().products || [];
    const result = await getAppCatalogService().searchCatalog({
      ...options,
      localProducts,
    });

    if (result.items.length > 0) {
      set((s) => ({
        products: mergeCatalogItems(s.products, result.items),
      }));
      if (typeof get()._applyWishlist === 'function') {
        get()._applyWishlist();
      }
    }
    return result;
  },

  fetchVendorProducts: async (vendorId, options = {}) => {
    const items = await getAppCatalogService().fetchVendorProducts(vendorId, options);
    if (items.length > 0) {
      set((s) => ({
        products: mergeCatalogItems(s.products, items),
      }));
      if (typeof get()._applyWishlist === 'function') {
        get()._applyWishlist();
      }
    }
    return items;
  },

  fetchCategories: async () => {
    if (_categoriesInFlight) return _categoriesInFlight;

    _categoriesInFlight = (async () => {
      try {
        const { rawCategories, categories } = await getAppCatalogService().fetchCategories();
        if (rawCategories.length > 0) {
          set({
            rawCategories,
            categories,
            categoriesLoaded: true,
          });
        } else {
          set({ categoriesLoaded: true });
        }
      } finally {
        _categoriesInFlight = null;
      }
    })();

    return _categoriesInFlight;
  },

  subscribeProducts: () => {
    Promise.allSettled([
      get().fetchProductsPage(0, { replace: true }),
      get().fetchCategories(),
    ]);

    if (!get().productsUnsub) {
      const channel = supabase
        .channel('public:products')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
          get().fetchProductsPage(0, { replace: true });
        })
        .subscribe();
      set({ productsUnsub: channel });
    }

    if (!get().categoriesUnsub) {
      const catChannel = supabase
        .channel('public:categories')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => {
          get().fetchCategories();
        })
        .subscribe();
      set({ categoriesUnsub: catChannel });
    }
  },

  unsubscribeProducts: () => {
    const u = get().productsUnsub;
    if (u) supabase.removeChannel(u);

    const uc = get().categoriesUnsub;
    if (uc) supabase.removeChannel(uc);

    set({ productsUnsub: null, categoriesUnsub: null });
  },
});
