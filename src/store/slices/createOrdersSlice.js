import { auth } from '../../config/firebaseConfig';
import { createVerifiedOrderApi } from '../../middleware/apiMiddleware';
import { logSecurityEvent, SecurityEventType } from '../../middleware/security';
import { getAppSessionCoordinator } from '../../adapters/firebaseSessionAdapter';

const ORDERS_PAGE_STEP = 20;

export const createOrdersSlice = (set, get) => ({
  orders: [],
  ordersLoading: false,
  ordersLimit: ORDERS_PAGE_STEP,
  hasMoreOrders: false,

  // Crea el pedido exclusivamente vía Cloud Function con verificación de precios y pago en servidor
  placeOrder: async (orderData) => {
    const { user, checkRateLimit } = get();
    const fbUser = auth.currentUser;

    if (!user || !fbUser) {
      return { ok: false, error: 'Debes iniciar sesión para comprar.' };
    }

    const isAllowed = checkRateLimit('place_order', 3, 60000);
    if (!isAllowed) {
      return {
        ok: false,
        error: 'Has superado el límite de intentos. Espera un momento por favor.',
      };
    }

    try {
      const d = orderData || {};
      const safeItems = Array.isArray(d.items)
        ? d.items.map((it) => ({
          id: String(it.id || '').slice(0, 128),
          price: Number(it.price) || 0,
          quantity: Math.max(1, Math.min(99, Math.floor(Number(it.quantity) || 1))),
          size: String(it.size || '').slice(0, 80),
          color: it.color ? String(it.color).slice(0, 60) : null,
          ...(it.dimensions && typeof it.dimensions === 'object'
            ? { dimensions: it.dimensions }
            : {}),
        }))
        : [];

      const safeShipping = {
        address: String(d.shipping?.address || '').slice(0, 300),
        city: String(d.shipping?.city || '').slice(0, 100),
        provinciaId:
          d.shipping?.provinciaId != null ? Number(d.shipping.provinciaId) : null,
        provincia: String(d.shipping?.provincia || '').slice(0, 100),
        lat: typeof d.shipping?.lat === 'number' ? d.shipping.lat : null,
        lng: typeof d.shipping?.lng === 'number' ? d.shipping.lng : null,
        label: String(d.shipping?.label || '').slice(0, 100),
        country: 'DO',
      };

      const idToken = await fbUser.getIdToken(true);
      const res = await createVerifiedOrderApi(idToken, {
        items: safeItems,
        couponCode: d.couponCode || '',
        payMethod: ['card', 'cash', 'transfer'].includes(d.payMethod)
          ? d.payMethod
          : 'card',
        shipping: safeShipping,
        clientTotal: Number(d.total) || 0,
      });

      if (!res.ok || !res.data?.id) {
        return {
          ok: false,
          error: res.error || 'No se pudo verificar y crear el pedido.',
        };
      }

      const verifiedOrder = res.data.verifiedOrder || {};
      if (
        d.total != null &&
        verifiedOrder.total != null &&
        Math.abs(Number(d.total) - Number(verifiedOrder.total)) > 0.05
      ) {
        logSecurityEvent(SecurityEventType.PRICE_MISMATCH, {
          clientTotal: d.total,
          serverTotal: verifiedOrder.total,
        });
      }

      return { ok: true, id: res.data.id, order: verifiedOrder };
    } catch {
      return { ok: false, error: 'No se pudo procesar el pedido.' };
    }
  },

  loadMoreOrders: () => {
    const { hasMoreOrders, ordersLimit } = get();
    if (!hasMoreOrders) return;
    const nextLimit = (ordersLimit || ORDERS_PAGE_STEP) + ORDERS_PAGE_STEP;
    getAppSessionCoordinator().setOrdersLimit(nextLimit);
  },
});
