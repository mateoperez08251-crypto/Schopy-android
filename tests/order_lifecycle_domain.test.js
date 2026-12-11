'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const orderLifecycleCore = require('../functions/security/orderLifecycleCore');
const { createOrderAfterSalesService } = require('../src/domain/orderAfterSalesCore');
const { createInMemoryAfterSalesAdapter } = require('../src/adapters/inMemoryAfterSalesAdapter');

const ROOT = path.resolve(__dirname, '..');
const ADMIN_ROOT = 'D:\\SchopyAdmin';
const DAY_MS = 24 * 60 * 60 * 1000;

const BASE_ORDER = {
  id: 'SCH-ABCD1234',
  orderNumber: 'SCH-ABCD1234',
  userId: 'user-owner-1',
  customer: { uid: 'user-owner-1', name: 'Ana Gómez', email: 'ana@schopy.app' },
  status: 'pending',
  paymentStatus: 'pending_verification',
  total: 3200,
  estimatedDays: 2,
  carrier: 'Express Metro RD',
  items: [
    { id: 'p1', name: 'Tenis Urban RD', price: 2000, quantity: 1, size: '40', color: 'Negro', vendorId: 'v1' },
    { id: 'p2', name: 'Gorra Clásica', price: 600, quantity: 2, size: 'Única', vendorId: 'v1' },
  ],
};

test('1. normalizeOrderStatus unifica alias de tienda, courier y español sin confundir returned con cancelled', () => {
  assert.equal(orderLifecycleCore.normalizeOrderStatus('pendiente'), 'pending');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('confirmed'), 'paid');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('packed'), 'processing');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('preparing'), 'processing');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('ready'), 'ready_for_pickup');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('shipping'), 'in_transit');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('shipped'), 'in_transit');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('en camino'), 'in_transit');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('entregado'), 'delivered');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('returned'), 'refunded');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('devuelto'), 'refunded');
  assert.equal(orderLifecycleCore.normalizeOrderStatus('cancelado'), 'cancelled');
});

test('2. projectOrderLifecycle proyecta pending en paso 0 (nunca en camino), in_transit en paso 2 y terminales en null', () => {
  const pPending = orderLifecycleCore.projectOrderLifecycle(BASE_ORDER);
  assert.equal(pPending.canonicalStatus, 'pending');
  assert.equal(pPending.stepIndex, 0);
  assert.equal(pPending.isActive, true);
  assert.equal(pPending.isInTransit, false);
  assert.equal(pPending.bannerTitle.toLowerCase().includes('en camino'), false);
  assert.ok(pPending.bannerTitle.includes('recibido'));

  const pProc = orderLifecycleCore.projectOrderLifecycle({ ...BASE_ORDER, status: 'ready_for_pickup' });
  assert.equal(pProc.stepIndex, 1);

  const pTransit = orderLifecycleCore.projectOrderLifecycle({ ...BASE_ORDER, status: 'shipping' });
  assert.equal(pTransit.canonicalStatus, 'in_transit');
  assert.equal(pTransit.stepIndex, 2);
  assert.equal(pTransit.isInTransit, true);
  assert.ok(pTransit.bannerTitle.toLowerCase().includes('en camino'));

  const pCancelled = orderLifecycleCore.projectOrderLifecycle({ ...BASE_ORDER, status: 'cancelled' });
  assert.equal(pCancelled.stepIndex, null);
  assert.equal(pCancelled.isActive, false);
  assert.equal(pCancelled.statusLabel, 'Cancelado');

  const pRefunded = orderLifecycleCore.projectOrderLifecycle({ ...BASE_ORDER, status: 'returned' });
  assert.equal(pRefunded.canonicalStatus, 'refunded');
  assert.equal(pRefunded.stepIndex, null);
  assert.equal(pRefunded.statusLabel, 'Reembolsado');
});

test('3. projectOrderLifecycle nunca inventa CE-809 ni TRK- cuando no hay trackingCode real', () => {
  const noTrack = orderLifecycleCore.projectOrderLifecycle(BASE_ORDER);
  assert.equal(noTrack.trackingCode, null);
  assert.equal(noTrack.trackingDisplay, 'Guía por asignar');

  const withTrack = orderLifecycleCore.projectOrderLifecycle({
    ...BASE_ORDER,
    trackingCode: 'RD-EXP-778899',
  });
  assert.equal(withTrack.trackingCode, 'RD-EXP-778899');
  assert.equal(withTrack.trackingDisplay, 'RD-EXP-778899');
});

test('4. projectOrderLifecycle proyecta estado real de pago y ETA desde estimatedDays', () => {
  const pendingPay = orderLifecycleCore.projectOrderLifecycle(BASE_ORDER);
  assert.equal(pendingPay.paymentStatus, 'pending_verification');
  assert.equal(pendingPay.paymentLabel, 'Pendiente de verificación');
  assert.equal(pendingPay.totalLabel, 'Total a verificar');
  assert.equal(pendingPay.etaLabel, 'Entrega estimada: 2 día(s)');

  const paidOrder = orderLifecycleCore.projectOrderLifecycle({
    ...BASE_ORDER,
    status: 'delivered',
    paymentStatus: 'paid',
    estimatedDays: 1,
  });
  assert.equal(paidOrder.paymentLabel, 'Pagado');
  assert.equal(paidOrder.totalLabel, 'Total pagado');
  assert.equal(paidOrder.etaLabel, 'Entrega estimada: 1 día(s)');
});

test('5. Elegibilidad de cancelación y devolución respeta ventana exacta de 30 días y solicitudes activas', () => {
  const now = 1_700_000_000_000;
  const day30 = orderLifecycleCore.projectOrderLifecycle(
    { ...BASE_ORDER, status: 'delivered', deliveredAt: now - 30 * DAY_MS },
    now
  );
  assert.equal(day30.canReturn, true);
  assert.equal(day30.canCancel, false);

  const day31 = orderLifecycleCore.projectOrderLifecycle(
    { ...BASE_ORDER, status: 'delivered', deliveredAt: now - 31 * DAY_MS },
    now
  );
  assert.equal(day31.withinReturnWindow, false);
  assert.equal(day31.canReturn, false);

  const openCancel = orderLifecycleCore.projectOrderLifecycle(
    { ...BASE_ORDER, status: 'in_transit', cancellationStatus: 'requested' },
    now
  );
  assert.equal(openCancel.canCancel, false);
  assert.equal(openCancel.postSaleBadge, 'Cancelación en revisión');

  const openReturn = orderLifecycleCore.projectOrderLifecycle(
    { ...BASE_ORDER, status: 'delivered', deliveredAt: now - 2 * DAY_MS, returnStatus: 'requested' },
    now
  );
  assert.equal(openReturn.canReturn, false);
  assert.equal(openReturn.postSaleBadge, 'Devolución solicitada');
});

test('6. evaluateCancellationRequest distingue automática vs revisión y rechaza accesos indebidos', () => {
  const autoRes = orderLifecycleCore.evaluateCancellationRequest({
    order: { ...BASE_ORDER, status: 'processing' },
    requesterUid: 'user-owner-1',
    reason: 'Cambié de opinión',
  });
  assert.equal(autoRes.ok, true);
  assert.equal(autoRes.mode, 'automatic');
  assert.equal(autoRes.nextStatus, 'cancelled');
  assert.equal(autoRes.cancellationStatus, 'approved');

  const reviewRes = orderLifecycleCore.evaluateCancellationRequest({
    order: { ...BASE_ORDER, status: 'shipping' },
    requesterUid: 'user-owner-1',
    reason: 'No estaré en casa',
  });
  assert.equal(reviewRes.ok, true);
  assert.equal(reviewRes.mode, 'review_required');
  assert.equal(reviewRes.cancellationStatus, 'requested');

  const otherUser = orderLifecycleCore.evaluateCancellationRequest({
    order: BASE_ORDER,
    requesterUid: 'attacker-uid',
  });
  assert.equal(otherUser.ok, false);

  const alreadyDelivered = orderLifecycleCore.evaluateCancellationRequest({
    order: { ...BASE_ORDER, status: 'delivered' },
    requesterUid: 'user-owner-1',
  });
  assert.equal(alreadyDelivered.ok, false);
});

test('7. evaluateReturnRequest calcula reembolso autoritativo, separa photos/evidence y aplica 30 días + HTTPS', () => {
  const now = 1_700_000_000_000;
  const deliveredOrder = { ...BASE_ORDER, status: 'delivered', deliveredAt: now - 5 * DAY_MS };

  const okRet = orderLifecycleCore.evaluateReturnRequest({
    order: deliveredOrder,
    requesterUid: 'user-owner-1',
    items: [{ id: 'p2' }],
    reason: 'Llegó incompleto',
    description: 'Faltó una gorra en el paquete',
    refundMethod: 'original_payment',
    pickupMethod: 'pickup',
    evidence: [
      { url: 'https://firebasestorage.googleapis.com/v0/b/schopy/o/img1.jpg', kind: 'image' },
      { url: 'https://firebasestorage.googleapis.com/v0/b/schopy/o/vid1.mp4', kind: 'video' },
    ],
    now,
  });

  assert.equal(okRet.ok, true);
  assert.equal(okRet.returnRecord.estimatedRefund, 1200); // 600 * 2
  assert.equal(okRet.returnRecord.photos.length, 1);
  assert.equal(okRet.returnRecord.evidence.length, 2);
  assert.equal(okRet.returnRecord.status, 'requested');
  assert.equal(okRet.returnRecord.vendorId, 'v1');

  const badUrl = orderLifecycleCore.evaluateReturnRequest({
    order: deliveredOrder,
    requesterUid: 'user-owner-1',
    items: [{ id: 'p1' }],
    reason: 'Producto dañado',
    evidence: [{ url: 'javascript:alert(1)', kind: 'image' }],
    now,
  });
  assert.equal(badUrl.ok, false);

  const expired = orderLifecycleCore.evaluateReturnRequest({
    order: { ...BASE_ORDER, status: 'delivered', deliveredAt: now - 35 * DAY_MS },
    requesterUid: 'user-owner-1',
    items: [{ id: 'p1' }],
    reason: 'Producto dañado',
    now,
  });
  assert.equal(expired.ok, false);
});

test('8. createOrderAfterSalesService con adaptador en memoria ejecuta cancelación real y bloquea no elegibles', async () => {
  const adapter = createInMemoryAfterSalesAdapter({ uid: 'user-owner-1' });
  const service = createOrderAfterSalesService(adapter.ports);

  const resAuto = await service.submitCancellation({
    order: { ...BASE_ORDER, status: 'pending' },
    reason: 'Pedido duplicado',
  });
  assert.equal(resAuto.ok, true);
  assert.equal(resAuto.mode, 'automatic');
  assert.equal(adapter.getCancelCalls().length, 1);

  const blocked = await service.submitCancellation({
    order: { ...BASE_ORDER, status: 'delivered' },
    reason: 'Tarde',
  });
  assert.equal(blocked.ok, false);
  assert.equal(adapter.getCancelCalls().length, 1);
});

test('9. createOrderAfterSalesService sube evidencias antes de persistir devolución y aborta si falla upload', async () => {
  const now = Date.now();
  const deliveredOrder = { ...BASE_ORDER, status: 'delivered', deliveredAt: now - 2 * DAY_MS };
  const adapter = createInMemoryAfterSalesAdapter({ uid: 'user-owner-1' });
  const service = createOrderAfterSalesService(adapter.ports);

  const ok = await service.submitReturn({
    order: deliveredOrder,
    selectedItems: [{ id: 'p1' }],
    reason: 'Talla incorrecta',
    description: 'Necesito una talla menos',
    refundMethod: 'store_credit',
    pickupMethod: 'branch',
    mediaFiles: [{ id: 'm1', uri: 'file:///tmp/photo.jpg', kind: 'image' }],
  });
  assert.equal(ok.ok, true);
  assert.equal(adapter.getUploadedFiles().length, 1);
  assert.equal(adapter.getReturnCalls().length, 1);
  assert.equal(adapter.getReturnCalls()[0].evidence[0].url.startsWith('https://'), true);

  adapter.failNextUpload();
  const failed = await service.submitReturn({
    order: deliveredOrder,
    selectedItems: [{ id: 'p1' }],
    reason: 'Producto dañado',
    mediaFiles: [{ id: 'm2', uri: 'file:///tmp/photo2.jpg', kind: 'image' }],
  });
  assert.equal(failed.ok, false);
  assert.equal(adapter.getReturnCalls().length, 1);
});

test('10. firestore.rules y storage.rules aseguran creación server-only en returns y evidencia img/video segura', () => {
  const fsRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.match(fsRules, /match \/returns\/\{returnId\}[\s\S]*allow create:\s*if false;/);

  const stRules = fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8');
  assert.match(stRules, /match \/returns\/\{userId\}\/\{orderId\}\/\{fileName\}[\s\S]*isSafeVideo\(\)/);
});

test('11. functions/index.js expone requestOrderCancellation y requestOrderReturn usando orderLifecycleCore', () => {
  const fnSrc = fs.readFileSync(path.join(ROOT, 'functions', 'index.js'), 'utf8');
  assert.ok(fnSrc.includes('exports.requestOrderCancellation'));
  assert.ok(fnSrc.includes('exports.requestOrderReturn'));
  assert.ok(fnSrc.includes('orderLifecycleCore'));
});

test('12. Paridad 1:1 de orderLifecycleCore.js entre Schopy y SchopyAdmin', () => {
  const schopySrc = fs.readFileSync(path.join(ROOT, 'functions', 'security', 'orderLifecycleCore.js'), 'utf8');
  const adminPath = path.join(ADMIN_ROOT, 'functions', 'security', 'orderLifecycleCore.js');
  assert.equal(fs.existsSync(adminPath), true, 'Falta espejo orderLifecycleCore.js en SchopyAdmin');
  const adminSrc = fs.readFileSync(adminPath, 'utf8');
  assert.equal(
    schopySrc.replace(/\r\n/g, '\n').trimEnd(),
    adminSrc.replace(/\r\n/g, '\n').trimEnd()
  );
});

