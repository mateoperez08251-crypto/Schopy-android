'use strict';

const fs = require('fs');
const path = require('path');

const WASM_PATH = path.join(__dirname, 'schopy_core.wasm');
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8');

let _exports = null;

function initWasm() {
  if (_exports) return _exports;
  if (!fs.existsSync(WASM_PATH)) return null;
  try {
    const bytes = fs.readFileSync(WASM_PATH);
    const mod = new WebAssembly.Module(bytes);
    const instance = new WebAssembly.Instance(mod, {});
    _exports = instance.exports;
    return _exports;
  } catch {
    return null;
  }
}

function getExports() {
  return initWasm();
}

function isRustWasmLoaded() {
  return getExports() !== null;
}

function toCentsBigInt(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0n;
  return BigInt(Math.round(num * 100));
}

function fromCentsBigInt(cents) {
  return +(Number(cents) / 100).toFixed(2);
}

function withUtf8Slices(strings, fn) {
  const wasm = getExports();
  if (!wasm) throw new Error('Rust WASM module not loaded.');

  const allocs = [];
  try {
    for (const s of strings) {
      const encoded = textEncoder.encode(String(s || ''));
      if (encoded.length === 0) {
        allocs.push({ ptr: 0, len: 0 });
      } else {
        const ptr = wasm.wasm_alloc(encoded.length);
        const view = new Uint8Array(wasm.memory.buffer, ptr, encoded.length);
        view.set(encoded);
        allocs.push({ ptr, len: encoded.length });
      }
    }
    return fn(wasm, allocs);
  } finally {
    for (const { ptr, len } of allocs) {
      if (ptr !== 0) wasm.wasm_dealloc(ptr, len);
    }
  }
}

function readLastString(wasm) {
  const ptr = wasm.wasm_last_buf_ptr();
  const len = wasm.wasm_last_buf_len();
  if (!ptr || !len) return '';
  const bytes = new Uint8Array(wasm.memory.buffer, ptr, len);
  return textDecoder.decode(bytes);
}

function computeCouponDiscountRust(subtotal, { percent = 0, amount = 0 } = {}) {
  const wasm = getExports();
  if (!wasm) throw new Error('Rust WASM module not loaded.');
  const subCents = toCentsBigInt(subtotal);
  const pctBps = BigInt(Math.round(Math.max(0, Number(percent) || 0) * 10000));
  const fixedCents = toCentsBigInt(Math.max(0, Number(amount) || 0));
  const outCents = wasm.wasm_compute_coupon_discount(subCents, pctBps, fixedCents);
  return fromCentsBigInt(outCents);
}

function computeOrderTotalsRust({
  subtotal = 0,
  discount = 0,
  shippingCost = 0,
  taxRate = 0,
  clientTotal = null,
} = {}) {
  const wasm = getExports();
  if (!wasm) throw new Error('Rust WASM module not loaded.');
  const hasClient = clientTotal != null && Number.isFinite(Number(clientTotal)) ? 1 : 0;
  const clientCents = hasClient ? toCentsBigInt(clientTotal) : 0n;
  const taxBps = BigInt(Math.round(Math.max(0, Number(taxRate) || 0) * 10000));
  if (typeof wasm.wasm_compute_order_totals_dynamic === 'function') {
    wasm.wasm_compute_order_totals_dynamic(
      toCentsBigInt(subtotal),
      toCentsBigInt(discount),
      toCentsBigInt(Math.max(0, Number(shippingCost) || 0)),
      taxBps,
      clientCents,
      hasClient
    );
  } else {
    wasm.wasm_compute_order_totals(
      toCentsBigInt(subtotal),
      toCentsBigInt(discount),
      clientCents,
      hasClient
    );
  }
  return {
    shippingCost: fromCentsBigInt(wasm.wasm_totals_field(0)),
    taxes: fromCentsBigInt(wasm.wasm_totals_field(1)),
    discount: fromCentsBigInt(wasm.wasm_totals_field(2)),
    total: fromCentsBigInt(wasm.wasm_totals_field(3)),
    totalTampered: wasm.wasm_totals_field(4) !== 0n,
  };
}

function isPriceTamperedRust(clientPrice, serverPrice) {
  const wasm = getExports();
  if (!wasm) throw new Error('Rust WASM module not loaded.');
  return wasm.wasm_is_price_tampered(toCentsBigInt(clientPrice), toCentsBigInt(serverPrice)) === 1;
}

function validateDgiiTaxIdRust(raw) {
  return withUtf8Slices([raw], (wasm, [s]) => {
    const code = wasm.wasm_validate_tax_id(s.ptr, s.len);
    if (code === 1) return { valid: true, kind: 'rnc', checksumVerified: true };
    if (code === 2) return { valid: true, kind: 'cedula', checksumVerified: true };
    if (code === 3) return { valid: false, kind: 'rnc', checksumVerified: false };
    if (code === 4) return { valid: false, kind: 'cedula', checksumVerified: false };
    return { valid: false, kind: 'invalid', checksumVerified: false };
  });
}

function computeDgiiNcfBreakdownRust(totalPaid, shippingCost = 0) {
  const wasm = getExports();
  if (!wasm) throw new Error('Rust WASM module not loaded.');
  wasm.wasm_compute_ncf_breakdown(toCentsBigInt(totalPaid), toCentsBigInt(shippingCost));
  return {
    subtotalGravado: fromCentsBigInt(wasm.wasm_ncf_field(0)),
    itbis18: fromCentsBigInt(wasm.wasm_ncf_field(1)),
  };
}

function deriveDgiiNcfCodeRust(orderId, isB01 = false) {
  return withUtf8Slices([orderId], (wasm, [s]) => {
    wasm.wasm_derive_ncf_code(s.ptr, s.len, isB01 ? 1 : 0);
    return readLastString(wasm);
  });
}

function rankCatalogProductsRust(query, products = []) {
  if (!Array.isArray(products) || products.length === 0) return [];
  const cleanQuery = String(query || '').trim();

  return withUtf8Slices([cleanQuery], (wasm, [qSlice]) => {
    const scored = [];
    for (const product of products) {
      if (!product) continue;
      const title = String(product.name || product.title || '');
      const category = String(product.category || '');
      const brand = String(product.brand || product.vendorName || '');
      const sold = Math.max(0, Math.floor(Number(product.sold || 0)));
      const price = Number(product.price || 0);
      const orig = Number(product.originalPrice || 0);
      const discountPct =
        orig > price && orig > 0 ? Math.round(((orig - price) / orig) * 100) : 0;

      const score = withUtf8Slices([title, category, brand], (w, [t, c, b]) =>
        w.wasm_score_product(
          qSlice.ptr,
          qSlice.len,
          t.ptr,
          t.len,
          c.ptr,
          c.len,
          b.ptr,
          b.len,
          sold,
          discountPct
        )
      );

      if (!cleanQuery || score > 0) {
        scored.push({ ...product, _rustScore: score });
      }
    }
    scored.sort((a, b) => b._rustScore - a._rustScore);
    return scored;
  });
}

function sanitizePostgrestRust(raw, maxLen = 80) {
  return withUtf8Slices([raw], (wasm, [s]) => {
    wasm.wasm_sanitize_postgrest(s.ptr, s.len, Math.max(0, Math.floor(Number(maxLen) || 0)));
    return readLastString(wasm);
  });
}

function constantTimeEqualRust(a, b) {
  return withUtf8Slices([a, b], (wasm, [sa, sb]) => {
    return wasm.wasm_constant_time_eq(sa.ptr, sa.len, sb.ptr, sb.len) === 1;
  });
}

module.exports = {
  isRustWasmLoaded,
  computeCouponDiscountRust,
  computeOrderTotalsRust,
  isPriceTamperedRust,
  validateDgiiTaxIdRust,
  computeDgiiNcfBreakdownRust,
  deriveDgiiNcfCodeRust,
  rankCatalogProductsRust,
  sanitizePostgrestRust,
  constantTimeEqualRust,
};

