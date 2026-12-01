import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseDotEnv(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) return result;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

export function runHostPreflight(options = {}) {
  const rootDir = options.rootDir ?? ROOT;
  const fileEnv = options.ignoreEnvFile ? {} : parseDotEnv(path.join(rootDir, '.env'));
  const env = { ...fileEnv, ...(options.env ?? process.env) };

  const errors = [];
  const warnings = [];
  const checks = [];

  // 1. Node.js runtime check
  const majorNode = Number.parseInt(process.versions.node.split('.')[0], 10);
  if (majorNode < 22) {
    warnings.push(`Node.js ${process.versions.node} detected; Node.js 22 LTS is recommended on cPanel/DirectAdmin for native server.ts execution.`);
  } else {
    checks.push(`Node.js runtime OK (v${process.versions.node})`);
  }

  // 2. Trust proxy validation
  const trustProxy = (env.MANO_TRUST_PROXY ?? '1').trim().toLowerCase();
  if (!['false', '0', 'off', 'loopback', '1', '2', '3'].includes(trustProxy)) {
    errors.push('MANO_TRUST_PROXY must be "false", "loopback", or an integer hop count 1..3 (recommended: 1 on cPanel/DirectAdmin).');
  } else {
    checks.push(`MANO_TRUST_PROXY valid (${trustProxy})`);
  }

  // 3. Built frontend bundle presence
  const distIndex = path.join(rootDir, 'dist', 'index.html');
  const distPharmacist = path.join(rootDir, 'dist', 'pharmacist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    warnings.push('dist/index.html not found yet. Run "npm run build" before starting production mode.');
  } else {
    checks.push('dist/index.html present');
  }
  if (!fs.existsSync(distPharmacist)) {
    warnings.push('dist/pharmacist/index.html not found yet. Run "npm run build" to copy the dedicated Pharmacist Portal.');
  } else {
    checks.push('dist/pharmacist/index.html present');
  }

  // 4. Restricted AI Gateway configuration checks (NEVER print secret values!)
  const clinicalEnabled = (env.MANO_CLINICAL_SERVICE_ENABLED ?? '').trim().toLowerCase() === 'true';
  const gatewayToken = (env.MANO_GATEWAY_ACCESS_TOKEN ?? '').trim();
  const geminiKey = (env.GEMINI_API_KEY ?? '').trim();
  const allowedModels = (env.GEMINI_ALLOWED_MODELS ?? 'gemini-2.5-flash,gemini-2.5-flash-lite')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const selectedModel = (env.GEMINI_MODEL ?? 'gemini-2.5-flash').trim();

  if (!allowedModels.includes(selectedModel)) {
    errors.push(`GEMINI_MODEL ("${selectedModel}") is not inside GEMINI_ALLOWED_MODELS.`);
  } else {
    checks.push(`GEMINI_MODEL allowlisted (${selectedModel})`);
  }

  if (clinicalEnabled) {
    if (!geminiKey) {
      errors.push('MANO_CLINICAL_SERVICE_ENABLED=true requires GEMINI_API_KEY in server environment (never expose to client).');
    } else if (geminiKey.length < 20) {
      errors.push('GEMINI_API_KEY appears malformed (too short).');
    } else {
      checks.push('GEMINI_API_KEY configured (redacted)');
    }

    if (gatewayToken.length < 32) {
      errors.push('MANO_CLINICAL_SERVICE_ENABLED=true requires MANO_GATEWAY_ACCESS_TOKEN with at least 32 random characters.');
    } else {
      checks.push('MANO_GATEWAY_ACCESS_TOKEN strength OK (>=32 chars, redacted)');
    }
  } else {
    checks.push('AI Gateway fail-closed by default (offline deterministic engines active)');
  }

  // 5. Optional Web Online Firebase consistency
  if ((env.VITE_MANO_ONLINE_ENABLED ?? '').trim().toLowerCase() === 'true') {
    const requiredViteKeys = [
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_APP_ID',
      'VITE_FIREBASE_APPCHECK_SITE_KEY',
    ];
    for (const key of requiredViteKeys) {
      if (!(env[key] ?? '').trim()) {
        errors.push(`VITE_MANO_ONLINE_ENABLED=true requires ${key} during "npm run build".`);
      }
    }
  }

  // 6. Android Digital Asset Links check
  const assetLinksPath = path.join(rootDir, 'public', '.well-known', 'assetlinks.json');
  if (fs.existsSync(assetLinksPath)) {
    const raw = fs.readFileSync(assetLinksPath, 'utf8');
    if (raw.includes('REPLACE_WITH') || raw.includes('00:00:00:00')) {
      warnings.push('public/.well-known/assetlinks.json still contains placeholder SHA-256 fingerprint; replace with release keystore SHA-256 before public Android App Links.');
    }
  }

  return {
    ok: errors.length === 0,
    checks,
    warnings,
    errors,
  };
}

const isDirectRun = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const report = runHostPreflight();
  console.log('=== MANO Kid Host Preflight Report ===');
  for (const item of report.checks) console.log(`[OK]   ${item}`);
  for (const warn of report.warnings) console.warn(`[WARN] ${warn}`);
  for (const err of report.errors) console.error(`[FAIL] ${err}`);
  if (!report.ok) {
    process.exitCode = 1;
  }
}
