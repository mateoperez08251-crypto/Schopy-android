import { validateDiscountCode } from '../../utils/validators';
import { db, auth } from '../../config/firebaseConfig';
import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';

const MAX_DISCOUNT_PERCENT = 0.5;
const MAX_DISCOUNT_AMOUNT_DOP = 5_000;

const VALID_DISCOUNTS = {
  SAVE10: { percent: 0.1 },
};

// ─────────────────────────────────────────────────────────────
//  Sincronización Firestore  ←→  Zustand
//  Colección: carts/{userId}
//  El mismo doc que lee SchopyWeb → carrito compartido en tiempo real
//  NOTA: Solo sincroniza si el usuario está autenticado en Firebase Auth
// ─────────────────────────────────────────────────────────────

let _firestoreUnsub = null; // listener activo

/** Verifica si el usuario está autenticado en Firebase */
function isFirebaseAuthenticated() {
  return !!auth?.currentUser;
}

/** Escribe el carrito en Firestore (silencioso si falla o no auth) */
async function persistToFirestore(userId, cartItems) {
  if (!userId || !db || !isFirebaseAuthenticated()) return;
  try {
    await setDoc(doc(db, 'carts', userId), {
      items:     cartItems,
      sessionId: userId,
      platform:  'app',
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (err) {
    // Silenciar: el carrito local sigue funcionando sin Firestore
  }
}

/** Escucha el carrito en tiempo real. Llama set() de Zustand cuando cambie. */
export function subscribeCartToFirestore(userId, set) {
  if (!userId || !db || !isFirebaseAuthenticated()) return;
  if (_firestoreUnsub) { _firestoreUnsub(); _firestoreUnsub = null; }

  _firestoreUnsub = onSnapshot(
    doc(db, 'carts', userId),
    (snap) => {
      if (snap.exists() && Array.isArray(snap.data()?.items)) {
        set({ cart: snap.data().items });
      }
    },
    () => {} // silenciar errores offline
  );
  return _firestoreUnsub;
}

/** Cancela el listener (al cerrar sesión) */
export function unsubscribeCart() {
  if (_firestoreUnsub) { _firestoreUnsub(); _firestoreUnsub = null; }
}

// ─────────────────────────────────────────────────────────────
//  Slice de carrito (Zustand)
// ─────────────────────────────────────────────────────────────
export const createCartSlice = (set, get) => ({
  cart: [],
  discountCode: '',
  discountAmount: 0,

  // Llama esto tras el login para sincronizar con Firestore
  connectCartSync: (userId) => {
    subscribeCartToFirestore(userId, set);
  },

  addToCart: (productId, size = 'L', quantity = 1, color = null) => {
    const safeQty = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
    set((s) => {
      const existing = s.cart.find((c) => c.productId === productId && c.size === size);
      const newCart = existing
        ? s.cart.map((c) =>
            c.productId === productId && c.size === size
              ? { ...c, quantity: Math.min(99, c.quantity + safeQty) }
              : c
          )
        : [...s.cart, { productId, size, color, quantity: safeQty }];

      persistToFirestore(get().user?.uid || get().user?.id, newCart);
      return { cart: newCart };
    });
  },

  updateCartQty: (productId, size, delta) =>
    set((s) => {
      const newCart = s.cart
        .map((c) =>
          c.productId === productId && c.size === size
            ? { ...c, quantity: Math.max(0, Math.min(99, c.quantity + delta)) }
            : c
        )
        .filter((c) => c.quantity > 0);
      persistToFirestore(get().user?.uid || get().user?.id, newCart);
      return { cart: newCart };
    }),

  removeFromCart: (productId, size) =>
    set((s) => {
      const newCart = s.cart.filter((c) => !(c.productId === productId && c.size === size));
      persistToFirestore(get().user?.uid || get().user?.id, newCart);
      return { cart: newCart };
    }),

  clearCart: () => {
    persistToFirestore(get().user?.uid || get().user?.id, []);
    set({ cart: [], discountCode: '', discountAmount: 0 });
  },

  applyDiscount: (rawCode) => {
    const result = validateDiscountCode(rawCode);
    if (!result.ok) {
      set({ discountCode: result.value || '', discountAmount: 0 });
      return { ok: false, error: result.error };
    }
    const code = result.value;
    const rule = VALID_DISCOUNTS[code];
    if (!rule) {
      set({ discountCode: code, discountAmount: 0 });
      return { ok: false, error: 'Código no válido.' };
    }
    const subtotal = get().getSubtotal();
    const cappedPercent = Math.min(rule.percent, MAX_DISCOUNT_PERCENT);
    const raw = Math.round(subtotal * cappedPercent);
    const amount = Math.min(raw, MAX_DISCOUNT_AMOUNT_DOP);
    set({ discountCode: code, discountAmount: amount });
    return { ok: true, amount };
  },

  getSubtotal: () => {
    const { cart, products } = get();
    return cart.reduce((sum, c) => {
      const p = products.find((pr) => pr.id === c.productId);
      if (!p) return sum;
      
      // Buscar precio específico del color si existe
      const variant = p.colores?.find(col => col.id === c.color || col.nombre === c.color);
      const price = Number(variant?.price || p.price);
      
      const qty = Number(c.quantity);
      if (!Number.isFinite(price) || !Number.isFinite(qty)) return sum;
      return sum + price * qty;
    }, 0);
  },

  getCartCount: () => get().cart.reduce((n, c) => n + c.quantity, 0),

  getCartItems: () => {
    const { cart, products } = get();
    return cart
      .map((c) => {
        const p = products.find((pr) => pr.id === c.productId);
        if (!p) return null;
        
        const variant = p.colores?.find(col => col.id === c.color || col.nombre === c.color);
        const finalPrice = variant?.price || p.price;
        
        return { ...p, price: finalPrice, size: c.size, color: c.color, quantity: c.quantity };
      })
      .filter(Boolean);
  },
});

