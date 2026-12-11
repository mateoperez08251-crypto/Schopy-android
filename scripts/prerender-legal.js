// Genera páginas legales estáticas pre-renderizadas en build (SEO + Carga instantánea + Accesibilidad WCAG AA + Teclado)
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderHtmlPage({ title, description, sections, extraHtml = '', activeSlug, meta }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="${escapeHtml(description)}" />
  <title>${escapeHtml(title)} — ${escapeHtml(meta.brand)}</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #F7F5F2;
      --surface: #FFFFFF;
      --text: #1F1F1F;
      --muted: #595959;
      --primary: #BF4300;
      --border: #E2DDD7;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.65;
    }
    .skip-link {
      position: absolute;
      left: -9999px;
      top: 8px;
      background: var(--primary);
      color: #FFFFFF;
      padding: 10px 16px;
      border-radius: 999px;
      font-weight: 700;
      text-decoration: none;
      z-index: 1000;
    }
    .skip-link:focus {
      left: 16px;
      outline: 3px solid #1F1F1F;
      outline-offset: 2px;
    }
    a:focus-visible, button:focus-visible {
      outline: 3px solid var(--primary);
      outline-offset: 2px;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 16px 20px;
    }
    .nav-wrap {
      max-width: 880px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand {
      font-size: 20px;
      font-weight: 800;
      color: var(--primary);
      text-decoration: none;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    nav a {
      color: var(--text);
      text-decoration: none;
      font-weight: 600;
      font-size: 14px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid transparent;
    }
    nav a[aria-current="page"] {
      background: #FFF3EC;
      color: var(--primary);
      border-color: #FFE6D6;
    }
    main {
      max-width: 880px;
      margin: 28px auto;
      padding: 0 20px 48px;
    }
    .hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 20px;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 28px;
      line-height: 1.2;
    }
    .meta {
      margin: 0;
      color: var(--muted);
      font-size: 14px;
    }
    section.card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px 24px;
      margin-bottom: 14px;
    }
    h2 {
      margin: 0 0 10px;
      font-size: 18px;
      color: var(--primary);
    }
    p {
      margin: 0 0 8px;
      font-size: 15px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 12px;
      font-size: 14px;
    }
    .table-wrap {
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      margin-top: 10px;
    }
    .table-wrap table {
      min-width: 580px;
      margin-top: 0;
    }
    .legal-draft-note {
      background: #FFF3EC;
      border: 1px solid #FDBA74;
      border-radius: 12px;
      padding: 12px 16px;
      color: #7C2D12;
      font-size: 13.5px;
      margin-top: 12px;
    }
    th, td {
      border: 1px solid var(--border);
      padding: 10px 12px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #FFF3EC;
      color: var(--text);
      font-weight: 700;
    }
    footer {
      text-align: center;
      color: var(--muted);
      font-size: 13px;
      margin-top: 28px;
    }
  </style>
</head>
<body>
  <a class="skip-link" href="#contenido-principal">Saltar al contenido principal</a>
  <header>
    <div class="nav-wrap">
      <a class="brand" href="/">${escapeHtml(meta.brand)}</a>
      <nav aria-label="Documentos legales">
        <a href="/terminos"${activeSlug === 'terminos' ? ' aria-current="page"' : ''}>Términos</a>
        <a href="/privacidad"${activeSlug === 'privacidad' ? ' aria-current="page"' : ''}>Privacidad</a>
        <a href="/reembolsos"${activeSlug === 'reembolsos' ? ' aria-current="page"' : ''}>Reembolsos</a>
      </nav>
    </div>
  </header>
  <main id="contenido-principal" tabindex="-1">
    <div class="hero">
      <h1>${escapeHtml(title)}</h1>
      <p class="meta">${escapeHtml(meta.legalEntity)} · ${escapeHtml(meta.rnc || '')} · ${escapeHtml(meta.location)} · Versión ${escapeHtml(meta.version)} · Actualizado: ${escapeHtml(meta.updatedAt)}</p>
    </div>
    ${sections
      .map(
        (s) => `<section class="card">
      <h2>${escapeHtml(s.n)}. ${escapeHtml(s.title)}</h2>
      ${(s.body || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('\n      ')}
    </section>`
      )
      .join('\n    ')}
    ${extraHtml}
    <footer>
      Contacto: ${escapeHtml(meta.supportEmail)} · Privacidad: ${escapeHtml(meta.privacyEmail)} · Legal: ${escapeHtml(meta.legalEmail)}
    </footer>
  </main>
</body>
</html>
`;
}

async function run() {
  const policiesUrl = pathToFileURL(
    path.resolve(__dirname, '..', 'src', 'config', 'legalPolicies.js')
  ).href;
  const mod = await import(policiesUrl);

  const meta = {
    ...mod.LEGAL_CONTROLLER,
    version: mod.LEGAL_POLICY_VERSION,
    updatedAt: mod.LEGAL_LAST_UPDATED,
  };

  const outDir = path.resolve(__dirname, '..', 'public');
  fs.mkdirSync(outDir, { recursive: true });

  const dataCategoriesHtml = `<section class="card">
      <h2>Detalle de Datos Recopilados y Finalidad</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Categoría</th>
              <th scope="col">Datos exactos</th>
              <th scope="col">Finalidad</th>
              <th scope="col">Base legal</th>
            </tr>
          </thead>
          <tbody>
            ${(mod.DATA_CATEGORIES_COLLECTED || [])
              .map(
                (r) => `<tr>
              <td><strong>${escapeHtml(r.category)}</strong></td>
              <td>${escapeHtml(r.examples)}</td>
              <td>${escapeHtml(r.purpose)}</td>
              <td>${escapeHtml(r.legalBasis)}</td>
            </tr>`
              )
              .join('\n          ')}
          </tbody>
        </table>
      </div>
    </section>`;

  const cookiesHtml = `<section class="card">
      <h2>Inventario de Cookies y Almacenamiento Local</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Nombre</th>
              <th scope="col">Tipo</th>
              <th scope="col">Categoría</th>
              <th scope="col">Duración</th>
              <th scope="col">Finalidad</th>
            </tr>
          </thead>
          <tbody>
            ${(mod.COOKIES_AND_STORAGE_TABLE || [])
              .map(
                (r) => `<tr>
              <td><code>${escapeHtml(r.name)}</code></td>
              <td>${escapeHtml(r.storageType)}</td>
              <td>${escapeHtml(r.category)}</td>
              <td>${escapeHtml(r.duration)}</td>
              <td>${escapeHtml(r.purpose)}</td>
            </tr>`
              )
              .join('\n          ')}
          </tbody>
        </table>
      </div>
    </section>`;

  const processorsHtml = `<section class="card">
      <h2>Destinatarios, Subencargados y Transferencias Internacionales</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Proveedor</th>
              <th scope="col">Rol</th>
              <th scope="col">Datos compartidos</th>
              <th scope="col">Ubicación</th>
            </tr>
          </thead>
          <tbody>
            ${(mod.THIRD_PARTY_PROCESSORS || [])
              .map(
                (r) => `<tr>
              <td><strong>${escapeHtml(r.provider)}</strong></td>
              <td>${escapeHtml(r.role)}</td>
              <td>${escapeHtml(r.dataShared)}</td>
              <td>${escapeHtml(r.country)}</td>
            </tr>`
              )
              .join('\n          ')}
          </tbody>
        </table>
      </div>
    </section>`;

  const retentionHtml = `<section class="card">
      <h2>Tabla Oficial de Retención de Datos en Base de Datos</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Categoría de dato</th>
              <th scope="col">Plazo máximo</th>
              <th scope="col">Finalidad y acción al vencer</th>
            </tr>
          </thead>
          <tbody>
            ${mod.DATA_RETENTION_SCHEDULE.map(
              (r) => `<tr>
              <td><strong>${escapeHtml(r.category)}</strong></td>
              <td>${escapeHtml(r.period)}</td>
              <td>${escapeHtml(r.purpose || r.action)}</td>
            </tr>`
            ).join('\n          ')}
          </tbody>
        </table>
      </div>
      <div class="legal-draft-note" role="note">
        <strong>Nota de validación legal:</strong> Borrador técnico fiel al sistema. Completar razón social, RNC y dirección física con asesoría legal antes del lanzamiento comercial definitivo.
      </div>
    </section>`;

  const privacyExtraHtml = [dataCategoriesHtml, cookiesHtml, processorsHtml, retentionHtml].join('\n    ');

  const pages = [
    {
      file: 'privacidad.html',
      slug: 'privacidad',
      title: 'Política de Privacidad y Retención de Datos',
      description: 'Política de privacidad, inventario de datos, cookies, terceros y tiempos de retención en Schopy.',
      sections: mod.PRIVACY_SECTIONS,
      extraHtml: privacyExtraHtml,
    },
    {
      file: 'terminos.html',
      slug: 'terminos',
      title: 'Términos y Condiciones de Uso',
      description: 'Condiciones de uso, elegibilidad 18+, transparencia de precios y uso de IA en Schopy.',
      sections: mod.TERMS_SECTIONS,
      extraHtml: '',
    },
    {
      file: 'reembolsos.html',
      slug: 'reembolsos',
      title: 'Política de Reembolso, Devoluciones y Garantía',
      description: 'Derechos del consumidor (Ley 358-05), plazos de devolución y reembolsos en Schopy.',
      sections: mod.REFUND_SECTIONS,
      extraHtml: '',
    },
  ];

  for (const page of pages) {
    const html = renderHtmlPage({
      title: page.title,
      description: page.description,
      sections: page.sections,
      extraHtml: page.extraHtml,
      activeSlug: page.slug,
      meta,
    });
    fs.writeFileSync(path.join(outDir, page.file), html, 'utf8');
  }

  console.log('PRERENDER_LEGAL_OK:', pages.map((p) => `public/${p.file}`).join(', '));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

