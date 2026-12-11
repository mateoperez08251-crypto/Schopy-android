'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const rustCore = require('../functions/rust/rustCore');
const orderPricing = require('../functions/security/orderPricing');
const { sanitizePostgrestSearch } = require('../functions/security/validators');

test('1. Rust WASM binary loads and powers orderPricing & validators', () => {
  assert.equal(rustCore.isRustWasmLoaded(), true);
  assert.equal(orderPricing.isRustEngineActive(), true);
});

test('2. Rust WASM orderPricing computes centavo-exact totals, dynamic shipping, and caps', () => {
  const catalog = new Map([
    ['p-low', { id: 'p-low', title: 'Camiseta RD', price: 100, stock: 10, status: 'active' }],
    ['p-high', { id: 'p-high', title: 'Tenis Urbanos', price: 1600, stock: 5, status: 'active' }],
  ]);
  const shippingCompanies = [{ id: 'c1', name: 'Empresa RD', active: true }];
  const shippingZones = [
    {
      id: 'z-sd',
      name: 'Zona SD',
      companyId: 'c1',
      provinciaIds: ['Santo Domingo'],
      baseRate: 150,
      perKgRate: 0,
      freeThreshold: 1500,
      estimatedDays: 1,
      active: true,
    },
  ];

  const low = orderPricing.calculateVerifiedOrder({
    items: [{ id: 'p-low', quantity: 1, price: 0.5 }],
    catalogById: catalog,
    shipping: { provincia: 'Santo Domingo' },
    shippingCompanies,
    shippingZones,
    clientTotals: { total: 0.5 },
  });
  assert.equal(low.subtotal, 100);
  assert.equal(low.shippingCost, 150);
  assert.equal(low.taxes, 0);
  assert.equal(low.total, 250);
  assert.equal(low.tamperDetected, true);

  const high = orderPricing.calculateVerifiedOrder({
    items: [{ id: 'p-high', quantity: 1, price: 1600 }],
    couponCode: 'MEGA80',
    couponDoc: { active: true, percent: 0.8 },
    catalogById: catalog,
    shipping: { provincia: 'Santo Domingo' },
    shippingCompanies,
    shippingZones,
  });
  // Capped at 50% -> 800 discount, free shipping >= 1500, ADR-0001 taxes 0 -> 800
  assert.equal(high.discount, 800);
  assert.equal(high.shippingCost, 0);
  assert.equal(high.taxes, 0);
  assert.equal(high.total, 800);
  assert.equal(high.tamperDetected, false);
});

test('3. Rust WASM DGII validates RNC/Cedula checksums, NCF codes, and ITBIS breakdown', () => {
  assert.deepEqual(rustCore.validateDgiiTaxIdRust('1-01-01992-1'), {
    valid: true,
    kind: 'rnc',
    checksumVerified: true,
  });
  assert.deepEqual(rustCore.validateDgiiTaxIdRust('001-0000001-7'), {
    valid: true,
    kind: 'cedula',
    checksumVerified: true,
  });
  assert.equal(rustCore.validateDgiiTaxIdRust('000000000').valid, false);

  assert.equal(rustCore.deriveDgiiNcfCodeRust('SCH-49281', false), 'B0200049281');
  assert.equal(rustCore.deriveDgiiNcfCodeRust('SCH-49281', true), 'B0100049281');

  const breakdown = rustCore.computeDgiiNcfBreakdownRust(2800, 0);
  assert.equal(+(breakdown.subtotalGravado + breakdown.itbis18).toFixed(2), 2800);
});

test('4. Rust WASM Dominican Spanish search ranks accented and typo queries cleanly', () => {
  const ranked = rustCore.rankCatalogProductsRust('serum', [
    { id: '1', name: 'Martillo de Acero', category: 'Hogar', brand: 'Tool', sold: 300 },
    { id: '2', name: 'Sérum Vitamina C', category: 'Belleza', brand: 'Glow', sold: 25, originalPrice: 1400, price: 1120 },
  ]);
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].id, '2');
  assert.ok(ranked[0]._rustScore > 1000);
});

test('5. Rust WASM constant-time compare & PostgREST injection stripping', () => {
  assert.equal(rustCore.constantTimeEqualRust('abc123', 'abc123'), true);
  assert.equal(rustCore.constantTimeEqualRust('abc123', 'abc124'), false);
  const sanitized = sanitizePostgrestSearch('tenis),price.lt.1(*%)\\', 80);
  assert.equal(sanitized, 'tenis price.lt.1');
});

