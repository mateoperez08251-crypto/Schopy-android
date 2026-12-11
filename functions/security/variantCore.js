'use strict';

/**
 * Schopy — Módulo Profundo Puro de Variantes, Stock Efectivo e Identidad de Línea de Carrito.
 *
 * Cero E/S y cero dependencias de Node o React Native para compartir las mismas reglas
 * entre la app móvil (Metro/Hermes), Cloud Functions y SchopyAdmin.
 */

const MAX_CART_QTY = 99;
const MAX_SIZE_LENGTH = 80;
const MAX_COLOR_LENGTH = 60;

const NON_SELECTABLE_DIMS = new Set(['habitacion', 'material', 'estilo_deco']);

const DIM_LABELS = {
  tallas: 'Talla (RD)',
  modelo: 'Modelo de equipo',
  rodada: 'Rodada',
  tamanio: 'Tamaño',
  storage: 'Almacenamiento',
  ram: 'RAM',
  voltaje: 'Voltaje',
  compatibilidad: 'Compatibilidad',
  edad: 'Edad recomendada',
  tipo_mascota: 'Tipo de mascota',
  tipo: 'Tipo',
  piezas: 'Piezas',
  piezas_dim: 'Piezas',
};

function toOptionalNonNegInt(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.floor(num));
}

function toOptionalPositiveNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

function normalizeImageUrl(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') {
    const trimmed = entry.trim();
    return trimmed || null;
  }
  if (typeof entry === 'object' && typeof entry.url === 'string') {
    const trimmed = entry.url.trim();
    return trimmed || null;
  }
  return null;
}

function collectUniqueUrls(rawList) {
  const urls = [];
  const seen = new Set();
  const push = (raw) => {
    const u = normalizeImageUrl(raw);
    if (u && !seen.has(u)) {
      seen.add(u);
      urls.push(u);
    }
  };
  for (const item of rawList) {
    if (Array.isArray(item)) {
      item.forEach(push);
    } else {
      push(item);
    }
  }
  return urls;
}

function getProductVariantSchema(product) {
  const details = product && typeof product.detalles === 'object' && product.detalles ? product.detalles : {};
  const primaryLabel = String(details.variantLabel || '').trim() || 'Color / Modelo';

  const rawColors = Array.isArray(product?.colores) ? product.colores.filter(Boolean) : [];
  const primaryOptions = rawColors
    .map((c) => {
      if (!c || typeof c !== 'object') return null;
      const id = String(c.id || c.nombre || c.name || '').trim();
      const name = String(c.nombre || c.name || c.id || 'Opción').trim();
      if (!id && !name) return null;
      const stock = toOptionalNonNegInt(c.stock);
      const images = collectUniqueUrls([Array.isArray(c.images) ? c.images : [], c.imageUrl]);
      return {
        id: id || name,
        name,
        hex: typeof c.hex === 'string' && c.hex.trim() ? c.hex.trim() : null,
        price: toOptionalPositiveNumber(c.price),
        originalPrice: toOptionalPositiveNumber(c.originalPrice ?? c.original_price),
        stock,
        images,
        thumbUri: images[0] || null,
        outOfStock: stock !== null && stock <= 0,
      };
    })
    .filter(Boolean);

  const rawDims =
    product?.dimensiones && typeof product.dimensiones === 'object' ? product.dimensiones : {};
  const rawEntries = Object.entries(rawDims).filter(
    ([k, vals]) => Array.isArray(vals) && vals.length > 0 && !NON_SELECTABLE_DIMS.has(k)
  );

  const customDimLabel = String(details.dimensionLabel || '').trim();
  const useCustomSingleLabel =
    rawEntries.length === 1 && customDimLabel.length > 0 && customDimLabel.toLowerCase() !== 'talla';

  const selectableDimensions = rawEntries
    .map(([key, vals]) => {
      const seenVals = new Set();
      const values = [];
      for (const v of vals) {
        const cleanVal = String(v ?? '').trim();
        if (cleanVal && !seenVals.has(cleanVal)) {
          seenVals.add(cleanVal);
          values.push(cleanVal);
        }
      }
      if (values.length === 0) return null;
      const label = useCustomSingleLabel ? customDimLabel : DIM_LABELS[key] || key;
      return { key, label, values };
    })
    .filter(Boolean);

  return {
    primaryLabel,
    primaryOptions,
    selectableDimensions,
    hasRequiredChoices: primaryOptions.length > 0 || selectableDimensions.length > 0,
  };
}

function cleanDimensionsObject(rawDimensions) {
  if (!rawDimensions || typeof rawDimensions !== 'object' || Array.isArray(rawDimensions)) {
    return {};
  }
  const clean = {};
  for (const [k, v] of Object.entries(rawDimensions)) {
    const key = String(k || '').trim();
    const val = v == null ? '' : String(v).trim();
    if (key && val) {
      clean[key] = val.slice(0, MAX_SIZE_LENGTH);
    }
  }
  return clean;
}

function buildCartLineKey({ productId, color = null, dimensions = null, size = '' } = {}) {
  const pid = String(productId || '').trim();
  const normColor = color ? String(color).trim().toLowerCase() : '';
  const cleanDims = cleanDimensionsObject(dimensions);
  const dimKeys = Object.keys(cleanDims).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

  let normDims = '';
  if (dimKeys.length > 0) {
    normDims = dimKeys
      .map((k) => `${k.toLowerCase()}=${cleanDims[k].toLowerCase()}`)
      .join('|');
  } else {
    normDims = String(size || '').trim().toLowerCase();
  }

  return `${pid}::c=${normColor}::d=${normDims}`;
}

function findMatchingPrimary(primaryOptions, requestedColor) {
  if (!requestedColor || !Array.isArray(primaryOptions) || primaryOptions.length === 0) {
    return null;
  }
  const needle = String(requestedColor).trim();
  if (!needle) return null;
  const exact = primaryOptions.find((opt) => opt.id === needle || opt.name === needle);
  if (exact) return exact;
  const lower = needle.toLowerCase();
  return (
    primaryOptions.find(
      (opt) => opt.id.toLowerCase() === lower || opt.name.toLowerCase() === lower
    ) || null
  );
}

function matchDimValue(allowedValues, rawValue) {
  const trimmed = rawValue == null ? '' : String(rawValue).trim();
  if (!trimmed) return null;
  if (!Array.isArray(allowedValues) || allowedValues.length === 0) return trimmed;
  const exact = allowedValues.find((v) => v === trimmed);
  if (exact) return exact;
  const lower = trimmed.toLowerCase();
  return allowedValues.find((v) => v.toLowerCase() === lower) || null;
}

function resolveVariantSelection(product, { color = null, dimensions = {}, size = '' } = {}) {
  const schema = getProductVariantSchema(product);
  const selectedPrimary = findMatchingPrimary(schema.primaryOptions, color);

  const inputDims = cleanDimensionsObject(dimensions);
  const cleanDimensions = {};

  for (const dim of schema.selectableDimensions) {
    if (inputDims[dim.key]) {
      const matched = matchDimValue(dim.values, inputDims[dim.key]);
      if (matched) cleanDimensions[dim.key] = matched;
    }
  }

  // Hidratar líneas legacy cuando solo existe `size` y una dimensión seleccionable
  if (
    Object.keys(cleanDimensions).length === 0 &&
    size &&
    schema.selectableDimensions.length === 1
  ) {
    const onlyDim = schema.selectableDimensions[0];
    const matched = matchDimValue(onlyDim.values, size);
    if (matched) {
      cleanDimensions[onlyDim.key] = matched;
    }
  }

  const baseRaw = product?.sale_price ?? product?.salePrice ?? product?.price ?? 0;
  const basePrice = Number.isFinite(Number(baseRaw)) ? Number(baseRaw) : 0;
  const unitPrice = selectedPrimary?.price != null ? selectedPrimary.price : basePrice;

  const rawOriginal =
    selectedPrimary?.originalPrice ?? product?.originalPrice ?? product?.original_price ?? null;
  const originalPrice =
    rawOriginal != null && Number.isFinite(Number(rawOriginal)) && Number(rawOriginal) > unitPrice
      ? Number(rawOriginal)
      : null;
  const discountPercent =
    originalPrice && originalPrice > unitPrice
      ? Math.round(((originalPrice - unitPrice) / originalPrice) * 100)
      : 0;

  const productStock = toOptionalNonNegInt(product?.stock);
  const effectiveStock =
    selectedPrimary && typeof selectedPrimary.stock === 'number'
      ? selectedPrimary.stock
      : productStock;

  const isOutOfStock = effectiveStock !== null && effectiveStock <= 0;
  const productIdStr = String(product?.id || '').trim();
  const stockPoolKey =
    selectedPrimary && typeof selectedPrimary.stock === 'number'
      ? `${productIdStr}::color::${selectedPrimary.id}`
      : `${productIdStr}::product`;

  const gallery = collectUniqueUrls([
    selectedPrimary ? selectedPrimary.images : [],
    Array.isArray(product?.images) ? product.images : [],
    product?.imageUrl,
    product?.image_url,
    product?.image,
  ]);
  const thumbUri = gallery[0] || null;

  const missingRequired = [];
  if (schema.primaryOptions.length > 0 && !selectedPrimary) {
    missingRequired.push({ kind: 'primary', key: 'color', label: schema.primaryLabel });
  }
  for (const dim of schema.selectableDimensions) {
    if (!cleanDimensions[dim.key]) {
      missingRequired.push({ kind: 'dimension', key: dim.key, label: dim.label });
    }
  }

  const dimValues = schema.selectableDimensions
    .map((dim) => cleanDimensions[dim.key])
    .filter(Boolean);
  const formattedSize = (
    dimValues.length > 0 ? dimValues.join(' / ') : String(size || '').trim()
  ).slice(0, MAX_SIZE_LENGTH);

  const primaryDisplay = selectedPrimary?.name || (color ? String(color).trim() : '');
  const variantSummary = [primaryDisplay, formattedSize].filter(Boolean).join(' · ');

  const resolvedColorValue = selectedPrimary?.id || (color ? String(color).trim().slice(0, MAX_COLOR_LENGTH) : null);
  const lineKey = buildCartLineKey({
    productId: productIdStr,
    color: resolvedColorValue,
    dimensions: Object.keys(cleanDimensions).length > 0 ? cleanDimensions : inputDims,
    size: formattedSize,
  });

  return {
    schema,
    selectedPrimary,
    color: resolvedColorValue,
    cleanDimensions,
    unitPrice,
    originalPrice,
    discountPercent,
    effectiveStock,
    isOutOfStock,
    stockPoolKey,
    gallery,
    thumbUri,
    missingRequired,
    isComplete: missingRequired.length === 0,
    formattedSize,
    variantSummary,
    lineKey,
  };
}

function resolveQuickAdd(product) {
  if (!product) {
    return { status: 'out_of_stock', reason: 'Producto no disponible' };
  }
  const schema = getProductVariantSchema(product);

  if (schema.primaryOptions.length > 0 && schema.primaryOptions.every((opt) => opt.outOfStock)) {
    const resolved = resolveVariantSelection(product, {});
    return { status: 'out_of_stock', reason: 'Agotado', resolved };
  }

  const availablePrimary = schema.primaryOptions.filter((opt) => !opt.outOfStock);
  const autoColor =
    schema.primaryOptions.length === 1 && availablePrimary.length === 1
      ? availablePrimary[0].id
      : null;

  const autoDimensions = {};
  for (const dim of schema.selectableDimensions) {
    if (dim.values.length === 1) {
      autoDimensions[dim.key] = dim.values[0];
    }
  }

  const resolved = resolveVariantSelection(product, {
    color: autoColor,
    dimensions: autoDimensions,
  });

  if (resolved.isOutOfStock) {
    return {
      status: 'out_of_stock',
      reason: 'Agotado',
      resolved,
      autoSelection: { color: autoColor, dimensions: autoDimensions },
    };
  }

  if (!resolved.isComplete) {
    return {
      status: 'needs_selection',
      resolved,
      autoSelection: { color: autoColor, dimensions: autoDimensions },
    };
  }

  return {
    status: 'ready',
    resolved,
    payload: {
      productId: product.id,
      color: resolved.color,
      dimensions: resolved.cleanDimensions,
      size: resolved.formattedSize,
      quantity: 1,
    },
  };
}

function toProductsMap(productsOrMap) {
  if (productsOrMap instanceof Map) return productsOrMap;
  const map = new Map();
  if (Array.isArray(productsOrMap)) {
    for (const p of productsOrMap) {
      if (p && p.id != null) map.set(String(p.id), p);
    }
  }
  return map;
}

function normalizeCartLine(rawLine, product = null) {
  if (!rawLine || rawLine.productId == null) return null;
  const productId = String(rawLine.productId).trim();
  if (!productId) return null;

  const quantity = Math.max(1, Math.min(MAX_CART_QTY, Math.floor(Number(rawLine.quantity) || 1)));
  const rawColor = rawLine.color ? String(rawLine.color).trim().slice(0, MAX_COLOR_LENGTH) : null;
  const rawDims = cleanDimensionsObject(rawLine.dimensions);
  const rawSize = rawLine.size ? String(rawLine.size).trim().slice(0, MAX_SIZE_LENGTH) : '';

  if (product) {
    const resolved = resolveVariantSelection(product, {
      color: rawColor,
      dimensions: rawDims,
      size: rawSize,
    });
    const dimensions =
      Object.keys(resolved.cleanDimensions).length > 0 ? resolved.cleanDimensions : rawDims;
    return {
      productId,
      color: resolved.color ?? rawColor,
      size: resolved.formattedSize || rawSize,
      dimensions,
      quantity,
      lineKey: buildCartLineKey({
        productId,
        color: resolved.color ?? rawColor,
        dimensions,
        size: resolved.formattedSize || rawSize,
      }),
    };
  }

  return {
    productId,
    color: rawColor,
    size: rawSize,
    dimensions: rawDims,
    quantity,
    lineKey: buildCartLineKey({
      productId,
      color: rawColor,
      dimensions: rawDims,
      size: rawSize,
    }),
  };
}

function normalizeCartList(cart, productsOrMap = null) {
  const productsMap = productsOrMap ? toProductsMap(productsOrMap) : null;
  const list = Array.isArray(cart) ? cart : [];
  const merged = [];
  const indexByKey = new Map();

  for (const raw of list) {
    const p = productsMap && raw?.productId ? productsMap.get(String(raw.productId)) || null : null;
    const norm = normalizeCartLine(raw, p);
    if (!norm) continue;
    const existingIdx = indexByKey.get(norm.lineKey);
    if (existingIdx !== undefined) {
      merged[existingIdx] = {
        ...merged[existingIdx],
        quantity: Math.min(MAX_CART_QTY, merged[existingIdx].quantity + norm.quantity),
      };
    } else {
      indexByKey.set(norm.lineKey, merged.length);
      merged.push(norm);
    }
  }
  return merged;
}

function getStockPoolUsage(cart, productsOrMap, product, color = null, { excludeLineKey = null } = {}) {
  const productsMap = toProductsMap(productsOrMap);
  const normCart = normalizeCartList(cart, productsMap);
  if (!product) {
    return { stockPoolKey: '', effectiveStock: null, usedInPool: 0, remaining: MAX_CART_QTY };
  }

  const target = resolveVariantSelection(product, { color });
  const poolKey = target.stockPoolKey;
  const effectiveStock = target.effectiveStock;

  let usedInPool = 0;
  for (const line of normCart) {
    if (excludeLineKey && line.lineKey === excludeLineKey) continue;
    if (line.productId !== String(product.id)) continue;
    const lineResolved = resolveVariantSelection(product, {
      color: line.color,
      dimensions: line.dimensions,
      size: line.size,
    });
    if (lineResolved.stockPoolKey === poolKey) {
      usedInPool += line.quantity;
    }
  }

  const remaining =
    effectiveStock === null
      ? MAX_CART_QTY
      : Math.max(0, effectiveStock - usedInPool);

  return {
    stockPoolKey: poolKey,
    effectiveStock,
    usedInPool,
    remaining,
  };
}

function applyAddToCart(cart, productsOrMap, input) {
  const productsMap = toProductsMap(productsOrMap);
  const normCart = normalizeCartList(cart, productsMap);
  const rawInput = input && typeof input === 'object' ? input : {};
  const productId = String(rawInput.productId || '').trim();
  const requestedQty = Math.max(1, Math.min(MAX_CART_QTY, Math.floor(Number(rawInput.quantity) || 1)));
  const product = productsMap.get(productId) || null;

  if (!productId) {
    return {
      ok: false,
      cart: normCart,
      lineKey: '',
      addedQty: 0,
      capped: false,
      outOfStock: false,
      maxAllowed: 0,
    };
  }

  const lineNorm = normalizeCartLine(
    {
      productId,
      color: rawInput.color ?? null,
      dimensions: rawInput.dimensions ?? {},
      size: rawInput.size ?? '',
      quantity: requestedQty,
    },
    product
  );

  const existingLine = normCart.find((c) => c.lineKey === lineNorm.lineKey) || null;
  const existingQty = existingLine ? existingLine.quantity : 0;

  if (product) {
    const pool = getStockPoolUsage(normCart, productsMap, product, lineNorm.color);
    if (pool.effectiveStock !== null && pool.effectiveStock <= 0) {
      return {
        ok: false,
        cart: normCart,
        lineKey: lineNorm.lineKey,
        addedQty: 0,
        capped: true,
        outOfStock: true,
        maxAllowed: 0,
      };
    }
    const headroomByQty = Math.max(0, MAX_CART_QTY - existingQty);
    const actualAdd = Math.min(requestedQty, pool.remaining, headroomByQty);
    if (actualAdd <= 0) {
      return {
        ok: false,
        cart: normCart,
        lineKey: lineNorm.lineKey,
        addedQty: 0,
        capped: true,
        outOfStock: false,
        maxAllowed: pool.effectiveStock ?? MAX_CART_QTY,
      };
    }

    const nextCart = existingLine
      ? normCart.map((c) =>
          c.lineKey === lineNorm.lineKey ? { ...c, quantity: c.quantity + actualAdd } : c
        )
      : [...normCart, { ...lineNorm, quantity: actualAdd }];

    return {
      ok: true,
      cart: nextCart,
      lineKey: lineNorm.lineKey,
      addedQty: actualAdd,
      capped: actualAdd < requestedQty,
      outOfStock: false,
      maxAllowed: pool.effectiveStock ?? MAX_CART_QTY,
    };
  }

  const actualAdd = Math.min(requestedQty, Math.max(0, MAX_CART_QTY - existingQty));
  if (actualAdd <= 0) {
    return {
      ok: false,
      cart: normCart,
      lineKey: lineNorm.lineKey,
      addedQty: 0,
      capped: true,
      outOfStock: false,
      maxAllowed: MAX_CART_QTY,
    };
  }

  const nextCart = existingLine
    ? normCart.map((c) =>
        c.lineKey === lineNorm.lineKey ? { ...c, quantity: c.quantity + actualAdd } : c
      )
    : [...normCart, { ...lineNorm, quantity: actualAdd }];

  return {
    ok: true,
    cart: nextCart,
    lineKey: lineNorm.lineKey,
    addedQty: actualAdd,
    capped: actualAdd < requestedQty,
    outOfStock: false,
    maxAllowed: MAX_CART_QTY,
  };
}

function findLineIndex(normCart, targetKeyOrLegacy, maybeSize) {
  if (typeof targetKeyOrLegacy === 'string' && targetKeyOrLegacy.includes('::c=')) {
    return normCart.findIndex((c) => c.lineKey === targetKeyOrLegacy);
  }
  const pid = String(targetKeyOrLegacy || '').trim();
  const sz = maybeSize != null ? String(maybeSize).trim() : '';
  return normCart.findIndex((c) => c.productId === pid && c.size === sz);
}

function applyUpdateCartQty(cart, productsOrMap, targetKeyOrLegacy, delta, maybeSize = null) {
  const productsMap = toProductsMap(productsOrMap);
  const normCart = normalizeCartList(cart, productsMap);
  const idx = findLineIndex(normCart, targetKeyOrLegacy, maybeSize);
  if (idx === -1) {
    return { ok: false, cart: normCart, removed: false, capped: false, outOfStock: false, maxAllowed: 0 };
  }

  const line = normCart[idx];
  const step = Math.trunc(Number(delta) || 0);
  const desiredQty = line.quantity + step;

  if (desiredQty <= 0) {
    const nextCart = normCart.filter((_, i) => i !== idx);
    return { ok: true, cart: nextCart, removed: true, capped: false, outOfStock: false, maxAllowed: 0 };
  }

  const product = productsMap.get(line.productId) || null;
  if (step > 0 && product) {
    const pool = getStockPoolUsage(normCart, productsMap, product, line.color, {
      excludeLineKey: line.lineKey,
    });
    if (pool.effectiveStock !== null && pool.effectiveStock <= 0) {
      return {
        ok: false,
        cart: normCart,
        removed: false,
        capped: true,
        outOfStock: true,
        maxAllowed: 0,
      };
    }
    const maxForLine =
      pool.effectiveStock === null
        ? MAX_CART_QTY
        : Math.min(MAX_CART_QTY, Math.max(0, pool.effectiveStock - pool.usedInPool));
    if (desiredQty > maxForLine) {
      const clampedQty = Math.max(line.quantity, maxForLine);
      if (clampedQty === line.quantity) {
        return {
          ok: false,
          cart: normCart,
          removed: false,
          capped: true,
          outOfStock: false,
          maxAllowed: pool.effectiveStock ?? MAX_CART_QTY,
        };
      }
      const nextCart = normCart.map((c, i) => (i === idx ? { ...c, quantity: clampedQty } : c));
      return {
        ok: true,
        cart: nextCart,
        removed: false,
        capped: true,
        outOfStock: false,
        maxAllowed: pool.effectiveStock ?? MAX_CART_QTY,
      };
    }
  }

  const clamped = Math.min(MAX_CART_QTY, desiredQty);
  const nextCart = normCart.map((c, i) => (i === idx ? { ...c, quantity: clamped } : c));
  return {
    ok: true,
    cart: nextCart,
    removed: false,
    capped: clamped < desiredQty,
    outOfStock: false,
    maxAllowed: MAX_CART_QTY,
  };
}

function applyRemoveCartLines(cart, keysToRemove) {
  const normCart = normalizeCartList(cart);
  const keySet =
    keysToRemove instanceof Set
      ? keysToRemove
      : new Set(Array.isArray(keysToRemove) ? keysToRemove.filter(Boolean) : [keysToRemove].filter(Boolean));
  if (keySet.size === 0) return normCart;
  return normCart.filter((c) => !keySet.has(c.lineKey));
}

function enrichCartLines(cart, productsOrMap, selectedLineKeys = null) {
  const productsMap = toProductsMap(productsOrMap);
  const normCart = normalizeCartList(cart, productsMap);
  const selectedSet =
    selectedLineKeys instanceof Set
      ? selectedLineKeys
      : Array.isArray(selectedLineKeys)
      ? new Set(selectedLineKeys)
      : null;

  const poolTotals = new Map();
  const resolvedByLine = new Map();

  for (const c of normCart) {
    const p = productsMap.get(c.productId) || null;
    if (!p) continue;
    const resolved = resolveVariantSelection(p, {
      color: c.color,
      dimensions: c.dimensions,
      size: c.size,
    });
    resolvedByLine.set(c.lineKey, { product: p, resolved });
    poolTotals.set(
      resolved.stockPoolKey,
      (poolTotals.get(resolved.stockPoolKey) || 0) + c.quantity
    );
  }

  return normCart
    .map((c) => {
      const entry = resolvedByLine.get(c.lineKey);
      if (!entry) return null;
      const { product: p, resolved } = entry;
      const poolUsed = poolTotals.get(resolved.stockPoolKey) || c.quantity;
      const effectiveStock = resolved.effectiveStock;
      const isOutOfStock = resolved.isOutOfStock;
      const exceedsStock =
        effectiveStock !== null && (c.quantity > effectiveStock || poolUsed > effectiveStock);
      const canIncrement =
        !isOutOfStock &&
        c.quantity < MAX_CART_QTY &&
        (effectiveStock === null || poolUsed < effectiveStock);

      return {
        ...p,
        price: resolved.unitPrice,
        originalPrice: resolved.originalPrice ?? p.originalPrice,
        imageUrl: resolved.thumbUri || p.imageUrl || p.image || '',
        thumbUri: resolved.thumbUri || p.imageUrl || p.image || null,
        color: resolved.color ?? c.color,
        colorName: resolved.selectedPrimary?.name || c.color || null,
        size: resolved.formattedSize || c.size,
        dimensions: Object.keys(resolved.cleanDimensions).length > 0 ? resolved.cleanDimensions : c.dimensions,
        variantSummary: resolved.variantSummary,
        quantity: c.quantity,
        lineKey: c.lineKey,
        cartKey: c.lineKey,
        effectiveStock,
        isOutOfStock,
        poolUsed,
        exceedsStock,
        canIncrement,
        isSelected: selectedSet ? selectedSet.has(c.lineKey) : true,
      };
    })
    .filter(Boolean);
}

function validateOrderLinesStock(rawItems, catalogById) {
  const poolUsage = new Map();

  for (const rawItem of Array.isArray(rawItems) ? rawItems : []) {
    const itemId = String(rawItem?.id || '').trim();
    const product = catalogById instanceof Map ? catalogById.get(itemId) : null;
    if (!product) continue;

    const qty = Math.floor(Number(rawItem?.quantity));
    const requestedColor = rawItem?.color ? String(rawItem.color).trim() : null;
    const resolved = resolveVariantSelection(product, {
      color: requestedColor,
      dimensions: rawItem?.dimensions,
      size: rawItem?.size,
    });

    if (resolved.effectiveStock !== null) {
      const nextUsed = (poolUsage.get(resolved.stockPoolKey) || 0) + qty;
      poolUsage.set(resolved.stockPoolKey, nextUsed);
      if (nextUsed > resolved.effectiveStock) {
        throw new Error(
          `Stock insuficiente para "${product.title || product.name || itemId}".`
        );
      }
    }
  }
}

module.exports = {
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
};

