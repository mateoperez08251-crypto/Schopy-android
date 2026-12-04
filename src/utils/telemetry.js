import { canTrackAnalytics } from './consentManager';

const SLOW_CLIENT_THRESHOLD_MS = 1200;
const _recentSpans = [];
const MAX_CLIENT_SPANS = 50;

function randomHex(bytesLen) {
  let out = '';
  for (let i = 0; i < bytesLen; i++) {
    out += Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0');
  }
  return out;
}

export function createTraceparent() {
  const traceId = randomHex(16);
  const spanId = randomHex(8);
  return {
    traceId,
    spanId,
    header: `00-${traceId}-${spanId}-01`,
  };
}

export async function withClientSpan(name, fn) {
  const trace = createTraceparent();
  const startedAt = Date.now();
  try {
    const result = await fn(trace);
    recordClientSpan(name, Date.now() - startedAt, true, trace.traceId);
    return result;
  } catch (err) {
    recordClientSpan(name, Date.now() - startedAt, false, trace.traceId, err?.message);
    throw err;
  }
}

function recordClientSpan(name, durationMs, ok, traceId, error = null) {
  if (!canTrackAnalytics()) return;

  const slow = durationMs >= SLOW_CLIENT_THRESHOLD_MS;
  _recentSpans.push({
    name,
    durationMs,
    ok,
    slow,
    traceId,
    error,
    ts: new Date().toISOString(),
  });
  if (_recentSpans.length > MAX_CLIENT_SPANS) {
    _recentSpans.shift();
  }
}

export function getClientPerformanceSpans() {
  return [..._recentSpans];
}

