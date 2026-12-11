'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const variantCore = require('../functions/security/variantCore');
const { calculateVerifiedOrder } = require('../functions/security/orderPricing');

const ROOT = path.resolve(__dirname, '..');
const ADMIN_ROOT = 'D:\\SchopyAdmin';

const BEAUTY_PRODUCT = {
  id: 'prod-serum-1',
  title: 'Sérum Facial Hidratante',
  name: 'Sérum Facial Hidratante',
  price: 1250,
  original_price: 1600,
  stock: 5,
  status: 'approved',
  vendor_id: 'vendor-beauty',
  image_url: 'https://cdn.schopy.app/serum-base.webp',
  images: ['https://cdn.schopy.app/serum-base.webp', 'https://cdn.schopy.app/serum-2.webp'],
  detalles: {
    variantLabel: 'Aroma',
    dimensionLabel: 'Presentación',
  },
  colores: [
    {
      id: 'Rosa Mosqueta',
      nombre: 'Rosa Mosqueta',
      hex: '#F472B6',
      price: 1450,
      originalPrice: 1800,
      stock: 3,
      images: [{ url: 'https://cdn.schopy.app/serum-rosa.webp', isCover: true }],
    },
    {
      id: 'Aloe Vera',
      nombre: 'Aloe Vera',
      hex: '#34D399',
      stock: 0,
      images: [{ url: 'https://cdn.schopy.app/serum-aloe.webp' }],
    },
  ],
  dimensiones: {
    tallas: ['30ml', '100ml'],
    tipo: ['Seca', 'Mixta'],
    habitacion: ['Baño'],
    material: ['Vidrio'],
    estilo_deco: ['Minimalista'],
  },
};

const TECH_CASE_PRODUCT = {
  id: 'prod-case-1',
  title: 'Funda MagSafe Antigolpes',
  name: 'Funda MagSafe Antigolpes',
  price: 850,
  stock: 3,
  status: 'approved',
  vendor_id: 'vendor-tech',
  image_url: 'https://cdn.schopy.app/case-base.webp',
  detalles: {
    variantLabel: 'Color',
    dimensionLabel: 'Modelo de Equipo',
  },
  colores: [
    { id: 'Negro', nombre: 'Negro', hex: '#111827', images: [{ url: 'https://cdn.schopy.app/case-negro.webp' }] },
    { id: 'Azul', nombre: 'Azul', hex: '#2563EB', price: 950, images: [{ url: 'https://cdn.schopy.app/case-azul.webp' }] },
  ],
  dimensiones: {
    modelo: ['iPhone 15 Pro Max', 'iPhone 16 Pro Max'],
    storage: ['256GB', '512GB'],
  },
};

const SIMPLE_SINGLE_OPTION_PRODUCT = {
  id: 'prod-mug-1',
  title: 'Taza Térmica Schopy',
  name: 'Taza Térmica Schopy',
  price: 650,
  stock: 4,
  status: 'approved',
  vendor_id: 'vendor-home',
  image_url: 'https://cdn.schopy.app/mug.webp',
  colores: [{ id: 'Negro', nombre: 'Negro', hex: '#111111' }],
  dimensiones: {
    tamanio: ['Mediano'],
  },
};

test('1. getProductVariantSchema respeta variantLabel, modelo y excluye dimensiones no seleccionables', () => {
  const schema = variantCore.getProductVariantSchema(BEAUTY_PRODUCT);
  assert.equal(schema.primaryLabel, 'Aroma');
  assert.equal(schema.primaryOptions.length, 2);
  assert.equal(schema.primaryOptions[0].thumbUri, 'https://cdn.schopy.app/serum-rosa.webp');
  assert.equal(schema.primaryOptions[1].outOfStock, true);

  const dimKeys = schema.selectableDimensions.map((d) => d.key);
  assert.deepEqual(dimKeys, ['tallas', 'tipo']);
  assert.equal(dimKeys.includes('habitacion'), false);
  assert.equal(dimKeys.includes('material'), false);
  assert.equal(dimKeys.includes('estilo_deco'), false);

  const techSchema = variantCore.getProductVariantSchema(TECH_CASE_PRODUCT);
  assert.equal(techSchema.selectableDimensions[0].key, 'modelo');
  assert.equal(techSchema.selectableDimensions[0].label, 'Modelo de equipo');
  assert.equal(techSchema.selectableDimensions[1].label, 'Almacenamiento');

  const singleDimCustomSchema = variantCore.getProductVariantSchema({
    ...TECH_CASE_PRODUCT,
    dimensiones: { modelo: ['iPhone 15 Pro Max'] },
  });
  assert.equal(singleDimCustomSchema.selectableDimensions[0].label, 'Modelo de Equipo');
});

test('2. resolveVariantSelection combina todas las dimensiones y no descarta dimensiones secundarias junto a tallas', () => {
  const resolved = variantCore.resolveVariantSelection(BEAUTY_PRODUCT, {
    color: 'Rosa Mosqueta',
    dimensions: { tallas: '100ml', tipo: 'Seca' },
  });
  assert.equal(resolved.isComplete, true);
  assert.equal(resolved.formattedSize, '100ml / Seca');
  assert.equal(resolved.variantSummary, 'Rosa Mosqueta · 100ml / Seca');
  assert.equal(resolved.unitPrice, 1450);
  assert.equal(resolved.originalPrice, 1800);
  assert.equal(resolved.effectiveStock, 3);
  assert.equal(resolved.gallery[0], 'https://cdn.schopy.app/serum-rosa.webp');
  assert.equal(resolved.thumbUri, 'https://cdn.schopy.app/serum-rosa.webp');

  const partial = variantCore.resolveVariantSelection(BEAUTY_PRODUCT, {
    color: 'Rosa Mosqueta',
    dimensions: { tallas: '100ml' },
  });
  assert.equal(partial.isComplete, false);
  assert.equal(partial.missingRequired.some((m) => m.key === 'tipo'), true);
});

test('3. buildCartLineKey diferencia colores y dimensiones y es determinista sin importar orden de claves', () => {
  const kBlackM = variantCore.buildCartLineKey({
    productId: 'prod-1',
    color: 'Negro',
    dimensions: { tallas: 'M', tipo: 'Seca' },
  });
  const kBlueM = variantCore.buildCartLineKey({
    productId: 'prod-1',
    color: 'Azul',
    dimensions: { tallas: 'M', tipo: 'Seca' },
  });
  const kBlackMReordered = variantCore.buildCartLineKey({
    productId: 'prod-1',
    color: 'Negro',
    dimensions: { tipo: 'Seca', tallas: 'M' },
  });
  const kBlackL = variantCore.buildCartLineKey({
    productId: 'prod-1',
    color: 'Negro',
    dimensions: { tallas: 'L', tipo: 'Seca' },
  });

  assert.notEqual(kBlackM, kBlueM);
  assert.notEqual(kBlackM, kBlackL);
  assert.equal(kBlackM, kBlackMReordered);
});

test('4. normalizeCartLine soporta líneas legacy de Firestore sin perder cantidad ni selección', () => {
  const legacy = variantCore.normalizeCartLine({
    productId: 'prod-shirt',
    size: 'M',
    color: null,
    quantity: 2,
  });
  assert.equal(legacy.productId, 'prod-shirt');
  assert.equal(legacy.size, 'M');
  assert.equal(legacy.color, null);
  assert.equal(legacy.quantity, 2);
  assert.ok(legacy.lineKey.includes('prod-shirt'));
  assert.deepEqual(legacy.dimensions, {});
});

test('5. resolveQuickAdd detecta agotado, opciones únicas listas y productos que requieren selector', () => {
  const simple = variantCore.resolveQuickAdd(SIMPLE_SINGLE_OPTION_PRODUCT);
  assert.equal(simple.status, 'ready');
  assert.equal(simple.payload.color, 'Negro');
  assert.equal(simple.payload.size, 'Mediano');

  const multi = variantCore.resolveQuickAdd(TECH_CASE_PRODUCT);
  assert.equal(multi.status, 'needs_selection');

  const soldOut = variantCore.resolveQuickAdd({ ...SIMPLE_SINGLE_OPTION_PRODUCT, stock: 0, colores: [] });
  assert.equal(soldOut.status, 'out_of_stock');

  const allColorsSoldOut = variantCore.resolveQuickAdd({
    ...SIMPLE_SINGLE_OPTION_PRODUCT,
    colores: [{ id: 'Negro', nombre: 'Negro', stock: 0 }],
  });
  assert.equal(allColorsSoldOut.status, 'out_of_stock');
});

test('6. applyAddToCart y applyUpdateCartQty respetan tope de stock acumulado por pool', () => {
  const productsById = new Map([
    [TECH_CASE_PRODUCT.id, TECH_CASE_PRODUCT], // stock general = 3
    [BEAUTY_PRODUCT.id, BEAUTY_PRODUCT], // Rosa Mosqueta stock = 3
  ]);

  let cart = [];
  // Agregamos 2 de Negro / iPhone 15 Pro Max / 256GB (pool = prod-case-1::product, stock = 3)
  const r1 = variantCore.applyAddToCart(cart, productsById, {
    productId: TECH_CASE_PRODUCT.id,
    color: 'Negro',
    dimensions: { modelo: 'iPhone 15 Pro Max', storage: '256GB' },
    quantity: 2,
  });
  assert.equal(r1.ok, true);
  assert.equal(r1.addedQty, 2);
  assert.equal(r1.capped, false);
  cart = r1.cart;

  // Intentamos agregar 3 de Azul / iPhone 16 Pro Max / 512GB (mismo producto stock 3 -> solo queda 1)
  const r2 = variantCore.applyAddToCart(cart, productsById, {
    productId: TECH_CASE_PRODUCT.id,
    color: 'Azul',
    dimensions: { modelo: 'iPhone 16 Pro Max', storage: '512GB' },
    quantity: 3,
  });
  assert.equal(r2.ok, true);
  assert.equal(r2.addedQty, 1);
  assert.equal(r2.capped, true);
  cart = r2.cart;
  assert.equal(cart.length, 2);

  // Ya en el tope (2 + 1 = 3): intentar subir cualquiera de las líneas queda bloqueado
  const incBlocked = variantCore.applyUpdateCartQty(cart, productsById, r2.lineKey, 1);
  assert.equal(incBlocked.ok, false);
  assert.equal(incBlocked.capped, true);
  assert.equal(incBlocked.cart[1].quantity, 1);
});

test('7. Pools separados por color cuando color.stock es numérico', () => {
  const multiColorStockProd = {
    id: 'prod-color-pools',
    title: 'Polo Clásico',
    price: 900,
    stock: 2,
    colores: [
      { id: 'Negro', nombre: 'Negro', stock: 2 },
      { id: 'Blanco', nombre: 'Blanco', stock: 4 },
    ],
    dimensiones: { tallas: ['M', 'L'] },
  };
  const productsById = new Map([[multiColorStockProd.id, multiColorStockProd]]);

  let cart = [];
  cart = variantCore.applyAddToCart(cart, productsById, {
    productId: multiColorStockProd.id,
    color: 'Negro',
    dimensions: { tallas: 'M' },
    quantity: 2,
  }).cart;

  // Blanco tiene su propio pool de 4 unidades
  const whiteAdd = variantCore.applyAddToCart(cart, productsById, {
    productId: multiColorStockProd.id,
    color: 'Blanco',
    dimensions: { tallas: 'M' },
    quantity: 4,
  });
  assert.equal(whiteAdd.ok, true);
  assert.equal(whiteAdd.addedQty, 4);
  assert.equal(whiteAdd.capped, false);
});

test('8. applyUpdateCartQty permite bajar línea sobre stock y enrichCartLines marca exceedsStock/isOutOfStock', () => {
  const shrunkProd = { ...SIMPLE_SINGLE_OPTION_PRODUCT, stock: 2 };
  const productsById = new Map([[shrunkProd.id, shrunkProd]]);
  const staleCart = [
    variantCore.normalizeCartLine({
      productId: shrunkProd.id,
      color: 'Negro',
      dimensions: { tamanio: 'Mediano' },
      size: 'Mediano',
      quantity: 5,
    }),
  ];

  const enriched = variantCore.enrichCartLines(staleCart, productsById);
  assert.equal(enriched[0].exceedsStock, true);
  assert.equal(enriched[0].canIncrement, false);

  const blockedUp = variantCore.applyUpdateCartQty(staleCart, productsById, enriched[0].lineKey, 1);
  assert.equal(blockedUp.ok, false);
  assert.equal(blockedUp.capped, true);

  const down = variantCore.applyUpdateCartQty(staleCart, productsById, enriched[0].lineKey, -1);
  assert.equal(down.ok, true);
  assert.equal(down.cart[0].quantity, 4);

  const zeroStock = variantCore.enrichCartLines(staleCart, new Map([[shrunkProd.id, { ...shrunkProd, stock: 0 }]]));
  assert.equal(zeroStock[0].isOutOfStock, true);
  assert.equal(zeroStock[0].exceedsStock, true);
});

test('9. applyRemoveCartLines elimina solo las líneas compradas y conserva el resto', () => {
  const productsById = new Map([
    [BEAUTY_PRODUCT.id, BEAUTY_PRODUCT],
    [SIMPLE_SINGLE_OPTION_PRODUCT.id, SIMPLE_SINGLE_OPTION_PRODUCT],
  ]);
  let cart = variantCore.applyAddToCart([], productsById, {
    productId: BEAUTY_PRODUCT.id,
    color: 'Rosa Mosqueta',
    dimensions: { tallas: '30ml', tipo: 'Seca' },
    quantity: 1,
  }).cart;
  cart = variantCore.applyAddToCart(cart, productsById, {
    productId: SIMPLE_SINGLE_OPTION_PRODUCT.id,
    color: 'Negro',
    dimensions: { tamanio: 'Mediano' },
    quantity: 1,
  }).cart;

  const remaining = variantCore.applyRemoveCartLines(cart, [cart[0].lineKey]);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].productId, SIMPLE_SINGLE_OPTION_PRODUCT.id);
});

test('10. calculateVerifiedOrder valida precio por color, foto de variante, size hasta 80 chars y stock acumulado', () => {
  const catalog = new Map([
    [BEAUTY_PRODUCT.id, BEAUTY_PRODUCT],
    [TECH_CASE_PRODUCT.id, TECH_CASE_PRODUCT],
  ]);

  // Precio por color correcto -> cero tamper
  const okOrder = calculateVerifiedOrder({
    items: [
      {
        id: BEAUTY_PRODUCT.id,
        price: 1450,
        quantity: 2,
        color: 'Rosa Mosqueta',
        size: '100ml / Seca',
      },
      {
        id: TECH_CASE_PRODUCT.id,
        price: 950,
        quantity: 1,
        color: 'Azul',
        size: 'iPhone 16 Pro Max / 512GB (Edición Especial)',
      },
    ],
    catalogById: catalog,
    shipping: { provincia: 'Santo Domingo' },
    shippingCompanies: [{ id: 'c1', name: 'Express RD', active: true }],
  });

  assert.equal(okOrder.tamperDetected, false);
  assert.equal(okOrder.items[0].price, 1450);
  assert.equal(okOrder.items[0].image, 'https://cdn.schopy.app/serum-rosa.webp');
  assert.equal(okOrder.items[1].price, 950);
  assert.equal(okOrder.items[1].image, 'https://cdn.schopy.app/case-azul.webp');
  assert.equal(okOrder.items[1].size, 'iPhone 16 Pro Max / 512GB (Edición Especial)');

  // Exceso acumulado del mismo producto (TECH_CASE_PRODUCT stock = 3; 2 + 2 = 4)
  assert.throws(
    () =>
      calculateVerifiedOrder({
        items: [
          { id: TECH_CASE_PRODUCT.id, price: 850, quantity: 2, color: 'Negro', size: 'iPhone 15 Pro Max' },
          { id: TECH_CASE_PRODUCT.id, price: 950, quantity: 2, color: 'Azul', size: 'iPhone 16 Pro Max' },
        ],
        catalogById: catalog,
        shipping: { provincia: 'Santo Domingo' },
        shippingCompanies: [{ id: 'c1', name: 'Express RD', active: true }],
      }),
    /Stock insuficiente/
  );

  // Exceso por stock de color (Rosa Mosqueta tiene stock 3)
  assert.throws(
    () =>
      calculateVerifiedOrder({
        items: [{ id: BEAUTY_PRODUCT.id, price: 1450, quantity: 4, color: 'Rosa Mosqueta', size: '100ml' }],
        catalogById: catalog,
        shipping: { provincia: 'Santo Domingo' },
        shippingCompanies: [{ id: 'c1', name: 'Express RD', active: true }],
      }),
    /Stock insuficiente/
  );

  // Retrocompatibilidad: cliente legacy que omite color y dimensions
  const legacyOrder = calculateVerifiedOrder({
    items: [{ id: TECH_CASE_PRODUCT.id, price: 850, quantity: 1, size: 'iPhone 15 Pro Max' }],
    catalogById: catalog,
    shipping: { provincia: 'Santo Domingo' },
    shippingCompanies: [{ id: 'c1', name: 'Express RD', active: true }],
  });
  assert.equal(legacyOrder.tamperDetected, false);
  assert.equal(legacyOrder.items[0].price, 850);
});

test('11. Paridad 1:1 de variantCore.js entre Schopy y SchopyAdmin', () => {
  const schopySrc = fs.readFileSync(path.join(ROOT, 'functions', 'security', 'variantCore.js'), 'utf8');
  const adminVariantPath = path.join(ADMIN_ROOT, 'functions', 'security', 'variantCore.js');
  assert.equal(fs.existsSync(adminVariantPath), true, 'Falta espejo variantCore.js en SchopyAdmin');
  const adminSrc = fs.readFileSync(adminVariantPath, 'utf8');
  assert.equal(
    schopySrc.replace(/\r\n/g, '\n').trimEnd(),
    adminSrc.replace(/\r\n/g, '\n').trimEnd()
  );
});
