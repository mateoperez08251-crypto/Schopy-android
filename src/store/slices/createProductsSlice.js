import { supabase } from '../../config/supabaseConfig';
import { sanitizeText } from '../../utils/validators';
import { optimizeImageUrl } from '../../utils/imageOptimizer';

const SAFE_URL_RE = /^https:\/\/.+/i;
const safeUrl = (u) => (typeof u === 'string' && SAFE_URL_RE.test(u.trim()) ? u.trim() : '');
const PRODUCT_PAGE_SIZE = 24;

let _productsInFlight = null;
let _categoriesInFlight = null;

function mapSupabaseProduct(p) {
  const firstArrayImg = Array.isArray(p.images) ? p.images.find((u) => safeUrl(u)) : '';
  const rawImg = safeUrl(p.image_url || p.image || firstArrayImg || '');
  const imgUrl = rawImg ? optimizeImageUrl(rawImg, { width: 600, quality: 80 }) : '';
  return {
    id: p.id,
    ...p,
    title: p.title,
    description: p.description,
    originalPrice: p.original_price ? Number(p.original_price) : undefined,
    salePrice: p.sale_price ? Number(p.sale_price) : undefined,
    price: Number(p.sale_price ?? p.price ?? 0),
    stock: p.stock,
    minimumStock: p.minimum_stock,
    category: p.category,
    vendorId: p.vendor_id,
    status: p.status,
    imageUrl: imgUrl,
    image: imgUrl,
    images: p.images,
    kitImages: p.kit_images,
    colores: p.colores,
    dimensiones: p.dimensiones,
    detalles: p.detalles,
    specs: p.specs,
    variants: p.variants,
    flashDeal: p.flash_deal,
    lastDay: p.last_day,
    isTopStore: p.is_top_store,
    sku: p.sku,
    location: p.location,
    inspectionStatus: p.inspection_status,
    createdAt: p.created_at,
    name: sanitizeText(p.title || p.name || '', 150),
  };
}

export const createProductsSlice = (set, get) => ({
  products: [],
  productsLoaded: false,
  productsPage: 0,
  hasMoreProducts: true,
  loadingMoreProducts: false,
  productsUnsub: null,

  categories: ['Todo', 'Electrónica', 'Hogar', 'Moda', 'Belleza', 'Juguetes'],
  rawCategories: [],
  categoriesLoaded: false,
  categoriesUnsub: null,

  fetchProductsPage: async (page = 0, { replace = false } = {}) => {
    if (_productsInFlight) return _productsInFlight;

    const from = Math.max(0, page) * PRODUCT_PAGE_SIZE;
    const to = from + PRODUCT_PAGE_SIZE - 1;

    _productsInFlight = (async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false })
          .range(from, to);

        if (error) {
          if (typeof __DEV__ !== 'undefined' && __DEV__) {
            console.warn('Error fetching products:', error?.message || error);
          }
          set({ productsLoaded: true, loadingMoreProducts: false });
          return;
        }

        const items = Array.isArray(data) ? data.map(mapSupabaseProduct) : [];
        const hasMore = items.length === PRODUCT_PAGE_SIZE;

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

  fetchCategories: async () => {
    if (_categoriesInFlight) return _categoriesInFlight;

    _categoriesInFlight = (async () => {
      try {
        const { data, error } = await supabase
          .from('categories')
          .select('*')
          .order('order_index', { ascending: true });
        if (!error && data) {
          const items = data.map((c) => ({
            ...c,
            imageUrl: c.image_url,
            orderIndex: c.order_index,
            createdAt: c.created_at,
          }));

          if (items.length > 0) {
            const parentCategories = items.map((c) => c.name);
            set({
              rawCategories: items,
              categories: ['Todo', ...parentCategories],
              categoriesLoaded: true,
            });
          } else {
            set({ categoriesLoaded: true });
          }
        }
      } finally {
        _categoriesInFlight = null;
      }
    })();

    return _categoriesInFlight;
  },

  subscribeProducts: () => {
    // Lanzar carga inicial de catálogo y categorías en paralelo con deduplicación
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
