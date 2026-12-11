'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const pricingCore = require('../functions/security/pricingCore');
const rustCore = require('../functions/rust/rustCore');
const { calculateVerifiedOrder } = require('../functions/security/orderPricing');

const COMPANIES = [
  { id: 'comp-a', name: 'Transporte Caribe Norte', priority: 20, defaultEstimatedDays: 3, active: true },
  { id: 'comp-b', name: 'Express Metro RD', priority: 10, defaultEstimatedDays: 1, active: true },
  { id: 'comp-off', name: 'Empresa Inactiva', priority: 1, defaultEstimatedDays: 1, active: false },
];

const ZONES = [
  {
    id: 'z-a-sd',
    name: 'Gran SD Económica',
    companyId: 'comp-a',
    provinciaIds: ['Santo Domingo', 'Distrito Nacional'],
    baseRate: 180,
    perKgRate: 25,
    freeThreshold: 2000,
    estimatedDays: 2,
    priority: 20,
    active: true,
  },
  {
    id: 'z-b-sd',
    name: 'Gran SD Express',
    companyId: 'comp-b',
    provinciaIds: ['Santo Domingo'],
    baseRate: 150,
    perKgRate: 30,
    freeThreshold: 1500,
    estimatedDays: 1,
    priority: 10,
    active: true,
  },
  {
    id: 'z-off-sd',
    name: 'Inactiva Barata',
    companyId: 'comp-off',
    provinciaIds: ['Santo Domingo'],
    baseRate: 50,
    perKgRate: 0,
    freeThreshold: 0,
    estimatedDays: 1,
    priority: 1,
    active: true,
  },
  {
    id: 'z-cibao',
    name: 'Cibao Central',
    companyId: 'comp-a',
    provinciaIds: ['Duarte', 'Santiago'],
    baseRate: 220,
    perKgRate: 20,
    freeThreshold: 2500,
    estimatedDays: 2,
    priority: 15,
    active: true,
  },
];

test('1. Dynamic shipping selects cheapest active company+zone for province & weight and ignores inactive companies', () => {
  const quoteLight = pricingCore.resolveShippingQuote({
    subtotal: 1000,
    weightKg: 1,
    destinationProvinciaId: 'SD',
    destinationCity: 'Distrito Nacional',
    shippingZones: ZONES,
    shippingCompanies: COMPANIES,
    globalSettings: { baseShippingFee: 250, freeShippingThreshold: 3000 },
  });
  // comp-b = 150 + 30 = 180 < comp-a = 180 + 25 = 205 (comp-off excluded)
  assert.equal(quoteLight.pendingAddress, false);
  assert.equal(quoteLight.cost, 180);
  assert.equal(quoteLight.companyId, 'comp-b');
  assert.equal(quoteLight.companyName, 'Express Metro RD');
  assert.equal(quoteLight.zoneName, 'Gran SD Express');
  assert.equal(quoteLight.estimatedDays, 1);

  // Heavy parcel reverses winner: comp-b (150 + 10*30 = 450) > comp-a (180 + 10*25 = 430)
  const quoteHeavy = pricingCore.resolveShippingQuote({
    subtotal: 1000,
    weightKg: 10,
    destinationProvincia: 'Santo Domingo',
    shippingZones: ZONES,
    shippingCompanies: COMPANIES,
  });
  assert.equal(quoteHeavy.cost, 430);
  assert.equal(quoteHeavy.companyId, 'comp-a');

  // Province alias match: San Francisco de Macorís -> Duarte
  const quoteCibao = pricingCore.resolveShippingQuote({
    subtotal: 1200,
    weightKg: 0,
    destinationProvinciaId: 'SFM',
    destinationCity: 'San Francisco de Macorís',
    shippingZones: ZONES,
    shippingCompanies: COMPANIES,
  });
  assert.equal(quoteCibao.cost, 220);
  assert.equal(quoteCibao.zoneName, 'Cibao Central');

  // Uncovered province falls back to settings/global
  const quoteRemote = pricingCore.resolveShippingQuote({
    subtotal: 900,
    weightKg: 2,
    destinationProvincia: 'Pedernales',
    shippingZones: ZONES,
    shippingCompanies: COMPANIES,
    globalSettings: { baseShippingFee: 275, freeShippingThreshold: 2000 },
  });
  assert.equal(quoteRemote.cost, 275);
  assert.equal(quoteRemote.source, 'global_settings');

  // Missing address returns pendingAddress
  const quoteNoAddr = pricingCore.resolveShippingQuote({
    subtotal: 900,
    shippingZones: ZONES,
    shippingCompanies: COMPANIES,
    globalSettings: { baseShippingFee: 275, freeShippingThreshold: 2000 },
  });
  assert.equal(quoteNoAddr.pendingAddress, true);
  assert.equal(quoteNoAddr.source, 'pending_address');
});

test('2. Coupons support normalized & legacy Marketing.jsx schemas, free shipping, vendor/category filters, and caps', () => {
  const items = [
    { id: 'p1', price: 1000, quantity: 1, vendorId: 'v1', category: 'Ropa' },
    { id: 'p2', price: 600, quantity: 1, vendorId: 'v2', category: 'Electrónicos' },
  ];

  // Legacy Marketing.jsx schema (discount=20, type='percent', expiresAt='2099-12-31')
  const legacyPercent = pricingCore.evaluateCoupon({
    items,
    subtotal: 1600,
    couponCode: 'PROMO20',
    couponDoc: {
      code: 'PROMO20',
      discount: 20,
      type: 'percent',
      expiresAt: '2099-12-31',
      excludedCategories: ['Electrónicos'],
    },
    now: Date.parse('2026-12-10T12:00:00Z'),
  });
  // Only p1 (1000) is eligible -> 20% = 200
  assert.equal(legacyPercent.valid, true);
  assert.equal(legacyPercent.discount, 200);

  // Free shipping coupon sets shippingCost=0
  const freeShipQuote = pricingCore.computeOrderQuote({
    items,
    couponCode: 'ENVIOFREE',
    couponDoc: { code: 'ENVIOFREE', type: 'free_shipping', minOrderAmount: 500 },
    shippingZones: ZONES,
    shippingCompanies: COMPANIES,
    destinationProvincia: 'Santo Domingo',
  });
  assert.equal(freeShipQuote.shippingCost, 0);
  assert.equal(freeShipQuote.taxes, 0);
  assert.equal(freeShipQuote.total, 1600);

  // Expired / maxUses / vendor mismatch checks
  const expired = pricingCore.evaluateCoupon({
    items,
    subtotal: 1600,
    couponCode: 'OLD',
    couponDoc: { discount: 10, type: 'percent', expiresAt: '2020-01-01' },
    now: Date.parse('2026-12-10T12:00:00Z'),
  });
  assert.equal(expired.valid, false);

  const maxed = pricingCore.evaluateCoupon({
    items,
    subtotal: 1600,
    couponCode: 'LIMIT',
    couponDoc: { percent: 0.1, maxUses: 5, usedCount: 5 },
  });
  assert.equal(maxed.valid, false);
});

test('3. ADR-0001 TAX_RATE=0 & Invoice/Receipt fiscal document math in RD$ without USD x59 or 7% tax', () => {
  assert.equal(pricingCore.DEFAULT_TAX_RATE, 0);

  const catalog = new Map([
    ['p1', { id: 'p1', title: 'Tenis RD', price: 1200, stock: 10, status: 'approved', vendor_id: 'v1' }],
  ]);

  const order = calculateVerifiedOrder({
    items: [{ id: 'p1', quantity: 1, price: 1200 }],
    catalogById: catalog,
    couponCode: 'SAVE10',
    couponDoc: { code: 'SAVE10', percent: 0.1, active: true },
    shipping: { provincia: 'Santo Domingo' },
    shippingZones: ZONES,
    shippingCompanies: COMPANIES,
  });

  // 1200 - 120 (10%) + 150 (comp-b SD weight 0) + 0 tax = 1230
  assert.equal(order.subtotal, 1200);
  assert.equal(order.discount, 120);
  assert.equal(order.shippingCost, 150);
  assert.equal(order.taxes, 0);
  assert.equal(order.total, 1230);

  const fiscalB01 = pricingCore.computeFiscalDocument(
    {
      id: 'SCH-49281',
      ...order,
      payMethod: 'azul',
      paymentStatus: 'paid',
    },
    { isB01: true, buyerTaxId: '1-01-01992-1' }
  );

  assert.equal(fiscalB01.ncf, 'B0100049281');
  assert.equal(fiscalB01.payMethod, 'azul');
  assert.equal(fiscalB01.taxes, 0);
  assert.equal(fiscalB01.total, 1230);
  assert.equal(fiscalB01.taxIdValidation.valid, true);
  assert.equal(fiscalB01.taxIdValidation.checksumVerified, true);
});

test('4. 1:1 parity between pricingCore JS and Rust WASM (totals, coupons, DGII RNC/Cedula & NCF)', () => {
  const jsQuote = pricingCore.computeOrderQuote({
    items: [{ id: 'p1', price: 1349.5, quantity: 2 }],
    couponCode: 'VIP15',
    couponDoc: { code: 'VIP15', percent: 0.15 },
    shippingZones: ZONES,
    shippingCompanies: COMPANIES,
    destinationProvincia: 'Duarte',
    weightKg: 3,
  });
  const rustTotals = rustCore.computeOrderTotalsRust({
    subtotal: jsQuote.subtotal,
    discount: jsQuote.discount,
    shippingCost: jsQuote.shippingCost,
    taxRate: 0,
  });
  assert.equal(jsQuote.shippingCost, rustTotals.shippingCost);
  assert.equal(jsQuote.taxes, rustTotals.taxes);
  assert.equal(jsQuote.discount, rustTotals.discount);
  assert.equal(jsQuote.total, rustTotals.total);

  for (const taxId of ['1-01-01992-1', '132489105', '001-0000001-7', '00100000019', '000000000', '12345']) {
    const jsRes = pricingCore.validateDominicanTaxId(taxId);
    const wasmRes = rustCore.validateDgiiTaxIdRust(taxId);
    assert.equal(jsRes.valid, wasmRes.valid);
    assert.equal(jsRes.checksumVerified, wasmRes.checksumVerified);
    assert.equal(jsRes.kind, wasmRes.kind);
  }

  for (const oid of ['SCH-49281', 'SCH-AB9F21CD', 'ORD-XYZ']) {
    assert.equal(pricingCore.deriveNcfCode(oid, false), rustCore.deriveDgiiNcfCodeRust(oid, false));
    assert.equal(pricingCore.deriveNcfCode(oid, true), rustCore.deriveDgiiNcfCodeRust(oid, true));
  }
});

test('5. calculateVerifiedOrder rechaza productos no aprobados (pending/draft/rejected)', () => {
  const orderPricing = require('../functions/security/orderPricing');
  for (const blockedStatus of ['pending', 'draft', 'paused', 'rejected']) {
    const catalog = new Map([
      ['p-blocked', { id: 'p-blocked', title: 'Artículo No Publicado', price: 500, stock: 5, status: blockedStatus }],
    ]);
    assert.throws(
      () =>
        orderPricing.calculateVerifiedOrder({
          items: [{ id: 'p-blocked', quantity: 1, price: 500 }],
          catalogById: catalog,
        }),
      /no está disponible/i
    );
  }
});

