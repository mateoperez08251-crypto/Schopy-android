/**
 * Política de retención automatizada y purga en lotes para colecciones temporales.
 */

const RETENTION_WINDOWS_MS = {
  PASSWORD_RESET_MS: 15 * 60 * 1000,
  RATE_LIMIT_MS: 24 * 60 * 60 * 1000,
  ANON_CART_MS: 30 * 24 * 60 * 60 * 1000,
  SECURITY_AUDIT_MS: 365 * 24 * 60 * 60 * 1000,
};

async function deleteCollectionExpired(db, colName, fieldName, cutoffMs, maxBatch = 200) {
  const snap = await db
    .collection(colName)
    .where(fieldName, '<', cutoffMs)
    .limit(maxBatch)
    .get();

  if (snap.empty) return 0;

  const batch = db.batch();
  snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
  await batch.commit();
  return snap.size;
}

async function runRetentionCleanup(db, now = Date.now()) {
  if (!db) throw new Error('Instancia de Firestore requerida.');

  const [passwordResetsRemoved, rateLimitsRemoved] = await Promise.all([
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
  ]);

  return {
    ok: true,
    cleanedAt: new Date(now).toISOString(),
    passwordResetsRemoved,
    rateLimitsRemoved,
  };
}

module.exports = {
  RETENTION_WINDOWS_MS,
  runRetentionCleanup,
};

