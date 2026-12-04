// Input validators for client-side defense-in-depth (pure JS, no RN imports).
// IMPORTANT: every check here MUST be re-validated server-side.
// Client validation is UX, not security.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export const MAX_EMAIL = 254;
export const MAX_PASSWORD = 128;
export const MIN_PASSWORD = 8;
export const MAX_TEXT_FIELD = 200;
export const MAX_DISCOUNT_CODE = 32;
export const MAX_SEARCH = 80;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 15 * 1024 * 1024;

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

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/quicktime']);
const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|png|webp)(?:\?.*)?$/i;
const ALLOWED_VIDEO_EXT_RE = /\.(mp4|mov)(?:\?.*)?$/i;
const DANGEROUS_EXT_RE = /\.(svg|html?|xhtml|js|mjs|cjs|exe|bat|cmd|sh|apk|php)(?:\?.*)?$/i;

// Strip ASCII control chars (codes 0-31 and 127) and clamp length.
export const sanitizeText = (s, max = MAX_TEXT_FIELD) => {
  if (typeof s !== 'string') return '';
  let out = '';
  for (let i = 0; i < s.length && out.length < max; i++) {
    const code = s.charCodeAt(i);
    if (code >= 32 && code !== 127) out += s[i];
  }
  return out;
};

export const escapeHtml = (str) => {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#x2F;')
    .replace(/`/g, '&#x60;');
};

export const sanitizeUrl = (rawUrl, { allowLocalDev = false } = {}) => {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return '';
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return '';
  }
  if (/^https:\/\/.+/i.test(trimmed)) return trimmed;
  if (
    allowLocalDev &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
};

export const isValidResourceId = (id) =>
  typeof id === 'string' && SAFE_ID_RE.test(id);

export const validateEmail = (raw) => {
  const email = sanitizeText(raw, MAX_EMAIL).trim().toLowerCase();
  if (!email) return { ok: false, error: 'Ingresa tu correo.' };
  if (email.length > MAX_EMAIL) return { ok: false, error: 'Correo demasiado largo.' };
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Formato de correo inválido.' };
  return { ok: true, value: email };
};

export const validatePassword = (raw, { requireComplexity = false } = {}) => {
  if (typeof raw !== 'string') return { ok: false, error: 'Contraseña inválida.' };
  if (raw.length === 0) return { ok: false, error: 'Ingresa tu contraseña.' };
  if (raw.length < MIN_PASSWORD) {
    return { ok: false, error: `Mínimo ${MIN_PASSWORD} caracteres.` };
  }
  if (raw.length > MAX_PASSWORD) {
    return { ok: false, error: `Máximo ${MAX_PASSWORD} caracteres.` };
  }
  if (requireComplexity) {
    if (COMMON_WEAK_PASSWORDS.has(raw.toLowerCase())) {
      return { ok: false, error: 'Esa contraseña es muy común. Elige una más segura.' };
    }
    if (!/[A-Z]/.test(raw) || !/[a-z]/.test(raw) || !/[0-9]/.test(raw)) {
      return {
        ok: false,
        error: 'Incluye al menos una mayúscula, una minúscula y un número.',
      };
    }
  }
  return { ok: true, value: raw };
};

export const validateDiscountCode = (raw) => {
  const code = sanitizeText(raw, MAX_DISCOUNT_CODE).trim().toUpperCase();
  if (code.length === 0) return { ok: false, error: 'Código vacío.', value: '' };
  if (!/^[A-Z0-9_-]+$/.test(code)) {
    return { ok: false, error: 'Solo letras, números, guiones.', value: code };
  }
  return { ok: true, value: code };
};

export const validateSearch = (raw) => sanitizeText(raw, MAX_SEARCH);

export const validateMediaAsset = (
  asset,
  {
    allowVideo = false,
    maxImageBytes = MAX_IMAGE_BYTES,
    maxVideoBytes = MAX_VIDEO_BYTES,
  } = {}
) => {
  if (!asset || typeof asset !== 'object' || typeof asset.uri !== 'string' || !asset.uri.trim()) {
    return { ok: false, error: 'Archivo inválido o sin URI.' };
  }

  const uri = asset.uri.trim();
  const fileName = String(asset.fileName || uri.split('/').pop() || '');
  const mime = String(asset.mimeType || '').toLowerCase().trim();
  const size = asset.fileSize ?? asset.filesize;

  if (DANGEROUS_EXT_RE.test(fileName) || DANGEROUS_EXT_RE.test(uri) || mime === 'image/svg+xml' || mime === 'text/html') {
    return { ok: false, error: 'Tipo de archivo bloqueado por seguridad.' };
  }

  const isVideoHint =
    asset.type === 'video' ||
    ALLOWED_VIDEO_MIMES.has(mime) ||
    ALLOWED_VIDEO_EXT_RE.test(fileName) ||
    ALLOWED_VIDEO_EXT_RE.test(uri);

  if (isVideoHint && !allowVideo) {
    return { ok: false, error: 'Solo se permiten imágenes JPG, PNG o WEBP.' };
  }

  if (isVideoHint) {
    if (mime && !ALLOWED_VIDEO_MIMES.has(mime)) {
      return { ok: false, error: 'Formato de video no permitido. Usa MP4 o MOV.' };
    }
    if (!mime && !ALLOWED_VIDEO_EXT_RE.test(fileName) && !ALLOWED_VIDEO_EXT_RE.test(uri)) {
      return { ok: false, error: 'Extensión de video no permitida. Usa MP4 o MOV.' };
    }
    if (typeof size === 'number' && size > maxVideoBytes) {
      return { ok: false, error: 'El video excede el límite máximo de 15 MB.' };
    }
    return { ok: true, kind: 'video' };
  }

  if (mime && !ALLOWED_IMAGE_MIMES.has(mime)) {
    return { ok: false, error: 'Formato de imagen no permitido. Usa JPG, PNG o WEBP.' };
  }
  if (!mime && !ALLOWED_IMAGE_EXT_RE.test(fileName) && !ALLOWED_IMAGE_EXT_RE.test(uri) && !uri.startsWith('data:image/jpeg') && !uri.startsWith('data:image/png') && !uri.startsWith('data:image/webp')) {
    return { ok: false, error: 'Extensión de imagen no permitida. Usa JPG, PNG o WEBP.' };
  }
  if (typeof size === 'number' && size > maxImageBytes) {
    return { ok: false, error: 'La imagen excede el límite máximo de 5 MB.' };
  }

  return { ok: true, kind: 'image' };
};
