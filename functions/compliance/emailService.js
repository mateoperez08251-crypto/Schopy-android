/**
 * Cumplimiento para correos transaccionales y de marketing:
 * tokens HMAC firmados de baja en un clic (RFC 8058), cabeceras List-Unsubscribe y pie obligatorio.
 */

const crypto = require('crypto');

// Los enlaces de baja de correos antiguos dejan de ser válidos a los 180 días.
const MAX_UNSUBSCRIBE_TOKEN_AGE_MS = 180 * 24 * 60 * 60 * 1000;

function getUnsubscribeSecret(explicitSecret) {
  if (explicitSecret) return explicitSecret;
  if (process.env.UNSUBSCRIBE_HMAC_SECRET) return process.env.UNSUBSCRIBE_HMAC_SECRET;
  const seed = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || 'schopy';
  return crypto
    .createHmac('sha256', seed)
    .update('schopy-unsubscribe-fallback-key')
    .digest('hex');
}

function createUnsubscribeToken({ email = '', uid = '' }, secret = null) {
  const normEmail = String(email || '').trim().toLowerCase();
  const cleanUid = String(uid || '').trim();
  const payloadObj = { email: normEmail, uid: cleanUid, iat: Date.now() };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getUnsubscribeSecret(secret))
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyUnsubscribeToken(token, secret = null) {
  if (typeof token !== 'string' || !token.includes('.')) {
    return { ok: false, error: 'Token de baja inválido.' };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return { ok: false, error: 'Formato de token inválido.' };
  }

  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getUnsubscribeSecret(secret))
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, error: 'Firma de baja inválida.' };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed || (!parsed.email && !parsed.uid)) {
      return { ok: false, error: 'Carga útil de baja incompleta.' };
    }
    const issuedAt = Number(parsed.iat);
    if (!Number.isFinite(issuedAt) || issuedAt <= 0) {
      return { ok: false, error: 'Token de baja sin fecha de emisión.' };
    }
    if (Date.now() - issuedAt > MAX_UNSUBSCRIBE_TOKEN_AGE_MS) {
      return { ok: false, error: 'El enlace de baja expiró. Solicita uno nuevo.' };
    }
    return {
      ok: true,
      email: String(parsed.email || '').trim().toLowerCase(),
      uid: String(parsed.uid || '').trim(),
      issuedAt,
    };
  } catch {
    return { ok: false, error: 'Token ilegible.' };
  }
}

function buildUnsubscribeUrl(baseUrl, { email = '', uid = '' }, secret = null) {
  const token = createUnsubscribeToken({ email, uid }, secret);
  const cleanBase = String(baseUrl || 'https://us-central1-schopy.cloudfunctions.net').replace(
    /\/+$/,
    ''
  );
  return `${cleanBase}/unsubscribeEmail?token=${encodeURIComponent(token)}`;
}

function buildUnsubscribeHeaders(unsubscribeUrl) {
  return {
    'List-Unsubscribe': `<${unsubscribeUrl}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  };
}

function appendUnsubscribeFooter({ html = '', text = '', unsubscribeUrl }) {
  const footerText =
    `\n\n---\nRecibes este correo de Schopy RD (La Vega).\n` +
    `Para darte de baja al instante de correos promocionales haz clic aquí: ${unsubscribeUrl}`;
  const footerHtml =
    `<hr style="border:none;border-top:1px solid #e2ddd7;margin:24px 0 12px;" />` +
    `<p style="font-size:12px;color:#595959;line-height:1.5;">` +
    `Schopy RD · La Vega, República Dominicana.<br/>` +
    `<a href="${unsubscribeUrl}" style="color:#BF4300;font-weight:700;">Darme de baja de correos promocionales</a>` +
    `</p>`;

  return {
    text: `${text}${footerText}`,
    html: `${html}${footerHtml}`,
  };
}

module.exports = {
  createUnsubscribeToken,
  verifyUnsubscribeToken,
  buildUnsubscribeUrl,
  buildUnsubscribeHeaders,
  appendUnsubscribeFooter,
};

