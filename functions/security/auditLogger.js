/**
 * Registro centralizado de auditoría y detección de picos de actividad sospechosa.
 */

const crypto = require('crypto');

const SENSITIVE_KEY_RE = /(password|token|secret|authorization|cookie|apikey|api_key|private)/i;
const SPIKE_WINDOW_MS = 10 * 60 * 1000; // 10 minutos
const SPIKE_THRESHOLD = 5;

const _actorEvents = new Map();

function hashIp(ip, salt = 'schopy-audit') {
  if (!ip) return 'unknown';
  return crypto
    .createHash('sha256')
    .update(`${salt}:${String(ip)}`)
    .digest('hex')
    .slice(0, 16);
}

function redactDetails(details) {
  if (!details || typeof details !== 'object') return {};
  const clean = {};
  for (const [k, v] of Object.entries(details).slice(0, 20)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      clean[k] = '[REDACTED]';
    } else if (typeof v === 'string') {
      clean[k] = v.slice(0, 200);
    } else if (v && typeof v === 'object') {
      clean[k] = redactDetails(v);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

function trackSuspiciousSpike(actorKey, severity, now = Date.now()) {
  if (severity !== 'HIGH' && severity !== 'CRITICAL') {
    return { spiked: false, count: 0 };
  }

  const prev = (_actorEvents.get(actorKey) || []).filter(
    (t) => now - t < SPIKE_WINDOW_MS
  );
  prev.push(now);
  _actorEvents.set(actorKey, prev);

  if (_actorEvents.size > 5000) {
    const first = _actorEvents.keys().next().value;
    if (first !== undefined) _actorEvents.delete(first);
  }

  return {
    spiked: prev.length >= SPIKE_THRESHOLD,
    count: prev.length,
  };
}

async function recordSecurityAudit({
  db = null,
  authAdmin = null,
  type,
  severity = 'WARN',
  uid = null,
  ip = '',
  userAgent = '',
  details = {},
  revokeOnCritical = false,
  now = Date.now(),
}) {
  const ipHash = hashIp(ip);
  const actorKey = uid || ipHash;
  const safeDetails = redactDetails(details);

  const entry = {
    type: String(type || 'UNKNOWN').slice(0, 64),
    severity,
    uid: uid || null,
    ipHash,
    userAgent: String(userAgent || '').slice(0, 160),
    details: safeDetails,
    tsMs: now,
    tsIso: new Date(now).toISOString(),
  };

  const spike = trackSuspiciousSpike(actorKey, severity, now);

  if (db) {
    try {
      await db.collection('security_audit_logs').add(entry);
      if (spike.spiked) {
        await db.collection('security_audit_logs').add({
          type: 'SECURITY_SPIKE_ALERT',
          severity: 'CRITICAL',
          uid: uid || null,
          ipHash,
          details: { triggerType: entry.type, countInWindow: spike.count },
          tsMs: now,
          tsIso: new Date(now).toISOString(),
        });
      }
    } catch {
      // No bloquear la respuesta si falla el almacenamiento del log
    }
  }

  if (revokeOnCritical && severity === 'CRITICAL' && uid && authAdmin) {
    try {
      await authAdmin.revokeRefreshTokens(uid);
    } catch {
      // Non-fatal
    }
  }

  return { entry, spike };
}

function _clearAuditSpikeStateForTest() {
  _actorEvents.clear();
}

module.exports = {
  hashIp,
  redactDetails,
  recordSecurityAudit,
  _clearAuditSpikeStateForTest,
};

