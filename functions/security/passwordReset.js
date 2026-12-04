/**
 * Tokens de recuperación de contraseña con expiración estricta (15 minutos)
 * y consumo atómico de un solo uso.
 */

const crypto = require('crypto');

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutos

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function createResetTokenRecord({ uid, email, now = Date.now() }) {
  if (!uid || !email) {
    throw new Error('UID y correo requeridos para token de recuperación.');
  }
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = sha256Hex(rawToken);
  const emailHash = sha256Hex(String(email).trim().toLowerCase());

  return {
    rawToken,
    record: {
      tokenHash,
      uid,
      emailHash,
      createdAtMs: now,
      expiresAtMs: now + RESET_TOKEN_TTL_MS,
      used: false,
    },
  };
}

function validateResetTokenRecord(record, rawToken, now = Date.now()) {
  if (!record || typeof rawToken !== 'string' || rawToken.length < 20) {
    return { ok: false, error: 'Enlace de recuperación inválido.' };
  }
  if (record.used === true) {
    return { ok: false, error: 'Este enlace de recuperación ya fue utilizado.' };
  }
  if (!Number.isFinite(record.expiresAtMs) || now >= record.expiresAtMs) {
    return { ok: false, error: 'El enlace de recuperación ha expirado (límite 15 min).' };
  }

  const incomingHash = sha256Hex(rawToken);
  if (
    typeof record.tokenHash !== 'string' ||
    incomingHash.length !== record.tokenHash.length
  ) {
    return { ok: false, error: 'Enlace de recuperación inválido.' };
  }

  const match = crypto.timingSafeEqual(
    Buffer.from(incomingHash, 'hex'),
    Buffer.from(record.tokenHash, 'hex')
  );

  if (!match) {
    return { ok: false, error: 'Enlace de recuperación inválido.' };
  }
  return { ok: true };
}

module.exports = {
  RESET_TOKEN_TTL_MS,
  sha256Hex,
  createResetTokenRecord,
  validateResetTokenRecord,
};

