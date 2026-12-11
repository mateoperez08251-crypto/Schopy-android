/**
 * Verificación autoritativa de precios, stock, cupones, envío dinámico y estado de pago.
 * NUNCA confía en precios, totales o paymentStatus enviados por el cliente.
 */

const { isValidId, sanitizeInput, sanitizeHttpsUrl } = require('./validators');
const rustCore = require('../rust/rustCore');
const pricingCore = require('./pricingCore');
const variantCore = require('./variantCore');
const catalogCore = require('./catalogCore');

const TAX_RATE = pricingCore.DEFAULT_TAX_RATE; // 0 (ADR-0001)
const MAX_DISCOUNT_PERCENT = pricingCore.MAX_DISCOUNT_PERCENT;
const MAX_DISCOUNT_AMOUNT_DOP = pricingCore.MAX_DISCOUNT_AMOUNT_DOP;

function computeCouponDiscount(subtotal, couponCode, couponDoc, now = Date.now(), items = null) {
  if (!couponCode) return { discount: 0, appliedCode: '', freeShipping: false };
  const normalized = sanitizeInput(String(couponCode), 32).toUpperCase();
  const engine = rustCore.isRustWasmLoaded() ? rustCore : null;
  const evaluated = pricingCore.evaluateCoupon({
    items,
    subtotal,
    couponCode: normalized,
    couponDoc,
    now,
    rustEngine: engine,
  });
  if (!evaluated.valid) {
    throw new Error(evaluated.error || 'Cupón no válido.');
  }
  return {
    discount: evaluated.discount,
    appliedCode: evaluated.appliedCode,
    freeShipping: evaluated.freeShipping,
  };
}

function calculateVerifiedOrder({
  items,
  couponCode = '',
  catalogById,
  couponDoc = null,
  shipping = {},
  shippingZones = [],
  shippingCompanies = [],
  globalSettings = null,
  taxRate = TAX_RATE,
  clientTotals = {},
  now = Date.now(),
}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('El pedido debe contener al menos un artículo.');
  }
  if (items.length > 50) {
    throw new Error('Se excedió el límite de 50 líneas por pedido.');
  }
  if (!(catalogById instanceof Map)) {
    throw new Error('Catálogo autoritativo no disponible.');
  }

  const verifiedItems = [];
  let tamperDetected = false;
  const tamperReasons = [];

  for (const rawItem of items) {
    const itemId = String(rawItem?.id || '').trim();
    if (!isValidId(itemId)) {
      throw new Error('Identificador de producto inválido.');
    }

    const product = catalogById.get(itemId);
    if (!product) {
      throw new Error(`Producto no encontrado en catálogo: ${itemId}`);
    }

    if (!catalogCore.isProductPubliclyVisible(product)) {
      throw new Error(`El producto "${product.title || product.name || itemId}" no está disponible.`);
    }

    const qty = Math.floor(Number(rawItem?.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > variantCore.MAX_CART_QTY) {
      throw new Error('Cantidad inválida (debe estar entre 1 y 99).');
    }

    const requestedColor = rawItem?.color
      ? sanitizeInput(String(rawItem.color), variantCore.MAX_COLOR_LENGTH)
      : null;
    const requestedSize = sanitizeInput(String(rawItem?.size || ''), variantCore.MAX_SIZE_LENGTH);
    const resolvedVariant = variantCore.resolveVariantSelection(product, {
      color: requestedColor,
      dimensions: rawItem?.dimensions,
      size: requestedSize,
    });

    const unitPrice = pricingCore.resolveUnitPrice(product, requestedColor);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new Error(`Precio inválido en catálogo para ${itemId}.`);
    }

    if (rawItem?.price != null && Number.isFinite(Number(rawItem.price))) {
      const tampered = rustCore.isRustWasmLoaded()
        ? rustCore.isPriceTamperedRust(Number(rawItem.price), unitPrice)
        : Math.abs(Number(rawItem.price) - unitPrice) > 0.05;
      if (tampered) {
        tamperDetected = true;
        tamperReasons.push(`item:${itemId}:client=${rawItem.price}:server=${unitPrice}`);
      }
    }

    verifiedItems.push({
      id: itemId,
      name: sanitizeInput(String(product.title || product.name || 'Producto'), 200),
      price: +unitPrice.toFixed(2),
      quantity: qty,
      size: sanitizeInput(
        String(resolvedVariant.formattedSize || requestedSize || ''),
        variantCore.MAX_SIZE_LENGTH
      ),
      color: resolvedVariant.color || requestedColor,
      image: sanitizeHttpsUrl(
        resolvedVariant.thumbUri || product.image_url || product.image || ''
      ),
      vendorId: product.vendor_id || product.vendorId || null,
      category: product.category || '',
      weightKg: Number(product.weightKg ?? product.weight ?? 0) || 0,
    });
  }

  variantCore.validateOrderLinesStock(items, catalogById);

  const normalizedCouponCode = couponCode ? sanitizeInput(String(couponCode), 32).toUpperCase() : '';
  const engine = rustCore.isRustWasmLoaded() ? rustCore : null;
  const quote = pricingCore.computeOrderQuote({
    items: verifiedItems,
    couponCode: normalizedCouponCode,
    couponDoc,
    shippingZones,
    shippingCompanies,
    globalSettings,
    destinationProvincia: shipping?.provincia || '',
    destinationCity: shipping?.city || '',
    destinationProvinciaId: shipping?.provinciaId || null,
    taxRate,
    clientTotal: clientTotals?.total,
    now,
    rustEngine: engine,
    allowGlobalFallbackWithoutAddress: true,
    throwOnCouponError: true,
  });

  if (quote.totalTampered) {
    tamperDetected = true;
    tamperReasons.push(`total:client=${clientTotals.total}:server=${quote.total}`);
  }

  const vendorIds = [
    ...new Set(verifiedItems.map((it) => it.vendorId).filter(Boolean)),
  ];

  return {
    items: verifiedItems.map(({ category, weightKg, ...rest }) => rest),
    vendorIds,
    subtotal: quote.subtotal,
    discount: quote.discount,
    couponCode: quote.couponCode,
    shippingCost: quote.shippingCost,
    shippingQuote: quote.shippingQuote,
    taxes: quote.taxes,
    total: quote.total,
    // El estado de pago siempre comienza pendiente hasta confirmación de pasarela/webhook
    paymentStatus: 'pending_verification',
    status: 'pending',
    tamperDetected,
    tamperReasons,
  };
}

module.exports = {
  TAX_RATE,
  MAX_DISCOUNT_PERCENT,
  MAX_DISCOUNT_AMOUNT_DOP,
  resolveUnitPrice: pricingCore.resolveUnitPrice,
  computeCouponDiscount,
  calculateVerifiedOrder,
  pricingCore,
  isRustEngineActive: () => rustCore.isRustWasmLoaded(),
};
