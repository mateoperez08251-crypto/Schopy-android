'use strict';

/**
 * Schopy — Módulo Profundo Puro del Ciclo de Vida de Órdenes y Postventa (RMA / Cancelaciones).
 *
 * Cero E/S y cero dependencias exclusivas de Node/React Native para compartir las mismas reglas
 * entre la app móvil, Cloud Functions, Firestore Rules y SchopyAdmin.
 */

const RETURN_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const RETURN_WINDOW_MS = RETURN_WINDOW_DAYS * DAY_MS;
const MAX_RETURN_EVIDENCE = 6;

const CANONICAL_ORDER_STATUSES = [
  'pending',
  'paid',
  'processing',
  'ready_for_pickup',
  'in_transit',
  'delivered',
  'delivery_failed',
  'cancelled',
  'refunded',
];

const CANONICAL_RETURN_STATUSES = [
  'requested',
  'approved',
  'pickup_scheduled',
  'received',
  'refunded',
  'rejected',
];

const VALID_REFUND_METHODS = ['original_payment', 'store_credit'];
const VALID_PICKUP_METHODS = ['pickup', 'branch'];

const STATUS_ALIASES = {
  pending: 'pending',
  pendiente: 'pending',
  created: 'pending',
  recibido: 'pending',
  paid: 'paid',
  pagado: 'paid',
  confirmed: 'paid',
  confirmado: 'paid',
  processing: 'processing',
  procesando: 'processing',
  preparing: 'processing',
  preparando: 'processing',
  packed: 'processing',
  empaquetado: 'processing',
  ready: 'ready_for_pickup',
  listo: 'ready_for_pickup',
  ready_for_pickup: 'ready_for_pickup',
  shipping: 'in_transit',
  shipped: 'in_transit',
  in_transit: 'in_transit',
  en_camino: 'in_transit',
  'en camino': 'in_transit',
  camino: 'in_transit',
  enviado: 'in_transit',
  delivered: 'delivered',
  entregado: 'delivered',
  completed: 'delivered',
  completado: 'delivered',
  delivery_failed: 'delivery_failed',
  fallido: 'delivery_failed',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  cancelado: 'cancelled',
  refunded: 'refunded',
  reembolsado: 'refunded',
  returned: 'refunded',
  devuelto: 'refunded',
};

const OPEN_RETURN_STATUSES = new Set(['requested', 'approved', 'pickup_scheduled', 'received']);

function sanitizePlainText(raw, maxLen = 500) {
  let clean = String(raw ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ');
  let prev;
  do {
    prev = clean;
    clean = clean.replace(/<[^>]*>/g, '');
  } while (clean !== prev);
  return clean.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function normalizeOrderStatus(rawStatus) {
  const key = String(rawStatus || '')
    .trim()
    .toLowerCase();
  return STATUS_ALIASES[key] || 'pending';
}

function normalizePaymentStatus(rawPaymentStatus, canonicalOrderStatus) {
  if (canonicalOrderStatus === 'refunded') return 'refunded';
  const key = String(rawPaymentStatus || '')
    .trim()
    .toLowerCase();
  if (key === 'paid' || key === 'pagado' || key === 'verified') return 'paid';
  if (key === 'failed' || key === 'fallido' || key === 'rejected') return 'failed';
  if (key === 'refunded' || key === 'reembolsado') return 'refunded';
  if (key === 'pending_verification' || key === 'pending') return 'pending_verification';
  if (canonicalOrderStatus === 'paid') return 'paid';
  return 'pending_verification';
}

function extractOrderTimestampMs(rawTs) {
  if (rawTs == null) return null;
  if (typeof rawTs === 'number' && Number.isFinite(rawTs)) return rawTs;
  if (typeof rawTs === 'string') {
    const parsed = Date.parse(rawTs);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (typeof rawTs === 'object') {
    if (typeof rawTs.toMillis === 'function') {
      const ms = rawTs.toMillis();
      return Number.isFinite(ms) ? ms : null;
    }
    const secs = rawTs.seconds ?? rawTs._seconds;
    if (typeof secs === 'number' && Number.isFinite(secs)) {
      return secs * 1000;
    }
  }
  return null;
}

function resolveStepIndex(canonicalStatus) {
  switch (canonicalStatus) {
    case 'pending':
    case 'paid':
      return 0;
    case 'processing':
    case 'ready_for_pickup':
      return 1;
    case 'in_transit':
    case 'delivery_failed':
      return 2;
    case 'delivered':
      return 3;
    default:
      return null;
  }
}

function resolveStatusLabel(canonicalStatus) {
  switch (canonicalStatus) {
    case 'pending':
      return 'Recibido';
    case 'paid':
      return 'Pago confirmado';
    case 'processing':
      return 'Preparando pedido';
    case 'ready_for_pickup':
      return 'Listo para despacho';
    case 'in_transit':
      return 'En camino RD';
    case 'delivery_failed':
      return 'Reintento de entrega';
    case 'delivered':
      return 'Entregado';
    case 'cancelled':
      return 'Cancelado';
    case 'refunded':
      return 'Reembolsado';
    default:
      return 'Recibido';
  }
}

function resolveBannerTitle(canonicalStatus, shortId) {
  switch (canonicalStatus) {
    case 'pending':
    case 'paid':
      return `Pedido #${shortId} recibido`;
    case 'processing':
      return `Pedido #${shortId} en preparación`;
    case 'ready_for_pickup':
      return `Pedido #${shortId} listo para envío`;
    case 'in_transit':
      return `Pedido #${shortId} en camino`;
    case 'delivery_failed':
      return `Reintento de entrega · #${shortId}`;
    case 'delivered':
      return `Pedido #${shortId} entregado`;
    case 'cancelled':
      return `Pedido #${shortId} cancelado`;
    case 'refunded':
      return `Pedido #${shortId} reembolsado`;
    default:
      return `Pedido #${shortId}`;
  }
}

function resolvePostSaleBadge(cancellationStatus, returnStatus) {
  if (cancellationStatus === 'requested') return 'Cancelación en revisión';
  switch (returnStatus) {
    case 'requested':
      return 'Devolución solicitada';
    case 'approved':
      return 'Devolución aprobada';
    case 'pickup_scheduled':
      return 'Recogida programada';
    case 'received':
      return 'Devolución recibida';
    case 'refunded':
      return 'Reembolsado';
    case 'rejected':
      return 'Devolución rechazada';
    default:
      return null;
  }
}

function projectOrderLifecycle(order, now = Date.now()) {
  const safeOrder = order && typeof order === 'object' ? order : {};
  const canonicalStatus = normalizeOrderStatus(safeOrder.status);
  const shortId = String(safeOrder.orderNumber || safeOrder.id || 'SCH-0000')
    .slice(0, 8)
    .toUpperCase();

  const isDelivered = canonicalStatus === 'delivered';
  const isCancelled = canonicalStatus === 'cancelled';
  const isRefunded = canonicalStatus === 'refunded';
  const isTerminal = isDelivered || isCancelled || isRefunded;
  const isActive = !isTerminal;
  const isInTransit = canonicalStatus === 'in_transit' || canonicalStatus === 'delivery_failed';

  const paymentStatus = normalizePaymentStatus(safeOrder.paymentStatus, canonicalStatus);
  const paymentLabel =
    paymentStatus === 'paid'
      ? 'Pagado'
      : paymentStatus === 'failed'
      ? 'Pago fallido'
      : paymentStatus === 'refunded'
      ? 'Reembolsado'
      : 'Pendiente de verificación';
  const totalLabel =
    paymentStatus === 'paid'
      ? 'Total pagado'
      : paymentStatus === 'refunded'
      ? 'Total reembolsado'
      : 'Total a verificar';

  const rawTracking = String(safeOrder.trackingCode || safeOrder.trackingNumber || '').trim();
  const trackingCode = rawTracking || null;
  const trackingDisplay = trackingCode || 'Guía por asignar';
  const carrierName =
    String(safeOrder.carrier || safeOrder.shipping?.courier || '').trim() ||
    'Empresa registrada asignada';

  const rawEta = String(safeOrder.etaText || safeOrder.eta || '').trim();
  const estDays = Number(safeOrder.estimatedDays ?? safeOrder.shippingQuote?.estimatedDays ?? 0);
  const etaLabel = rawEta
    ? rawEta
    : Number.isFinite(estDays) && estDays > 0
    ? `Entrega estimada: ${Math.round(estDays)} día(s)`
    : 'Entrega según empresa asignada';

  const cancellationStatus = safeOrder.cancellationStatus
    ? String(safeOrder.cancellationStatus).trim().toLowerCase()
    : null;
  const hasOpenCancellation = cancellationStatus === 'requested';

  const returnStatus = safeOrder.returnStatus
    ? String(safeOrder.returnStatus).trim().toLowerCase()
    : null;
  const hasOpenReturn = Boolean(returnStatus && OPEN_RETURN_STATUSES.has(returnStatus));

  const postSaleBadge = resolvePostSaleBadge(cancellationStatus, returnStatus);

  const cancellationMode = isTerminal
    ? 'not_allowed'
    : isInTransit
    ? 'review_required'
    : 'automatic';
  const canCancel = !isTerminal && !hasOpenCancellation;

  const deliveredMs = extractOrderTimestampMs(
    safeOrder.deliveredAt ?? safeOrder.updatedAt ?? safeOrder.createdAt
  );
  const daysSinceDelivered =
    deliveredMs !== null
      ? now >= deliveredMs
        ? Math.floor((now - deliveredMs) / DAY_MS)
        : 0
      : null;
  const withinReturnWindow =
    isDelivered && (daysSinceDelivered === null || daysSinceDelivered <= RETURN_WINDOW_DAYS);
  const canReturn =
    isDelivered && withinReturnWindow && !hasOpenReturn && returnStatus !== 'refunded';

  return {
    shortId,
    canonicalStatus,
    statusLabel: resolveStatusLabel(canonicalStatus),
    bannerTitle: resolveBannerTitle(canonicalStatus, shortId),
    stepIndex: resolveStepIndex(canonicalStatus),
    isActive,
    isTerminal,
    isDelivered,
    isCancelled,
    isRefunded,
    isInTransit,
    paymentStatus,
    paymentLabel,
    totalLabel,
    trackingCode,
    trackingDisplay,
    carrierName,
    etaLabel,
    cancellationStatus,
    hasOpenCancellation,
    returnStatus,
    hasOpenReturn,
    postSaleBadge,
    cancellationMode,
    canCancel,
    daysSinceDelivered,
    withinReturnWindow,
    canReturn,
    returnWindowDays: RETURN_WINDOW_DAYS,
  };
}

function isOrderOwnedBy(order, requesterUid) {
  if (!order || !requesterUid) return false;
  return order.userId === requesterUid || order.customer?.uid === requesterUid;
}

function evaluateCancellationRequest({ order, requesterUid, reason = '', now = Date.now() } = {}) {
  if (!order || !order.id) {
    return { ok: false, error: 'Orden no encontrada.' };
  }
  if (!isOrderOwnedBy(order, requesterUid)) {
    return { ok: false, error: 'No tienes permiso para modificar esta orden.' };
  }

  const projection = projectOrderLifecycle(order, now);
  if (projection.hasOpenCancellation) {
    return { ok: false, error: 'Ya existe una solicitud de cancelación en revisión.' };
  }
  if (projection.isDelivered) {
    return {
      ok: false,
      error: 'Esta orden ya fue entregada. Puedes iniciar una devolución dentro de 30 días.',
    };
  }
  if (projection.isCancelled || projection.isRefunded) {
    return { ok: false, error: 'Esta orden ya fue cancelada o reembolsada.' };
  }

  const cleanReason = sanitizePlainText(reason, 200) || 'Solicitado por el comprador';
  if (projection.cancellationMode === 'review_required') {
    return {
      ok: true,
      mode: 'review_required',
      nextStatus: projection.canonicalStatus,
      cancellationStatus: 'requested',
      reason: cleanReason,
    };
  }

  return {
    ok: true,
    mode: 'automatic',
    nextStatus: 'cancelled',
    cancellationStatus: 'approved',
    reason: cleanReason,
  };
}

function isSafeHttpsUrl(rawUrl) {
  return typeof rawUrl === 'string' && /^https:\/\/.+/i.test(rawUrl.trim());
}

function evaluateReturnRequest({
  order,
  requesterUid,
  items = [],
  reason = '',
  description = '',
  hasOriginalPack = true,
  hasTags = true,
  refundMethod = 'original_payment',
  pickupMethod = 'pickup',
  evidence = [],
  hasActiveReturnRecord = false,
  now = Date.now(),
} = {}) {
  if (!order || !order.id) {
    return { ok: false, error: 'Orden no encontrada.' };
  }
  if (!isOrderOwnedBy(order, requesterUid)) {
    return { ok: false, error: 'No tienes permiso para devolver artículos de esta orden.' };
  }

  const projection = projectOrderLifecycle(order, now);
  if (!projection.isDelivered) {
    return { ok: false, error: 'Solo puedes devolver órdenes que ya fueron entregadas.' };
  }
  if (!projection.withinReturnWindow) {
    return {
      ok: false,
      error: `El plazo de devolución de ${RETURN_WINDOW_DAYS} días ha expirado.`,
    };
  }
  if (hasActiveReturnRecord || projection.hasOpenReturn || projection.returnStatus === 'refunded') {
    return { ok: false, error: 'Ya existe una devolución registrada para esta orden.' };
  }

  const cleanReason = sanitizePlainText(reason, 120);
  const cleanDescription = sanitizePlainText(description, 500);
  if (!cleanReason && !cleanDescription) {
    return { ok: false, error: 'Selecciona un motivo o describe el problema.' };
  }

  const safeRefundMethod = VALID_REFUND_METHODS.includes(refundMethod)
    ? refundMethod
    : 'original_payment';
  const safePickupMethod = VALID_PICKUP_METHODS.includes(pickupMethod) ? pickupMethod : 'pickup';

  const orderItems = Array.isArray(order.items) ? order.items : [];
  let matchedItems = [];
  let estimatedRefund = 0;

  if (orderItems.length > 0) {
    const requestedList = Array.isArray(items) ? items : [];
    const seenIds = new Set();
    for (const reqIt of requestedList) {
      const reqId = String(reqIt?.id || reqIt?.productId || '').trim();
      if (!reqId || seenIds.has(reqId)) continue;
      const found = orderItems.find(
        (oi) => String(oi?.id || oi?.productId || '').trim() === reqId
      );
      if (!found) continue;
      seenIds.add(reqId);
      const maxQty = Math.max(1, Math.floor(Number(found.quantity ?? found.qty ?? 1) || 1));
      const qty =
        reqIt?.quantity != null
          ? Math.max(1, Math.min(maxQty, Math.floor(Number(reqIt.quantity) || 1)))
          : maxQty;
      const unitPrice = Math.max(0, Number(found.price || 0) || 0);
      estimatedRefund += unitPrice * qty;
      matchedItems.push({
        id: reqId,
        productId: reqId,
        title: sanitizePlainText(found.title || found.name || 'Producto', 150),
        name: sanitizePlainText(found.name || found.title || 'Producto', 150),
        price: +unitPrice.toFixed(2),
        quantity: qty,
        qty,
        size: sanitizePlainText(found.size || '', 80),
        color: found.color ? sanitizePlainText(found.color, 60) : null,
        image: isSafeHttpsUrl(found.image) ? found.image.trim() : '',
        vendorId: found.vendorId || found.vendor_id || null,
      });
    }
    if (matchedItems.length === 0) {
      return { ok: false, error: 'Selecciona al menos un artículo válido de la orden.' };
    }
  } else {
    estimatedRefund = Math.max(0, Number(order.total || 0) || 0);
  }

  const rawEvidence = Array.isArray(evidence) ? evidence : [];
  if (rawEvidence.length > MAX_RETURN_EVIDENCE) {
    return { ok: false, error: `Máximo ${MAX_RETURN_EVIDENCE} archivos de evidencia.` };
  }

  const cleanEvidence = [];
  const photos = [];
  for (const ev of rawEvidence) {
    const url = typeof ev === 'string' ? ev.trim() : String(ev?.url || '').trim();
    if (!isSafeHttpsUrl(url)) {
      return { ok: false, error: 'Las evidencias deben usar una URL HTTPS válida.' };
    }
    const kind = ev?.kind === 'video' ? 'video' : 'image';
    cleanEvidence.push({ url, kind });
    if (kind === 'image') photos.push(url);
  }

  const vendorId =
    matchedItems.find((m) => m.vendorId)?.vendorId ||
    order.vendorId ||
    (Array.isArray(order.vendorIds) ? order.vendorIds[0] : null) ||
    null;

  return {
    ok: true,
    returnRecord: {
      orderId: order.id,
      customerId: requesterUid,
      customerName: sanitizePlainText(order.customer?.name || '', 100),
      customerEmail: sanitizePlainText(order.customer?.email || order.userEmail || '', 120),
      vendorId,
      items: matchedItems,
      status: 'requested',
      reason: cleanReason || 'Devolución solicitada',
      description: cleanDescription,
      hasOriginalPack: Boolean(hasOriginalPack),
      hasTags: Boolean(hasTags),
      refundMethod: safeRefundMethod,
      pickupMethod: safePickupMethod,
      estimatedRefund: +estimatedRefund.toFixed(2),
      photos,
      evidence: cleanEvidence,
    },
  };
}

module.exports = {
  RETURN_WINDOW_DAYS,
  RETURN_WINDOW_MS,
  MAX_RETURN_EVIDENCE,
  CANONICAL_ORDER_STATUSES,
  CANONICAL_RETURN_STATUSES,
  VALID_REFUND_METHODS,
  VALID_PICKUP_METHODS,
  sanitizePlainText,
  normalizeOrderStatus,
  normalizePaymentStatus,
  extractOrderTimestampMs,
  projectOrderLifecycle,
  evaluateCancellationRequest,
  evaluateReturnRequest,
};

