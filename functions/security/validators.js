/**
 * Validación, sanitización anti-XSS, anti-Prototype-Pollution y verificación
 * estricta de archivos (MIME + extensión + tamaño + magic bytes) en el servidor.
 */

const rustCore = require('../rust/rustCore');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]{1,120}$/;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const COMMON_WEAK_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password123',
  'qwerty123',
  'admin123',
  'schopy123',
  'letmein1',
  'welcome1',
]);

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#x2F;')
    .replace(/`/g, '&#x60;');
}

function sanitizeInput(str, maxLen = 500) {
  if (typeof str !== 'string') return '';
  let clean = str.replace(/[\x00-\x1F\x7F]/g, '');

  // Eliminar etiquetas HTML iterativamente hasta estabilizar (bloquea <scr<script>ipt>)
  let prev;
  do {
    prev = clean;
    clean = clean
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]*>/g, '');
  } while (clean !== prev);

  clean = clean
    .replace(/[<>]/g, '')
    .replace(/(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, '')
    .trim()
    .slice(0, maxLen);

  return clean;
}

function isSafeObjectKey(key) {
  return typeof key === 'string' && !FORBIDDEN_KEYS.has(key);
}

function sanitizePayloadObject(obj, maxLen = 500, depth = 0) {
  if (depth > 5) return {};
  if (Array.isArray(obj)) {
    return obj.slice(0, 100).map((item) => {
      if (typeof item === 'string') return sanitizeInput(item, maxLen);
      if (item && typeof item === 'object') return sanitizePayloadObject(item, maxLen, depth + 1);
      return item;
    });
  }
  if (!obj || typeof obj !== 'object') return {};

  const out = {};
  const entries = Object.entries(obj).slice(0, 50);
  for (const [k, v] of entries) {
    if (!isSafeObjectKey(k)) continue;
    if (typeof v === 'string') {
      out[k] = sanitizeInput(v, maxLen);
    } else if (v && typeof v === 'object') {
      out[k] = sanitizePayloadObject(v, maxLen, depth + 1);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function isValidId(id) {
  return typeof id === 'string' && SAFE_ID_RE.test(id);
}

function sanitizeHttpsUrl(rawUrl, { allowLocalDev = false } = {}) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
    if (
      allowLocalDev &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function validateEmailServer(raw) {
  const email = sanitizeInput(String(raw || ''), 254).toLowerCase();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return { ok: false, error: 'Formato de correo inválido.' };
  }
  return { ok: true, value: email };
}

function validateStrongPassword(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Contraseña inválida.' };
  }
  if (raw.length < 8) {
    return { ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' };
  }
  if (raw.length > 128) {
    return { ok: false, error: 'La contraseña supera el límite de 128 caracteres.' };
  }
  if (COMMON_WEAK_PASSWORDS.has(raw.toLowerCase())) {
    return { ok: false, error: 'Esa contraseña es muy común. Elige una más segura.' };
  }
  if (!/[A-Z]/.test(raw) || !/[a-z]/.test(raw) || !/[0-9]/.test(raw)) {
    return {
      ok: false,
      error: 'Debe incluir al menos una mayúscula, una minúscula y un número.',
    };
  }
  return { ok: true, value: raw };
}

function validateShippingServer(shipping = {}) {
  if (!shipping || typeof shipping !== 'object') {
    return { ok: false, error: 'Dirección de envío inválida.' };
  }
  const address = sanitizeInput(String(shipping.address || ''), 300);
  const city = sanitizeInput(String(shipping.city || ''), 100);
  const sector = sanitizeInput(String(shipping.sector || ''), 100);
  const provincia = sanitizeInput(String(shipping.provincia || ''), 100);
  const label = sanitizeInput(String(shipping.label || ''), 100);

  const provinciaId =
    shipping.provinciaId != null && Number.isFinite(Number(shipping.provinciaId))
      ? Number(shipping.provinciaId)
      : null;

  const lat =
    typeof shipping.lat === 'number' &&
    Number.isFinite(shipping.lat) &&
    shipping.lat >= -90 &&
    shipping.lat <= 90
      ? shipping.lat
      : null;

  const lng =
    typeof shipping.lng === 'number' &&
    Number.isFinite(shipping.lng) &&
    shipping.lng >= -180 &&
    shipping.lng <= 180
      ? shipping.lng
      : null;

  return {
    ok: true,
    value: {
      address,
      city,
      sector,
      provinciaId,
      provincia,
      lat,
      lng,
      label,
      country: 'DO',
    },
  };
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/quicktime']);
const ALLOWED_IMAGE_EXTS = /\.(jpe?g|png|webp)$/i;
const ALLOWED_VIDEO_EXTS = /\.(mp4|mov)$/i;

function matchesMagicBytes(buf, mimeType) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return false;
  const mime = String(mimeType || '').toLowerCase();

  // Bloquear explícitamente ejecutables MZ, ELF, SVG, HTML o scripts
  const headAscii = buf.slice(0, 16).toString('utf8').toLowerCase();
  if (
    headAscii.includes('<svg') ||
    headAscii.includes('<html') ||
    headAscii.includes('<script') ||
    (buf[0] === 0x4d && buf[1] === 0x5a) // MZ executable
  ) {
    return false;
  }

  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.slice(0, 4).toString('ascii') === 'RIFF' &&
      buf.slice(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mime === 'video/mp4' || mime === 'video/quicktime') {
    return buf.length >= 8 && buf.slice(4, 8).toString('ascii') === 'ftyp';
  }
  return false;
}

function validateUploadBuffer({
  mimeType,
  sizeBytes,
  fileName,
  headerBytes,
  allowVideo = false,
}) {
  const mime = String(mimeType || '').toLowerCase().trim();
  const cleanName = String(fileName || '').trim();

  if (!SAFE_FILENAME_RE.test(cleanName)) {
    return { ok: false, error: 'Nombre de archivo inválido.' };
  }

  const isImage = ALLOWED_IMAGE_MIMES.has(mime) && ALLOWED_IMAGE_EXTS.test(cleanName);
  const isVideo =
    allowVideo && ALLOWED_VIDEO_MIMES.has(mime) && ALLOWED_VIDEO_EXTS.test(cleanName);

  if (!isImage && !isVideo) {
    return {
      ok: false,
      error: allowVideo
        ? 'Solo se permiten imágenes (JPG, PNG, WEBP) o videos (MP4, MOV).'
        : 'Solo se permiten imágenes JPG, PNG o WEBP.',
    };
  }

  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > maxBytes) {
    return {
      ok: false,
      error: `El archivo excede el tamaño máximo permitido (${isVideo ? 15 : 5} MB).`,
    };
  }

  // Fail-closed: sin una muestra del contenido no se puede verificar el tipo real.
  // Aceptar solo metadatos permitía declarar "image/jpeg" para un archivo arbitrario.
  if (!headerBytes) {
    return {
      ok: false,
      error: 'Falta la muestra de contenido (headerBase64) para validar el archivo.',
    };
  }

  const buf = Buffer.isBuffer(headerBytes)
    ? headerBytes
    : Buffer.from(String(headerBytes), 'base64');
  if (buf.length < 4 || !matchesMagicBytes(buf, mime)) {
    return {
      ok: false,
      error: 'El contenido binario del archivo no coincide con el tipo declarado.',
    };
  }

  return { ok: true, kind: isVideo ? 'video' : 'image', mime, fileName: cleanName };
}

function sanitizePostgrestSearch(raw, maxLen = 80) {
  const clean = sanitizeInput(String(raw || ''), maxLen);
  if (rustCore.isRustWasmLoaded()) {
    return rustCore.sanitizePostgrestRust(clean, maxLen);
  }
  return clean.replace(/[,()*%\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

function validateJsonBodySize(req, maxBytes = 64 * 1024) {
  const contentLength = Number(req?.headers?.['content-length']);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      ok: false,
      statusCode: 413,
      error: 'El tamaño de la solicitud excede el límite permitido.',
    };
  }
  if (Buffer.isBuffer(req?.rawBody) && req.rawBody.length > maxBytes) {
    return {
      ok: false,
      statusCode: 413,
      error: 'El tamaño de la solicitud excede el límite permitido.',
    };
  }
  if (req?.body && typeof req.body === 'object') {
    try {
      const bytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (bytes > maxBytes) {
        return {
          ok: false,
          statusCode: 413,
          error: 'El tamaño de la solicitud excede el límite permitido.',
        };
      }
    } catch {
      return {
        ok: false,
        statusCode: 413,
        error: 'El tamaño de la solicitud excede el límite permitido.',
      };
    }
  }
  return { ok: true };
}

module.exports = {
  escapeHtml,
  sanitizeInput,
  isSafeObjectKey,
  sanitizePayloadObject,
  isValidId,
  sanitizeHttpsUrl,
  validateEmailServer,
  validateStrongPassword,
  validateShippingServer,
  validateUploadBuffer,
  sanitizePostgrestSearch,
  validateJsonBodySize,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
};

