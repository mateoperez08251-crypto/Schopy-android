import { validateDiscountCode } from '../../utils/validators';
import { db, auth } from '../../config/firebaseConfig';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { evaluateCoupon } from '../../domain/orderPricing';
import {
  normalizeCartList,
  applyAddToCart,
  applyUpdateCartQty,
  applyRemoveCartLines,
  enrichCartLines,
} from '../../domain/productVariants';

// ─────────────────────────────────────────────────────────────
//  Sincronización Firestore (escritura) ←→ Zustand
//  La lectura/hidratación en tiempo real de carts/{userId} es gobernada
//  por sessionCoordinatorCore + firebaseSessionAdapter.
// ─────────────────────────────────────────────────────────────

/** Verifica si el usuario está autenticado en Firebase */
function isFirebaseAuthenticated() {
  return !!auth?.currentUser;
}

/** Escribe el carrito en Firestore (silencioso si falla o no auth) */
async function persistToFirestore(userId, cartItems) {
  if (!userId || !db || !isFirebaseAuthenticated()) return;
  try {
    await setDoc(
      doc(db, 'carts', userId),
      {
        items: cartItems,
        sessionId: userId,
        platform: 'app',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Silenciar: el carrito local sigue funcionando sin Firestore
  }
}

function recalculateActiveCoupon(cartItems, products, discountCode, couponRule) {
  if (!discountCode || !couponRule) {
    return { discountAmount: 0 };
  }
  const items = enrichCartLines(cartItems, products).map((it) => ({
    id: it.id,
    price: it.price,
    quantity: it.quantity,
    vendorId: it.vendorId || it.vendor_id || null,
    category: it.category || '',
  }));
  const subtotal = items.reduce(
    (s, it) => s + Number(it.price || 0) * Number(it.quantity || 1),
    0
  );
  const res = evaluateCoupon({
    items,
    subtotal,
    couponCode: discountCode,
    couponDoc: couponRule,
  });
  return { discountAmount: res.valid ? res.discount : 0 };
}

function parseAddToCartArgs(productIdOrObj, size = '', quantity = 1, color = null) {
  if (productIdOrObj && typeof productIdOrObj === 'object') {
    return {
      productId: productIdOrObj.productId,
      color: productIdOrObj.color ?? null,
      dimensions: productIdOrObj.dimensions ?? {},
      size: productIdOrObj.size ?? '',
      quantity: productIdOrObj.quantity ?? 1,
    };
  }
  return {
    productId: productIdOrObj,
    color: color ?? null,
    dimensions: {},
    size: size ?? '',
    quantity: quantity ?? 1,
  };
}

// ─────────────────────────────────────────────────────────────
//  Slice de carrito (Zustand)
// ─────────────────────────────────────────────────────────────
export const createCartSlice = (set, get) => ({
  cart: [],
  discountCode: '',
  discountAmount: 0,
  couponRule: null,

  addToCart: (productIdOrObj, size = '', quantity = 1, color = null) => {
    const payload = parseAddToCartArgs(productIdOrObj, size, quantity, color);
    let opResult = { ok: false, addedQty: 0, capped: false, outOfStock: false, maxAllowed: 0 };

    set((s) => {
      opResult = applyAddToCart(s.cart, s.products, payload);
      if (!opResult.ok) {
        return s;
      }
      persistToFirestore(get().user?.uid || get().user?.id, opResult.cart);
      const { discountAmount } = recalculateActiveCoupon(
        opResult.cart,
        s.products,
        s.discountCode,
        s.couponRule
      );
      return { cart: opResult.cart, discountAmount };
    });

    return opResult;
  },

  updateCartQty: (lineKeyOrProductId, deltaOrSize, maybeDelta) => {
    const isLegacyThreeArgs = maybeDelta !== undefined;
    const targetKey = lineKeyOrProductId;
    const delta = isLegacyThreeArgs ? maybeDelta : deltaOrSize;
    const legacySize = isLegacyThreeArgs ? deltaOrSize : null;
    let opResult = { ok: false, removed: false, capped: false, outOfStock: false, maxAllowed: 0 };

    set((s) => {
      opResult = applyUpdateCartQty(s.cart, s.products, targetKey, delta, legacySize);
      if (!opResult.ok && !opResult.removed) {
        return s;
      }
      persistToFirestore(get().user?.uid || get().user?.id, opResult.cart);
      const { discountAmount } = recalculateActiveCoupon(
        opResult.cart,
        s.products,
        s.discountCode,
        s.couponRule
      );
      return { cart: opResult.cart, discountAmount };
    });

    return opResult;
  },

  removeFromCart: (lineKeyOrProductId, maybeSize) =>
    set((s) => {
      const isLineKey =
        typeof lineKeyOrProductId === 'string' && lineKeyOrProductId.includes('::c=');
      const newCart = isLineKey
        ? applyRemoveCartLines(s.cart, [lineKeyOrProductId])
        : normalizeCartList(s.cart, s.products).filter(
            (c) =>
              !(
                c.productId === String(lineKeyOrProductId || '').trim() &&
                c.size === String(maybeSize || '').trim()
              )
          );
      persistToFirestore(get().user?.uid || get().user?.id, newCart);
      const { discountAmount } = recalculateActiveCoupon(
        newCart,
        s.products,
        s.discountCode,
        s.couponRule
      );
      return { cart: newCart, discountAmount };
    }),

  removeCartLines: (lineKeys) =>
    set((s) => {
      const newCart = applyRemoveCartLines(s.cart, lineKeys);
      persistToFirestore(get().user?.uid || get().user?.id, newCart);
      if (newCart.length === 0) {
        return { cart: [], discountCode: '', discountAmount: 0, couponRule: null };
      }
      const { discountAmount } = recalculateActiveCoupon(
        newCart,
        s.products,
        s.discountCode,
        s.couponRule
      );
      return { cart: newCart, discountAmount };
    }),

  clearCart: () => {
    persistToFirestore(get().user?.uid || get().user?.id, []);
    set({ cart: [], discountCode: '', discountAmount: 0, couponRule: null });
  },

  setCouponQuote: (code, couponRule = null, discountAmount = 0) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    set({
      discountCode: cleanCode,
      couponRule: couponRule || null,
      discountAmount: Number(discountAmount || 0) || 0,
    });
  },

  clearCoupon: () => {
    set({ discountCode: '', couponRule: null, discountAmount: 0 });
  },

  applyDiscount: (rawCode, couponDoc = null) => {
    const result = validateDiscountCode(rawCode);
    if (!result.ok) {
      set({ discountCode: result.value || '', discountAmount: 0, couponRule: null });
      return { ok: false, error: result.error };
    }
    const code = result.value;
    const ruleSource = couponDoc || (get().couponRule?.code === code ? get().couponRule : null);
    if (!ruleSource) {
      set({ discountCode: code, discountAmount: 0, couponRule: null });
      return {
        ok: false,
        needsServerValidation: true,
        error: 'Valida este cupón en tu pantalla de pago.',
      };
    }

    const items = get().getCartItems();
    const subtotal = get().getSubtotal();
    const evaluated = evaluateCoupon({
      items,
      subtotal,
      couponCode: code,
      couponDoc: ruleSource,
    });
    if (!evaluated.valid) {
      set({ discountCode: code, discountAmount: 0, couponRule: null });
      return { ok: false, error: evaluated.error || 'Cupón no válido.' };
    }

    set({
      discountCode: evaluated.appliedCode,
      discountAmount: evaluated.discount,
      couponRule: evaluated.rule,
    });
    return {
      ok: true,
      amount: evaluated.discount,
      freeShipping: evaluated.freeShipping,
      rule: evaluated.rule,
    };
  },

  getSubtotal: () => {
    const { cart, products } = get();
    return enrichCartLines(cart, products).reduce((sum, it) => {
      const price = Number(it.price);
      const qty = Number(it.quantity);
      if (!Number.isFinite(price) || !Number.isFinite(qty)) return sum;
      return sum + price * qty;
    }, 0);
  },

  getCartCount: () => get().cart.reduce((n, c) => n + c.quantity, 0),

  getCartItems: () => {
    const { cart, products } = get();
    return enrichCartLines(cart, products);
  },
});
