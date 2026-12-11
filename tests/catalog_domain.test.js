'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const catalogCore = require('../functions/security/catalogCore');
const { createCatalogService } = require('../src/domain/catalogServiceCore');
const { createInMemoryCatalogAdapter } = require('../src/adapters/inMemoryCatalogAdapter');
const rustCore = require('../functions/rust/rustCore');

const ROOT = path.resolve(__dirname, '..');

test('1. isProductPubliclyVisible permite aprobados/activos/legacy y bloquea borradores/pausados/rechazados', () => {
  assert.equal(catalogCore.isProductPubliclyVisible({ id: '1', status: 'approved' }), true);
  assert.equal(catalogCore.isProductPubliclyVisible({ id: '2', status: 'APROBADO' }), true);
  assert.equal(catalogCore.isProductPubliclyVisible({ id: '3', status: 'active' }), true);
  assert.equal(catalogCore.isProductPubliclyVisible({ id: '4', status: 'activo' }), true);
  assert.equal(catalogCore.isProductPubliclyVisible({ id: '5', status: null }), true);
  assert.equal(catalogCore.isProductPubliclyVisible({ id: '6' }), true);

  for (const blocked of ['pending', 'rejected', 'paused', 'draft', 'suspended', 'inactive']) {
    assert.equal(
      catalogCore.isProductPubliclyVisible({ id: 'x', status: blocked }),
      false,
      `Status ${blocked} debe bloquearse`
    );
  }
});

test('2. normalizeCatalogProduct calcula discountPct, savings, createdAtMs y descarta URLs inseguras o ratings inventados', () => {
  const prod = catalogCore.normalizeCatalogProduct(
    {
      id: 'p-1',
      title: '<b>Audífonos</b> Bluetooth',
      price: 1500,
      sale_price: 1125,
      original_price: 1500,
      vendor_id: 'v-1',
      category: 'Electrónica',
      image_url: 'http://insecure.example.com/img.png',
      images: ['https://cdn.schopy.app/p-1.jpg'],
      created_at: '2026-12-01T14:30:00.000Z',
      rating: null,
      sold: 14,
      free_shipping: true,
    },
    { optimizeImage: (u, opts) => `${u}?w=${opts.width}&q=${opts.quality}` }
  );

  assert.equal(prod.name, 'Audífonos Bluetooth');
  assert.equal(prod.price, 1125);
  assert.equal(prod.discountPct, 25);
  assert.equal(prod.discount, 25);
  assert.equal(prod.savings, 375);
  assert.equal(prod.createdAtMs, Date.parse('2026-12-01T14:30:00.000Z'));
  assert.equal(prod.imageUrl, 'https://cdn.schopy.app/p-1.jpg?w=600&q=80');
  assert.equal(prod.rating, null);
  assert.equal(prod.freeShipping, true);
  assert.equal(prod.vendorId, 'v-1');
});

test('3. Paridad 1:1 de relevancia y plegado español entre catalogCore JS y rust-core WASM', () => {
  assert.equal(
    catalogCore.foldSpanish('Sérum Vitamina C — Niños!'),
    'serum vitamina c ninos'
  );

  const sample = [
    {
      id: '1',
      name: 'Martillo de Acero',
      category: 'Hogar',
      brand: 'Tool',
      sold: 500,
      originalPrice: 1000,
      price: 500,
    },
    {
      id: '2',
      name: 'Sérum Vitamina C',
      category: 'Belleza',
      brand: 'Glow',
      sold: 30,
      originalPrice: 1500,
      price: 1200,
    },
    {
      id: '3',
      name: 'Tenis Blancos',
      category: 'Moda',
      brand: 'Urban',
      sold: 20,
      originalPrice: 2000,
      price: 1800,
    },
  ];

  const rustSerum = rustCore.rankCatalogProductsRust('serum', sample);
  const jsSerum = catalogCore.filterAndRankCatalog(sample, { query: 'serum' }).exact;
  assert.deepEqual(
    jsSerum.map((p) => p.id),
    rustSerum.map((p) => p.id)
  );
  assert.equal(jsSerum[0]._searchScore, rustSerum[0]._rustScore);

  const rustTypo = rustCore.rankCatalogProductsRust('teniz', sample);
  const jsTypo = catalogCore.filterAndRankCatalog(sample, { query: 'teniz' }).exact;
  assert.deepEqual(
    jsTypo.map((p) => p.id),
    rustTypo.map((p) => p.id)
  );
  assert.equal(jsTypo[0]._searchScore, rustTypo[0]._rustScore);

  assert.equal(catalogCore.scoreProductRelevance('serum', sample[0]), 0);
});

test('4. filterAndRankCatalog soporta onlyDeals, orden newest con ISO strings, freeShipping real y búsqueda sin tildes', () => {
  const products = [
    {
      id: 'old-deal',
      name: 'Audífonos Inalámbricos',
      category: 'Electrónica',
      price: 800,
      original_price: 1600,
      created_at: '2026-10-01T10:00:00Z',
      free_shipping: false,
      status: 'approved',
    },
    {
      id: 'new-nodeal',
      name: 'Cargador Rápido',
      category: 'Electrónica',
      description: 'Incluye cable para audífonos y teléfonos',
      price: 2000,
      created_at: '2026-12-08T10:00:00Z',
      free_shipping: false,
      status: 'approved',
    },
    {
      id: 'mid-freeship',
      name: 'Funda MagSafe',
      category: 'Accesorios',
      price: 600,
      original_price: 800,
      created_at: '2026-11-15T10:00:00Z',
      free_shipping: true,
      status: 'approved',
    },
    {
      id: 'hidden-draft',
      name: 'Audífonos Borrador',
      category: 'Electrónica',
      price: 500,
      original_price: 1000,
      created_at: '2026-12-09T10:00:00Z',
      status: 'draft',
    },
  ];

  // onlyDeals excluye el borrador y los productos sin originalPrice > price
  const deals = catalogCore.filterAndRankCatalog(products, {
    onlyDeals: true,
    sort: 'discount',
  }).items;
  assert.deepEqual(
    deals.map((p) => p.id),
    ['old-deal', 'mid-freeship']
  );

  // Orden newest compara timestamps reales sin NaN
  const newest = catalogCore.filterAndRankCatalog(products, { sort: 'newest' }).items;
  assert.deepEqual(
    newest.map((p) => p.id),
    ['new-nodeal', 'mid-freeship', 'old-deal']
  );

  // freeShipping respeta flag real y no asume umbral fijo RD$ 1500
  const freeOnly = catalogCore.filterAndRankCatalog(products, { freeShipping: true }).items;
  assert.deepEqual(
    freeOnly.map((p) => p.id),
    ['mid-freeship']
  );

  // Búsqueda sin tilde encuentra exacto en título y similar en descripción
  const search = catalogCore.filterAndRankCatalog(products, { query: 'audifonos' });
  assert.deepEqual(
    search.exact.map((p) => p.id),
    ['old-deal']
  );
  assert.deepEqual(
    search.similar.map((p) => p.id),
    ['new-nodeal']
  );
});

test('5. normalizePublicVendor elimina campos privados y rechaza URLs no HTTPS', () => {
  const vendor = catalogCore.normalizePublicVendor({
    id: 'vend-1',
    store_name: 'Tienda <em>Caribe</em>',
    email: 'privado@tienda.do',
    rnc: '101019921',
    phone: '8095550000',
    logo_url: 'javascript:alert(1)',
    banner_url: 'https://cdn.schopy.app/banner.webp',
    city: 'Santiago',
    verified: true,
    is_top_store: true,
  });

  assert.equal(vendor.store_name, 'Tienda Caribe');
  assert.equal(vendor.logo_url, '');
  assert.equal(vendor.banner_url, 'https://cdn.schopy.app/banner.webp');
  assert.equal(vendor.city, 'Santiago');
  assert.equal(Object.prototype.hasOwnProperty.call(vendor, 'email'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(vendor, 'rnc'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(vendor, 'phone'), false);
});

test('6. createCatalogService.fetchCatalogPage filtra no aprobados y prehidrata tiendas en lote', async () => {
  const adapter = createInMemoryCatalogAdapter({
    products: [
      { id: 'p1', title: 'Tenis A', price: 1200, vendor_id: 'v1', status: 'approved' },
      { id: 'p2', title: 'Gorra Pendiente', price: 500, vendor_id: 'v1', status: 'pending' },
      { id: 'p3', title: 'Camisa B', price: 900, vendor_id: 'v2', status: 'active' },
    ],
    vendors: [
      { id: 'v1', store_name: 'Urban RD', verified: true },
      { id: 'v2', store_name: 'Moda Cibao', verified: true },
    ],
  });
  const service = createCatalogService({ catalogPort: adapter });

  const page = await service.fetchCatalogPage({ page: 0, limit: 24 });
  assert.deepEqual(
    page.items.map((p) => p.id),
    ['p1', 'p3']
  );

  // Esperar un microturno por el prefetch batch no bloqueante
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(adapter.stats.fetchVendorsBatchCalls, 1);
  assert.equal(service.getCachedVendor('v1')?.store_name, 'Urban RD');
  assert.equal(service.getCachedVendor('v2')?.store_name, 'Moda Cibao');
});

test('7. createCatalogService.searchCatalog encuentra productos más allá de los 24 locales', async () => {
  const allProducts = Array.from({ length: 30 }, (_, idx) => ({
    id: `p-${idx + 1}`,
    title: idx === 28 ? 'Teclado Mecánico RGB' : `Artículo ${idx + 1}`,
    category: 'Electrónica',
    price: 2500,
    vendor_id: 'v1',
    status: 'approved',
  }));
  const adapter = createInMemoryCatalogAdapter({ products: allProducts });
  const service = createCatalogService({ catalogPort: adapter });

  const firstPage = await service.fetchCatalogPage({ page: 0, limit: 24 });
  assert.equal(firstPage.items.some((p) => p.id === 'p-29'), false);

  const searchRes = await service.searchCatalog({
    query: 'teclado mecanico',
    localProducts: firstPage.items,
  });
  assert.equal(adapter.stats.searchProductsCalls, 1);
  assert.equal(searchRes.exact[0]?.id, 'p-29');
});

test('8. createCatalogService.fetchProductById resuelve bajo demanda y rechaza productos no aprobados', async () => {
  const adapter = createInMemoryCatalogAdapter({
    products: [
      { id: 'deep-1', title: 'Mochila Escolar', price: 1100, vendor_id: 'v1', status: 'approved' },
      { id: 'rej-1', title: 'Producto Rechazado', price: 900, vendor_id: 'v1', status: 'rejected' },
    ],
  });
  const service = createCatalogService({ catalogPort: adapter });

  const okProd = await service.fetchProductById('deep-1');
  assert.equal(okProd?.name, 'Mochila Escolar');
  assert.equal(adapter.stats.fetchProductByIdCalls, 1);

  // Segunda lectura usa caché interna sin volver a llamar al adaptador
  const cachedProd = await service.fetchProductById('deep-1');
  assert.equal(cachedProd?.id, 'deep-1');
  assert.equal(adapter.stats.fetchProductByIdCalls, 1);

  const hiddenProd = await service.fetchProductById('rej-1');
  assert.equal(hiddenProd, null);
});

test('9. createCatalogService.fetchVendorProducts retorna todo el catálogo aprobado de la tienda', async () => {
  const adapter = createInMemoryCatalogAdapter({
    products: [
      { id: 'a1', title: 'Zapato 1', price: 2000, vendor_id: 'v-store', status: 'approved' },
      { id: 'a2', title: 'Zapato B', price: 2100, vendor_id: 'v-store', status: 'paused' },
      { id: 'b1', title: 'Otro', price: 1500, vendor_id: 'v-other', status: 'approved' },
    ],
  });
  const service = createCatalogService({ catalogPort: adapter });

  const list = await service.fetchVendorProducts('v-store');
  assert.deepEqual(
    list.map((p) => p.id),
    ['a1']
  );
  assert.equal(adapter.stats.fetchVendorProductsCalls, 1);
});

test('10. createCatalogService.fetchVendorsBatch deduplica, cachea y respeta expiración TTL', async () => {
  let clock = 1_000_000;
  const adapter = createInMemoryCatalogAdapter({
    vendors: [
      { id: 'v1', store_name: 'Tienda Uno', city: 'Santo Domingo' },
      { id: 'v2', store_name: 'Tienda Dos', city: 'La Vega' },
    ],
  });
  const service = createCatalogService({
    catalogPort: adapter,
    vendorCacheTtlMs: 5000,
    now: () => clock,
  });

  const batch1 = await service.fetchVendorsBatch(['v1', 'v1', 'v2', 'invalid id']);
  assert.equal(batch1.v1?.store_name, 'Tienda Uno');
  assert.equal(batch1.v2?.store_name, 'Tienda Dos');
  assert.equal(adapter.stats.fetchVendorsBatchCalls, 1);

  // Dentro del TTL no vuelve a consultar el adaptador
  clock += 2000;
  await service.fetchVendorsBatch(['v1', 'v2']);
  assert.equal(adapter.stats.fetchVendorsBatchCalls, 1);

  // Expirado el TTL consulta nuevamente
  clock += 6000;
  await service.fetchVendorsBatch(['v1']);
  assert.equal(adapter.stats.fetchVendorsBatchCalls, 2);
});

test('11. functions/index.js getCatalogPage usa catalogCore para visibilidad y descuentos', () => {
  const fnSrc = fs.readFileSync(path.join(ROOT, 'functions', 'index.js'), 'utf8');
  assert.ok(fnSrc.includes("require('./security/catalogCore')"));
  assert.ok(fnSrc.includes('catalogCore.PUBLIC_STATUS_POSTGREST_OR'));
  assert.ok(fnSrc.includes('catalogCore.isProductPubliclyVisible'));
  assert.ok(fnSrc.includes('catalogCore.computeEffectiveDiscount'));
});

test('12. Paridad 1:1 de catalogCore.js entre Schopy y SchopyAdmin', () => {
  const appCore = fs.readFileSync(path.join(ROOT, 'functions', 'security', 'catalogCore.js'), 'utf8');
  const adminCorePath = path.resolve(ROOT, '..', 'SchopyAdmin', 'functions', 'security', 'catalogCore.js');
  assert.ok(fs.existsSync(adminCorePath), 'Debe existir espejo en SchopyAdmin');
  const adminCore = fs.readFileSync(adminCorePath, 'utf8');
  assert.equal(
    appCore.replace(/\r\n/g, '\n').trimEnd(),
    adminCore.replace(/\r\n/g, '\n').trimEnd()
  );
});
