/**
 * Trazabilidad de rendimiento y detección de peticiones lentas compatible con OpenTelemetry (W3C Trace Context).
 */

const crypto = require('crypto');

const TRACEPARENT_RE = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/i;
const DEFAULT_SLOW_THRESHOLD_MS = 1000;
const OTLP_TIMEOUT_MS = 3000;

function parseOrCreateTraceContext(req) {
  const incoming = String(req?.headers?.traceparent || '').trim();
  const match = TRACEPARENT_RE.exec(incoming);
  const traceId = match ? match[1].toLowerCase() : crypto.randomBytes(16).toString('hex');
  const parentSpanId = match ? match[2].toLowerCase() : null;
  const spanId = crypto.randomBytes(8).toString('hex');

  return {
    traceId,
    spanId,
    parentSpanId,
    traceparent: `00-${traceId}-${spanId}-01`,
  };
}

function exportSpanOtlpBestEffort(span) {
  const endpoint = String(process.env.OTEL_EXPORTER_OTLP_ENDPOINT || '').trim();
  if (!endpoint || !/^https:\/\/.+/i.test(endpoint)) return;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OTLP_TIMEOUT_MS);

  const payload = {
    resourceSpans: [
      {
        resource: {
          attributes: [
            { key: 'service.name', value: { stringValue: 'schopy-cloud-functions' } },
          ],
        },
        scopeSpans: [
          {
            scope: { name: 'schopy-otel-tracer', version: '1.0.0' },
            spans: [
              {
                traceId: span.traceId,
                spanId: span.spanId,
                parentSpanId: span.parentSpanId || undefined,
                name: span.name,
                kind: 2,
                startTimeUnixNano: String(span.startMs * 1_000_000),
                endTimeUnixNano: String(span.endMs * 1_000_000),
                status: { code: span.error ? 2 : 1 },
                attributes: Object.entries(span.attributes || {}).map(([k, v]) => ({
                  key: k,
                  value: { stringValue: String(v) },
                })),
              },
            ],
          },
        ],
      },
    ],
  };

  fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: controller.signal,
  })
    .catch(() => {})
    .finally(() => clearTimeout(timer));
}

async function withServerSpan(
  name,
  req,
  res,
  { attrs = {}, slowThresholdMs = DEFAULT_SLOW_THRESHOLD_MS, onSpanFinish = null } = {},
  fn
) {
  const ctx = parseOrCreateTraceContext(req);
  const startMs = Date.now();
  let errorMsg = null;

  if (res && typeof res.setHeader === 'function') {
    res.setHeader('X-Trace-Id', ctx.traceId);
  }

  try {
    return await fn(ctx);
  } catch (err) {
    errorMsg = err?.message || 'unknown_error';
    throw err;
  } finally {
    const endMs = Date.now();
    const durationMs = endMs - startMs;
    const slow = durationMs >= slowThresholdMs;

    if (res && typeof res.setHeader === 'function' && !res.headersSent) {
      res.setHeader('Server-Timing', `app;dur=${durationMs}`);
    }

    const spanRecord = {
      name,
      traceId: ctx.traceId,
      spanId: ctx.spanId,
      parentSpanId: ctx.parentSpanId,
      startMs,
      endMs,
      durationMs,
      slow,
      error: errorMsg,
      attributes: {
        ...attrs,
        httpMethod: req?.method || 'POST',
        slow: String(slow),
      },
    };

    if (slow && process.env.NODE_ENV !== 'test') {
      console.warn(
        JSON.stringify({
          severity: 'WARNING',
          event: 'SLOW_REQUEST',
          span: name,
          traceId: ctx.traceId,
          durationMs,
        })
      );
    }

    if (typeof onSpanFinish === 'function') {
      onSpanFinish(spanRecord);
    }

    exportSpanOtlpBestEffort(spanRecord);
  }
}

module.exports = {
  parseOrCreateTraceContext,
  withServerSpan,
};

