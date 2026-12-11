'use strict';

/**
 * Coordinador puro de acciones de postventa (cancelación y devolución persistidas)
 * desacoplado de Firebase/Storage mediante puertos (`authPort`, `apiPort`, `mediaPort`).
 */

const {
  projectOrderLifecycle,
  evaluateReturnRequest,
  sanitizePlainText,
} = require('../../functions/security/orderLifecycleCore');

function createOrderAfterSalesService({ authPort, apiPort, mediaPort }) {
  async function submitCancellation({ order, reason = '' } = {}) {
    if (!order || !order.id) {
      return { ok: false, error: 'Orden no válida.' };
    }
    const projection = projectOrderLifecycle(order);
    if (!projection.canCancel) {
      return {
        ok: false,
        error: projection.hasOpenCancellation
          ? 'Ya existe una solicitud de cancelación en revisión.'
          : projection.isDelivered
          ? 'Esta orden ya fue entregada. Puedes solicitar una devolución.'
          : 'Esta orden no puede cancelarse.',
      };
    }

    const session = await authPort.getSession();
    if (!session?.uid || !session?.idToken) {
      return { ok: false, error: 'Debes iniciar sesión para cancelar esta orden.' };
    }

    return apiPort.requestOrderCancellation(session.idToken, {
      orderId: order.id,
      reason: sanitizePlainText(reason, 200),
    });
  }

  async function submitReturn({
    order,
    selectedItems = [],
    reason = '',
    description = '',
    hasOriginalPack = true,
    hasTags = true,
    refundMethod = 'original_payment',
    pickupMethod = 'pickup',
    mediaFiles = [],
  } = {}) {
    if (!order || !order.id) {
      return { ok: false, error: 'Orden no válida.' };
    }

    const session = await authPort.getSession();
    if (!session?.uid || !session?.idToken) {
      return { ok: false, error: 'Debes iniciar sesión para solicitar una devolución.' };
    }

    const precheck = evaluateReturnRequest({
      order,
      requesterUid: session.uid,
      items: selectedItems,
      reason,
      description,
      hasOriginalPack,
      hasTags,
      refundMethod,
      pickupMethod,
      evidence: [],
    });
    if (!precheck.ok) {
      return precheck;
    }

    const uploadedEvidence = [];
    for (const file of Array.isArray(mediaFiles) ? mediaFiles : []) {
      try {
        const uploaded = await mediaPort.uploadReturnEvidence(session.uid, order.id, file);
        if (!uploaded?.url) {
          return { ok: false, error: 'No se pudo subir la evidencia seleccionada.' };
        }
        uploadedEvidence.push({
          url: uploaded.url,
          kind: uploaded.kind === 'video' ? 'video' : 'image',
        });
      } catch (err) {
        return {
          ok: false,
          error: err?.message || 'Error al subir los archivos de evidencia.',
        };
      }
    }

    return apiPort.requestOrderReturn(session.idToken, {
      orderId: order.id,
      items: precheck.returnRecord.items.map((it) => ({
        id: it.id,
        quantity: it.quantity,
      })),
      reason: precheck.returnRecord.reason,
      description: precheck.returnRecord.description,
      hasOriginalPack: precheck.returnRecord.hasOriginalPack,
      hasTags: precheck.returnRecord.hasTags,
      refundMethod: precheck.returnRecord.refundMethod,
      pickupMethod: precheck.returnRecord.pickupMethod,
      evidence: uploadedEvidence,
    });
  }

  return {
    submitCancellation,
    submitReturn,
  };
}

module.exports = {
  createOrderAfterSalesService,
};

