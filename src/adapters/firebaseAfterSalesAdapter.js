import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, storage } from '../config/firebaseConfig';
import {
  requestOrderCancellationApi,
  requestOrderReturnApi,
} from '../middleware/apiMiddleware';
import { createOrderAfterSalesService } from '../domain/orderAfterSalesCore';
import { sanitizeRouteId } from '../utils/safeLinking';

let _service = null;

function resolveEvidenceMetadata(file, idx) {
  const isVideo = file?.kind === 'video';
  const rawUri = String(file?.uri || '');
  const rawName = String(file?.fileName || rawUri.split('/').pop() || '');
  const cleanExtMatch = rawName.toLowerCase().match(/\.(jpg|jpeg|png|webp|mp4|mov)$/);
  const ext = cleanExtMatch ? cleanExtMatch[1] : isVideo ? 'mp4' : 'jpg';
  const contentType =
    file?.mimeType ||
    (ext === 'png'
      ? 'image/png'
      : ext === 'webp'
      ? 'image/webp'
      : ext === 'mov'
      ? 'video/quicktime'
      : ext === 'mp4'
      ? 'video/mp4'
      : 'image/jpeg');
  return {
    kind: isVideo ? 'video' : 'image',
    fileName: `ev_${Date.now()}_${idx}.${ext}`,
    contentType,
  };
}

export function createFirebaseAfterSalesAdapter() {
  return {
    authPort: {
      getSession: async () => {
        const fbUser = auth.currentUser;
        if (!fbUser) return null;
        const idToken = await fbUser.getIdToken(true);
        return { uid: fbUser.uid, idToken };
      },
    },
    apiPort: {
      requestOrderCancellation: (idToken, payload) =>
        requestOrderCancellationApi(idToken, payload),
      requestOrderReturn: (idToken, payload) => requestOrderReturnApi(idToken, payload),
    },
    mediaPort: {
      uploadReturnEvidence: async (uid, orderId, file) => {
        const safeOrderId = sanitizeRouteId(String(orderId || '')) || 'order';
        const { kind, fileName, contentType } = resolveEvidenceMetadata(
          file,
          Math.floor(Math.random() * 10000)
        );
        const resp = await fetch(file.uri);
        const blob = await resp.blob();
        const storageRef = ref(storage, `returns/${uid}/${safeOrderId}/${fileName}`);
        await uploadBytes(storageRef, blob, { contentType });
        const url = await getDownloadURL(storageRef);
        return { url, kind };
      },
    },
  };
}

export function getAppAfterSalesService() {
  if (!_service) {
    _service = createOrderAfterSalesService(createFirebaseAfterSalesAdapter());
  }
  return _service;
}

