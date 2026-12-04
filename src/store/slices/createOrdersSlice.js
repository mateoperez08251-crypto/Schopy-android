import { db, auth } from '../../config/firebaseConfig';
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  limit,
} from 'firebase/firestore';
import { createVerifiedOrderApi } from '../../middleware/apiMiddleware';
import { logSecurityEvent, SecurityEventType } from '../../middleware/security';

const ORDERS_PAGE_STEP = 20;

export const createOrdersSlice = (set, get) => ({
  orders: [],
  ordersLoading: false,
  ordersLimit: ORDERS_PAGE_STEP,
  hasMoreOrders: false,
  ordersUnsub: null,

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
            size: String(it.size || '').slice(0, 20),
            color: it.color ? String(it.color).slice(0, 40) : null,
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

  subscribeOrders: (customLimit = null) => {
    const { user, ordersUnsub, ordersLimit } = get();
    const fbUser = auth.currentUser;
    if (!user || !fbUser) return;
    if (ordersUnsub && !customLimit) return;
    if (ordersUnsub && customLimit) {
      ordersUnsub();
    }

    const activeLimit = customLimit || ordersLimit || ORDERS_PAGE_STEP;
    set({ ordersLoading: true });

    const q = query(
      collection(db, 'orders'),
      where('userId', '==', fbUser.uid),
      orderBy('createdAt', 'desc'),
      limit(activeLimit)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ...data,
            date:
              data.createdAt?.toDate()?.toLocaleDateString('es-ES', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }) || 'Procesando...',
          };
        });
        set({
          orders: items,
          ordersLoading: false,
          hasMoreOrders: items.length >= activeLimit,
        });
      },
      () => {
        set({ ordersLoading: false });
      }
    );

    set({ ordersUnsub: unsub });
  },

  loadMoreOrders: () => {
    const { hasMoreOrders, ordersLimit, subscribeOrders } = get();
    if (!hasMoreOrders) return;
    const nextLimit = (ordersLimit || ORDERS_PAGE_STEP) + ORDERS_PAGE_STEP;
    set({ ordersLimit: nextLimit });
    subscribeOrders(nextLimit);
  },

  unsubscribeOrders: () => {
    const { ordersUnsub } = get();
    if (ordersUnsub) {
      ordersUnsub();
    }
    set({ ordersUnsub: null, ordersLoading: false });
  },
});
