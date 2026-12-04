/**
 * Verificación autoritativa de precios, stock, cupones, ITBIS, envío y estado de pago.
 * NUNCA confía en precios, totales o paymentStatus enviados por el cliente.
 */

const { isValidId, sanitizeInput, sanitizeHttpsUrl } = require('./validators');

const FREE_SHIPPING_THRESHOLD = 1500;
const SHIPPING_COST = 5.98;
const TAX_RATE = 0.18;
const MAX_DISCOUNT_PERCENT = 0.5;
const MAX_DISCOUNT_AMOUNT_DOP = 5000;

const BUILTIN_COUPONS = {
  SAVE10: { percent: 0.1, active: true, minOrderAmount: 0 },
};

function resolveUnitPrice(product, requestedColor) {
  if (!product) return NaN;
  const colores = Array.isArray(product.colores) ? product.colores : [];
  if (requestedColor && colores.length > 0) {
    const variant = colores.find(
      (c) => c?.id === requestedColor || c?.nombre === requestedColor || c?.name === requestedColor
    );
    if (variant && variant.price != null && Number.isFinite(Number(variant.price))) {
      return Number(variant.price);
    }
  }
  const base = product.sale_price ?? product.salePrice ?? product.price;
  return Number(base);
}

function computeCouponDiscount(subtotal, couponCode, couponDoc, now = Date.now()) {
  if (!couponCode) return { discount: 0, appliedCode: '' };
  const normalized = sanitizeInput(String(couponCode), 32).toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(normalized)) {
    throw new Error('Código de cupón inválido.');
  }

  const rule = couponDoc || BUILTIN_COUPONS[normalized];
  if (!rule || rule.active === false) {
    throw new Error('El cupón no existe o está inactivo.');
  }

  if (rule.expiresAtMs && now > Number(rule.expiresAtMs)) {
    throw new Error('El cupón ha expirado.');
  }
  if (rule.expiresAt && typeof rule.expiresAt?.toMillis === 'function' && now > rule.expiresAt.toMillis()) {
    throw new Error('El cupón ha expirado.');
  }

  if (
    rule.maxUses != null &&
    Number.isFinite(Number(rule.maxUses)) &&
    Number(rule.usedCount || 0) >= Number(rule.maxUses)
  ) {
    throw new Error('El cupón alcanzó su límite máximo de usos.');
  }

  const minOrder = Number(rule.minOrderAmount || 0);
  if (subtotal < minOrder) {
    throw new Error(`El cupón requiere una compra mínima de ${minOrder}.`);
  }

  let rawDiscount = 0;
  if (typeof rule.percent === 'number' && rule.percent > 0) {
    const cappedPct = Math.min(rule.percent, MAX_DISCOUNT_PERCENT);
    rawDiscount = Math.round(subtotal * cappedPct);
  } else if (typeof rule.amount === 'number' && rule.amount > 0) {
    rawDiscount = Math.round(rule.amount);
  }

  const discount = Math.max(0, Math.min(rawDiscount, MAX_DISCOUNT_AMOUNT_DOP, subtotal));
  return { discount, appliedCode: normalized };
}

function calculateVerifiedOrder({
  items,
  couponCode = '',
  catalogById,
  couponDoc = null,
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
  let subtotal = 0;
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

    const prodStatus = String(product.status || '').toLowerCase();
    if (prodStatus === 'paused' || prodStatus === 'pausado' || prodStatus === 'rejected') {
      throw new Error(`El producto "${product.title || product.name || itemId}" no está disponible.`);
    }

    const qty = Math.floor(Number(rawItem?.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 99) {
      throw new Error('Cantidad inválida (debe estar entre 1 y 99).');
    }

    if (product.stock != null && Number.isFinite(Number(product.stock)) && Number(product.stock) < qty) {
      throw new Error(`Stock insuficiente para "${product.title || product.name || itemId}".`);
    }

    const requestedColor = rawItem?.color ? sanitizeInput(String(rawItem.color), 40) : null;
    const unitPrice = resolveUnitPrice(product, requestedColor);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new Error(`Precio inválido en catálogo para ${itemId}.`);
    }

    if (rawItem?.price != null && Number.isFinite(Number(rawItem.price))) {
      if (Math.abs(Number(rawItem.price) - unitPrice) > 0.05) {
        tamperDetected = true;
        tamperReasons.push(`item:${itemId}:client=${rawItem.price}:server=${unitPrice}`);
      }
    }

    subtotal += unitPrice * qty;

    verifiedItems.push({
      id: itemId,
      name: sanitizeInput(String(product.title || product.name || 'Producto'), 200),
      price: +unitPrice.toFixed(2),
      quantity: qty,
      size: sanitizeInput(String(rawItem?.size || ''), 20),
      color: requestedColor,
      image: sanitizeHttpsUrl(product.image_url || product.image || ''),
      vendorId: product.vendor_id || product.vendorId || null,
    });
  }

  subtotal = +subtotal.toFixed(2);
  const { discount, appliedCode } = computeCouponDiscount(
    subtotal,
    couponCode,
    couponDoc,
    now
  );

  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingCost = isFreeShipping ? 0 : SHIPPING_COST;
  const taxes = +(subtotal * TAX_RATE).toFixed(2);
  const total = +Math.max(0, subtotal - discount + shippingCost + taxes).toFixed(2);

  if (clientTotals?.total != null && Number.isFinite(Number(clientTotals.total))) {
    if (Math.abs(Number(clientTotals.total) - total) > 0.05) {
      tamperDetected = true;
      tamperReasons.push(`total:client=${clientTotals.total}:server=${total}`);
    }
  }

  const vendorIds = [
    ...new Set(verifiedItems.map((it) => it.vendorId).filter(Boolean)),
  ];

  return {
    items: verifiedItems,
    vendorIds,
    subtotal,
    discount,
    couponCode: appliedCode,
    shippingCost,
    taxes,
    total,
    // El estado de pago siempre comienza pendiente hasta confirmación de pasarela/webhook
    paymentStatus: 'pending_verification',
    status: 'pending',
    tamperDetected,
    tamperReasons,
  };
}

module.exports = {
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_COST,
  TAX_RATE,
  calculateVerifiedOrder,
};

