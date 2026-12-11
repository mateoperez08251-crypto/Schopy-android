/**
 * Adaptador cliente del módulo profundo puro `functions/security/orderLifecycleCore.js`.
 */
import orderLifecycleCore from '../../functions/security/orderLifecycleCore';

export const {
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
} = orderLifecycleCore;

export default orderLifecycleCore;

