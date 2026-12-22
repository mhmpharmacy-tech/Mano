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
  const target = (options.target ?? 'generic').toLowerCase();
  const cliUpload = options.cliUpload === true;
  const fileEnv = options.ignoreEnvFile ? {} : parseDotEnv(path.join(rootDir, '.env'));
  const env = { ...fileEnv, ...(options.env ?? process.env) };

  const errors = [];
  const warnings = [];
  const checks = [];

  // 1. Node.js runtime check
  const majorNode = Number.parseInt(process.versions.node.split('.')[0], 10);
  if (majorNode < 22) {
    warnings.push(`Node.js ${process.versions.node} detected; Node.js 22+ or 24 LTS is recommended for native server.ts execution.`);
  } else {
    checks.push(`Node.js runtime OK (v${process.versions.node})`);
  }

  // 2. Trust proxy validation
  const trustProxy = (env.MANO_TRUST_PROXY ?? '1').trim().toLowerCase();
  if (!['false', '0', 'off', 'loopback', '1', '2', '3'].includes(trustProxy)) {
    errors.push('MANO_TRUST_PROXY must be "false", "loopback", or an integer hop count 1..3 (recommended: 1 behind Liara or cPanel proxy).');
  } else {
    checks.push(`MANO_TRUST_PROXY valid (${trustProxy})`);
  }

  // 3. Built frontend bundle presence
  const distIndex = path.join(rootDir, 'dist', 'index.html');
  const distPharmacist = path.join(rootDir, 'dist', 'pharmacist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    warnings.push(
      target === 'liara'
        ? 'dist/index.html is not built locally (Liara will run "npm run build" automatically during deployment).'
        : 'dist/index.html not found yet. Run "npm run build" before starting production mode.',
    );
  } else {
    checks.push('dist/index.html present');
  }
  if (!fs.existsSync(distPharmacist)) {
    warnings.push(
      target === 'liara'
        ? 'dist/pharmacist/index.html will be generated during Liara "npm run build".'
        : 'dist/pharmacist/index.html not found yet. Run "npm run build" to copy the dedicated Pharmacist Portal.',
    );
  } else {
    checks.push('dist/pharmacist/index.html present');
  }

  // 4. Restricted AI Gateway configuration checks (NEVER print secret values!)
  const clinicalEnabled = (env.MANO_CLINICAL_SERVICE_ENABLED ?? '').trim().toLowerCase() === 'true';
  const gatewayToken = (env.MANO_GATEWAY_ACCESS_TOKEN ?? '').trim();
  const geminiKey = (env.GEMINI_API_KEY ?? '').trim();
  const supportedCatalog = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-4-argon'];
  const allowedModels = (env.GEMINI_ALLOWED_MODELS ?? supportedCatalog.join(','))
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const selectedModel = (env.GEMINI_MODEL ?? 'gemini-3.8-flash').trim();

  if (!allowedModels.includes(selectedModel) || !supportedCatalog.includes(selectedModel)) {
    errors.push(`GEMINI_MODEL ("${selectedModel}") must be inside GEMINI_ALLOWED_MODELS and the supported Gemini catalog (${supportedCatalog.join(', ')}).`);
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

  // 6. Liara PaaS readiness checks (dual-app config, upload filter, regional AI advisory, Care mode)
  const liaraJsonPath = path.join(rootDir, 'liara.json');
  if (target === 'liara' || fs.existsSync(liaraJsonPath)) {
    if (!fs.existsSync(liaraJsonPath)) {
      errors.push('liara.json not found in repository root.');
    } else {
      try {
        const liaraCfg = JSON.parse(fs.readFileSync(liaraJsonPath, 'utf8'));
        const port = Number(liaraCfg.port);
        const nodeVersion = Number.parseInt(String(liaraCfg?.node?.version ?? ''), 10);
        const buildLocation = String(liaraCfg?.build?.location ?? '').trim().toLowerCase();

        if (!Number.isInteger(port) || port < 1 || port > 65535) {
          errors.push('liara.json must specify a valid integer "port" (recommended: 3000).');
        } else {
          checks.push(`liara.json port valid (${port})`);
        }

        if (!Number.isInteger(nodeVersion) || nodeVersion < 22) {
          errors.push('liara.json "node.version" must be 22 or 24 for native TypeScript runtime.');
        } else {
          checks.push(`liara.json node.version OK (${nodeVersion})`);
        }

        if (buildLocation && !['iran', 'germany'].includes(buildLocation)) {
          warnings.push(`liara.json build.location ("${buildLocation}") is unusual; expected "iran" or "germany".`);
        } else if (buildLocation) {
          checks.push(`liara.json build.location set (${buildLocation})`);
          if (clinicalEnabled && buildLocation === 'iran') {
            warnings.push('MANO_CLINICAL_SERVICE_ENABLED=true with Liara "iran" region: Google Gemini API may be geo-restricted from Iranian IPs unless hosted in Europe/Germany or routed via an approved upstream.');
          }
        }
      } catch {
        errors.push('liara.json is not valid JSON.');
      }
    }

    const liaraIgnorePath = path.join(rootDir, '.liaraignore');
    if (!fs.existsSync(liaraIgnorePath)) {
      errors.push('.liaraignore missing; Android/Gradle/keystore files would be uploaded to Liara.');
    } else {
      const ignoreContent = fs.readFileSync(liaraIgnorePath, 'utf8');
      const requiredExclusions = ['app/', 'gradle/', 'debug.keystore', '.env'];
      const missingExclusions = requiredExclusions.filter((entry) => !ignoreContent.includes(entry));
      if (missingExclusions.length > 0) {
        errors.push(`.liaraignore is missing critical exclusions: ${missingExclusions.join(', ')}`);
      } else {
        checks.push('.liaraignore excludes Android, Gradle, keystores, and local .env');
      }
      if (/^\s*independent-backend\/?\s*$/m.test(ignoreContent)) {
        errors.push('.liaraignore must NOT exclude independent-backend/ because Liara Care Review imports it at runtime.');
      }
      // A GitHub checkout and a filtered CLI upload are different build inputs.
      // Do not infer CLI completeness from the existence of files on this machine.
      const broadExcludes = new Set(ignoreContent.split(/\r?\n/).map(line=>line.trim()));
      const blocked = [
        ['app/', 'Android mascot source checked by prepare-mascot.mjs'],
        ['docs/', 'archived source images and manifests checked by the product-photo validator'],
        ['preview/', 'Vite preview HTML entry required by the build'],
      ].filter(([folder])=>broadExcludes.has(folder)||broadExcludes.has('/'+folder)||broadExcludes.has(folder.slice(0,-1)));
      if (blocked.length) {
        const reason = 'Liara CLI upload is not build-complete: '+blocked.map(([folder,why])=>folder+' ('+why+')').join('; ')+'. Use the full GitHub checkout route; do not remove security exclusions or bypass image validation.';
        (cliUpload ? errors : warnings).push(reason);
      } else if (cliUpload) {
        // A pattern inspection is not proof of the actual provider upload archive.
        errors.push('CLI upload completeness has not been independently established. Verify the actual filtered build inputs before deployment.');
      }
    }

    if (fs.existsSync(path.join(rootDir, 'liara.care.json'))) {
      checks.push('liara.care.json present for isolated PostgreSQL Care app');
    } else if (target === 'liara') {
      warnings.push('liara.care.json not found for secondary independent PostgreSQL Care deployment.');
    }
  }

  // 7. Independent PostgreSQL Care Liara Review validation (never print DB URLs or secrets!)
  if ((env.MANO_CARE_LIARA_REVIEW ?? '').trim().toLowerCase() === 'true') {
    if ((env.MANO_CARE_ENABLED ?? '').trim().toLowerCase() !== 'true') {
      errors.push('MANO_CARE_LIARA_REVIEW=true requires MANO_CARE_ENABLED=true.');
    }
    if ((env.VITE_MANO_PRIVATE_CARE ?? '').trim().toLowerCase() !== 'true') {
      errors.push('MANO_CARE_LIARA_REVIEW=true requires VITE_MANO_PRIVATE_CARE=true at build time.');
    }
    if ((env.VITE_MANO_ONLINE_ENABLED ?? '').trim().toLowerCase() === 'true') {
      errors.push('MANO_CARE_LIARA_REVIEW=true cannot be combined with VITE_MANO_ONLINE_ENABLED=true.');
    }
    if ((env.MANO_CARE_EDGE_CONFIRMED ?? '').trim().toLowerCase() !== 'true') {
      errors.push('MANO_CARE_LIARA_REVIEW=true requires MANO_CARE_EDGE_CONFIRMED=true.');
    }
    if ((env.MANO_CARE_OPERATOR_URL ?? '').trim()) {
      errors.push('MANO_CARE_OPERATOR_URL (DB owner credentials) must NEVER be set on the Liara web container.');
    }
    if (!(env.MANO_CARE_ORIGIN ?? '').trim().startsWith('https://')) {
      errors.push('MANO_CARE_LIARA_REVIEW=true requires an exact HTTPS MANO_CARE_ORIGIN.');
    }
    if (!(env.MANO_CARE_DATABASE_URL ?? '').trim()) {
      errors.push('MANO_CARE_LIARA_REVIEW=true requires least-privilege MANO_CARE_DATABASE_URL.');
    } else {
      checks.push('MANO_CARE_DATABASE_URL configured (redacted)');
    }
    if (!(env.MANO_CARE_EDGE_PROXY_IPS ?? '').trim()) {
      errors.push('MANO_CARE_LIARA_REVIEW=true requires verified MANO_CARE_EDGE_PROXY_IPS allowlist.');
    } else {
      checks.push('MANO_CARE_EDGE_PROXY_IPS configured');
    }
  }

  // 8. Android Digital Asset Links check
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
  const targetArg = process.argv.find((arg) => arg.startsWith('--target='));
  const target = targetArg ? targetArg.slice('--target='.length) : 'generic';
  const report = runHostPreflight({ target, cliUpload: process.argv.includes('--cli-upload') });
  console.log(`=== MANO Kid Host Preflight Report (${target}) ===`);
  for (const item of report.checks) console.log(`[OK]   ${item}`);
  for (const warn of report.warnings) console.warn(`[WARN] ${warn}`);
  for (const err of report.errors) console.error(`[FAIL] ${err}`);
  if (!report.ok) {
    process.exitCode = 1;
  }
}
