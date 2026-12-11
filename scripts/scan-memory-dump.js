'use strict';

/**
 * Escáner de volcados de memoria, buffers de proceso y artefactos del repositorio
 * para detectar credenciales o secretos en texto plano (MITRE T1552 / T1003).
 *
 * Uso:
 *   node scripts/scan-memory-dump.js [ruta-opcional-de-volcado.dmp]
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

const SECRET_RULES = [
  { name: 'Private Key PEM', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { name: 'Groq API Key', regex: /\bgsk_[A-Za-z0-9]{20,}\b/g },
  { name: 'OpenAI / Stripe Secret Key', regex: /\bsk_(?:live|test)_[A-Za-z0-9]{16,}\b/g },
  { name: 'OpenAI Project Key', regex: /\bsk-proj-[A-Za-z0-9_-]{20,}\b/g },
  { name: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'GitHub Token', regex: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/g },
  { name: 'Supabase Service Role JWT', regex: /\beyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/g },
  { name: 'URI with Embedded Password', regex: /\b(?:postgres|mysql|redis|mongodb):\/\/[^:\s/]+:[^@\s]{6,}@[^\s/]+/gi },
];

const IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  '.expo',
  'dist',
  'web-build',
  'Anthropic-Cybersecurity-Skills',
  'build',
  '.gradle',
  'target',
]);

const IGNORE_FILES = new Set([
  'scan-memory-dump.js',
  '.env.example',
  '.env',
  '.env.local',
  '.secret.local',
]);

const TEXT_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.rs', '.toml', '.json', '.md', '.txt', '.log', '.env', '.sql', '.html', '.yml', '.yaml',
]);

function redactMatch(val) {
  const s = String(val || '');
  if (s.length <= 12) return '****';
  return `${s.slice(0, 6)}...****(${s.length})`;
}

const PUBLIC_FIREBASE_CONFIG_FILES = new Set([
  'google-services.json',
  'android\\app\\google-services.json',
  'android/app/google-services.json',
]);

function scanTextBuffer(label, content) {
  const findings = [];
  const advisories = [];
  for (const rule of SECRET_RULES) {
    rule.regex.lastIndex = 0;
    let match;
    while ((match = rule.regex.exec(content)) !== null) {
      const sample = match[0];
      if (/tu-|placeholder|example|dummy|test_secret|REDACTED|00000000/i.test(sample)) {
        continue;
      }
      const entry = {
        source: label,
        rule: rule.name,
        redacted: redactMatch(sample),
      };
      if (rule.name === 'Google API Key' && PUBLIC_FIREBASE_CONFIG_FILES.has(label)) {
        advisories.push({
          ...entry,
          note: 'Clave pública de cliente Firebase (restringir por paquete/SHA-1 y Referrers en GCP)',
        });
      } else {
        findings.push(entry);
      }
      if (findings.length + advisories.length >= 25) break;
    }
  }
  return { findings, advisories };
}

function collectFiles(dir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, out);
    } else if (entry.isFile()) {
      if (IGNORE_FILES.has(entry.name)) continue;
      if (fullPath.includes(`${path.sep}tests${path.sep}`)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXTENSIONS.has(ext) || /\.(dmp|raw|vmem|core|bin)$/i.test(entry.name)) {
        out.push(fullPath);
      }
    }
  }
  return out;
}

function scanDumpOrWorkspace(dumpArg) {
  const findings = [];
  const advisories = [];

  if (dumpArg) {
    const absDump = path.resolve(dumpArg);
    if (!fs.existsSync(absDump)) {
      console.error(`Volcado no encontrado: ${absDump}`);
      process.exit(2);
    }
    const stat = fs.statSync(absDump);
    const maxBytes = 64 * 1024 * 1024;
    const fd = fs.openSync(absDump, 'r');
    const chunkSize = 1024 * 1024;
    const buf = Buffer.alloc(chunkSize);
    let offset = 0;
    try {
      while (offset < Math.min(stat.size, maxBytes)) {
        const bytesRead = fs.readSync(fd, buf, 0, chunkSize, offset);
        if (bytesRead <= 0) break;
        const textChunk = buf.subarray(0, bytesRead).toString('latin1').replace(/[^\x20-\x7E\n]/g, ' ');
        const res = scanTextBuffer(`${path.basename(absDump)}@0x${offset.toString(16)}`, textChunk);
        findings.push(...res.findings);
        advisories.push(...res.advisories);
        offset += bytesRead;
      }
    } finally {
      fs.closeSync(fd);
    }
    return { mode: 'dump-file', scannedTarget: absDump, findings, advisories };
  }

  // 1) Auditar variables de entorno activas del proceso Node (detecta secretos cargados sin aislamiento)
  const runtimeSecrets = [];
  for (const [k, v] of Object.entries(process.env)) {
    if (!v) continue;
    if (/^(SUPABASE_SERVICE_ROLE|FIREBASE_PRIVATE_KEY|GROQ_API_KEY|ANTHROPIC_API_KEY|STRIPE_SECRET_KEY)$/i.test(k)) {
      runtimeSecrets.push({ source: `process.env.${k}`, rule: 'Sensitive Env Loaded', redacted: redactMatch(v) });
    }
  }

  // 2) Escanear artefactos del workspace + posibles volcados locales en disco
  const files = collectFiles(ROOT_DIR);
  for (const filePath of files) {
    try {
      const stat = fs.statSync(filePath);
      if (stat.size > 5 * 1024 * 1024) continue;
      const content = fs.readFileSync(filePath, 'utf8');
      const rel = path.relative(ROOT_DIR, filePath);
      const res = scanTextBuffer(rel, content);
      findings.push(...res.findings);
      advisories.push(...res.advisories);
    } catch {
      // Archivo ilegible o binario protegido
    }
  }

  // 3) Auditar estado de heap V8 actual (sin volcar datos sensibles a consola)
  const mem = process.memoryUsage();
  return {
    mode: 'workspace-and-runtime',
    filesScanned: files.length,
    heapUsedMB: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
    runtimeEnvNotices: runtimeSecrets.length,
    findings,
    advisories,
  };
}

const targetArg = process.argv[2] || '';
const result = scanDumpOrWorkspace(targetArg);

console.log(JSON.stringify(result, null, 2));
if (result.findings.length > 0) {
  console.error(`ALERTA: Se encontraron ${result.findings.length} posibles credenciales expuestas.`);
  process.exit(1);
}
console.log('MEMORY_CREDENTIAL_SCAN_OK: 0 secretos sin cifrar detectados.');
process.exit(0);
