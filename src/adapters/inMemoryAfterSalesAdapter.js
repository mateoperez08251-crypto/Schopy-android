'use strict';

/**
 * Adaptador en memoria para probar `orderAfterSalesCore` sin Firebase ni Storage.
 */

const { normalizeOrderStatus } = require('../../functions/security/orderLifecycleCore');

function createInMemoryAfterSalesAdapter({ uid = 'user-owner-1', idToken = 'tok-test' } = {}) {
  let failUpload = false;
  const cancelCalls = [];
  const returnCalls = [];
  const uploadedFiles = [];

  const ports = {
    authPort: {
      getSession: async () => ({ uid, idToken }),
    },
    mediaPort: {
      uploadReturnEvidence: async (ownerUid, orderId, file) => {
        if (failUpload) {
          failUpload = false;
          throw new Error('Fallo de red al subir evidencia.');
        }
        const ext = file?.kind === 'video' ? 'mp4' : 'jpg';
        const url = `https://storage.schopy.test/returns/${ownerUid}/${orderId}/${uploadedFiles.length + 1}.${ext}`;
        const rec = { ownerUid, orderId, kind: file?.kind || 'image', url };
        uploadedFiles.push(rec);
        return { url, kind: rec.kind };
      },
    },
    apiPort: {
      requestOrderCancellation: async (token, payload) => {
        cancelCalls.push({ token, ...payload });
        const st = normalizeOrderStatus(payload.orderStatus || 'pending');
        const mode = st === 'in_transit' ? 'review_required' : 'automatic';
        return {
          ok: true,
          orderId: payload.orderId,
          mode,
          status: mode === 'automatic' ? 'cancelled' : st,
          cancellationStatus: mode === 'automatic' ? 'approved' : 'requested',
        };
      },
      requestOrderReturn: async (token, payload) => {
        returnCalls.push({ token, ...payload });
        return {
          ok: true,
          returnId: `DEV-${String(returnCalls.length).padStart(4, '0')}`,
          status: 'requested',
        };
      },
    },
  };

  return {
    ports,
    failNextUpload: () => {
      failUpload = true;
    },
    getCancelCalls: () => [...cancelCalls],
    getReturnCalls: () => [...returnCalls],
    getUploadedFiles: () => [...uploadedFiles],
  };
}

module.exports = { createInMemoryAfterSalesAdapter };

