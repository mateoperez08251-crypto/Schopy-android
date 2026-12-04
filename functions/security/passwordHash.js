/**
 * Hashing seguro de contraseñas en el servidor con crypto.scrypt + salt CSPRNG
 * y comparación en tiempo constante (timingSafeEqual).
 */

const crypto = require('crypto');

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;
const MAX_MEM = 32 * 1024 * 1024;

function scryptAsync(password, saltBuf, keyLen, opts) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, saltBuf, keyLen, opts, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

async function hashPassword(plainPassword) {
  if (
    typeof plainPassword !== 'string' ||
    plainPassword.length < 8 ||
    plainPassword.length > 128
  ) {
    throw new Error('Contraseña inválida (debe tener entre 8 y 128 caracteres).');
  }

  const salt = crypto.randomBytes(16);
  const derived = await scryptAsync(plainPassword, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAX_MEM,
  });

  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

async function verifyPassword(plainPassword, storedHash) {
  if (typeof plainPassword !== 'string' || typeof storedHash !== 'string') {
    return false;
  }

  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;

  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const saltHex = parts[4];
  const hashHex = parts[5];

  if (
    !Number.isInteger(N) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    !/^[a-f0-9]{32}$/.test(saltHex) ||
    !/^[a-f0-9]{128}$/.test(hashHex)
  ) {
    return false;
  }

  const saltBuf = Buffer.from(saltHex, 'hex');
  const expectedBuf = Buffer.from(hashHex, 'hex');

  const derived = await scryptAsync(plainPassword, saltBuf, expectedBuf.length, {
    N,
    r,
    p,
    maxmem: MAX_MEM,
  });

  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

module.exports = {
  hashPassword,
  verifyPassword,
};

