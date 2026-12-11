/**
 * Adaptador cliente del módulo profundo puro `functions/security/variantCore.js`.
 * Unifica resolución de variantes, stock efectivo, accesos rápidos e identidad de línea de carrito.
 */
import variantCore from '../../functions/security/variantCore';

export const {
  MAX_CART_QTY,
  MAX_SIZE_LENGTH,
  MAX_COLOR_LENGTH,
  NON_SELECTABLE_DIMS,
  DIM_LABELS,
  normalizeImageUrl,
  getProductVariantSchema,
  buildCartLineKey,
  resolveVariantSelection,
  resolveQuickAdd,
  normalizeCartLine,
  normalizeCartList,
  getStockPoolUsage,
  applyAddToCart,
  applyUpdateCartQty,
  applyRemoveCartLines,
  enrichCartLines,
  validateOrderLinesStock,
} = variantCore;

export default variantCore;

