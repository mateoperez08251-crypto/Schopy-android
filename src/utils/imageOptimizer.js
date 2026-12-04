// Optimizador de URLs de imágenes hacia WebP/AVIF y CDN sin alterar URLs firmadas.

const SAFE_HTTPS_RE = /^https:\/\/.+/i;

const getCdnBaseUrl = () => {
  const raw =
    typeof process !== 'undefined' && process.env
      ? process.env.EXPO_PUBLIC_CDN_BASE_URL || ''
      : '';
  const trimmed = String(raw).trim().replace(/\/+$/, '');
  return SAFE_HTTPS_RE.test(trimmed) ? trimmed : '';
};

/**
 * Optimiza URLs de imágenes externas compatibles (Unsplash, Cloudinary) hacia WebP/AVIF,
 * preserva intactos los tokens firmados de Firebase Storage y aplica CDN opcional.
 */
export function optimizeImageUrl(
  rawUrl,
  { width = 600, quality = 80, format = 'webp' } = {}
) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || !SAFE_HTTPS_RE.test(trimmed)) return '';

  // Nunca modificar URLs firmadas (Firebase Storage tokens o firmas S3/GCS)
  if (
    /[?&](token|X-Amz-Signature|GoogleAccessId|Signature)=/i.test(trimmed) ||
    trimmed.includes('firebasestorage.googleapis.com')
  ) {
    return trimmed;
  }

  let out = trimmed;

  try {
    const parsed = new URL(trimmed);

    // Unsplash soporta conversión nativa fm=webp / avif y redimensionado
    if (parsed.hostname.endsWith('images.unsplash.com')) {
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('fm', format === 'avif' ? 'avif' : 'webp');
      parsed.searchParams.set('w', String(Math.max(80, Math.min(1600, Math.round(width)))));
      parsed.searchParams.set('q', String(Math.max(40, Math.min(95, Math.round(quality)))));
      out = parsed.toString();
    } else if (
      parsed.hostname.endsWith('res.cloudinary.com') &&
      parsed.pathname.includes('/image/upload/') &&
      !parsed.pathname.includes('f_auto')
    ) {
      const w = Math.max(80, Math.min(1600, Math.round(width)));
      const q = Math.max(40, Math.min(95, Math.round(quality)));
      parsed.pathname = parsed.pathname.replace(
        '/image/upload/',
        `/image/upload/f_auto,q_${q},w_${w}/`
      );
      out = parsed.toString();
    }
  } catch {
    return trimmed;
  }

  const cdnBase = getCdnBaseUrl();
  if (cdnBase && out.startsWith('https://schopy.app/')) {
    out = out.replace('https://schopy.app', cdnBase);
  }

  return out;
}

export default optimizeImageUrl;

