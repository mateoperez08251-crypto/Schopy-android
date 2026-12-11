/**
 * Política de retención automatizada y purga en lotes para colecciones temporales y logs.
 */

const RETENTION_WINDOWS_MS = {
  PASSWORD_RESET_MS: 15 * 60 * 1000,
  RATE_LIMIT_MS: 24 * 60 * 60 * 1000,
  ANON_CART_MS: 30 * 24 * 60 * 60 * 1000,
  SECURITY_AUDIT_MS: 365 * 24 * 60 * 60 * 1000,
};

async function deleteCollectionExpired(
  db,
  colName,
  fieldName,
  cutoffValue,
  maxBatch = 200,
  filterFn = null
) {
  const snap = await db
    .collection(colName)
    .where(fieldName, '<', cutoffValue)
    .limit(maxBatch)
    .get();

  if (!snap || snap.empty) return 0;

  const targetDocs = typeof filterFn === 'function' ? snap.docs.filter(filterFn) : snap.docs;
  if (!targetDocs.length) return 0;

  const batch = db.batch();
  targetDocs.forEach((docSnap) => batch.delete(docSnap.ref));
  await batch.commit();
  return targetDocs.length;
}

function isGuestCartDoc(docSnap) {
  const id = String(docSnap?.id || '');
  const data = typeof docSnap?.data === 'function' ? docSnap.data() : {};
  return id.startsWith('web_') || id.startsWith('guest_') || data?.isGuest === true;
}

async function runRetentionCleanup(db, now = Date.now()) {
  if (!db) throw new Error('Instancia de Firestore requerida.');

  const anonCartCutoffDate = new Date(now - RETENTION_WINDOWS_MS.ANON_CART_MS);

  const [
    passwordResetsRemoved,
    rateLimitsRemoved,
    securityAuditLogsRemoved,
    anonCartsRemoved,
  ] = await Promise.all([
    deleteCollectionExpired(
      db,
      'password_resets',
      'expiresAtMs',
      now - RETENTION_WINDOWS_MS.PASSWORD_RESET_MS
    ).catch(() => 0),
    deleteCollectionExpired(
      db,
      'rate_limits',
      'updatedAtMs',
      now - RETENTION_WINDOWS_MS.RATE_LIMIT_MS
    ).catch(() => 0),
    deleteCollectionExpired(
      db,
      'security_audit_logs',
      'tsMs',
      now - RETENTION_WINDOWS_MS.SECURITY_AUDIT_MS
    ).catch(() => 0),
    deleteCollectionExpired(
      db,
      'carts',
      'updatedAt',
      anonCartCutoffDate,
      200,
      isGuestCartDoc
    ).catch(() => 0),
  ]);

  return {
    ok: true,
    cleanedAt: new Date(now).toISOString(),
    passwordResetsRemoved,
    rateLimitsRemoved,
    securityAuditLogsRemoved,
    anonCartsRemoved,
  };
}

module.exports = {
  RETENTION_WINDOWS_MS,
  isGuestCartDoc,
  runRetentionCleanup,
};
