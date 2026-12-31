import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);

const SECRET_LEAK_PATTERNS = [
  /AIza[0-9A-Za-z\-_]{20,}/,
  /sk-[0-9A-Za-z]{20,}/,
  /postgres(?:ql)?:\/\/[^/\s]+:[^@\s]+@/i,
  /GEMINI_API_KEY/i,
  /MANO_GATEWAY_ACCESS_TOKEN/i,
];

export function validateVerifyTargetUrl(rawUrl, options = {}) {
  const allowLocalHttp = options.allowLocalHttp ?? true;
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new Error('Target URL is required (e.g. https://manokid.com or https://your-app.liara.run).');
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`Invalid target URL: "${rawUrl}"`);
  }
  if (parsed.username || parsed.password) {
    throw new Error('Target URL must not contain embedded credentials.');
  }
  const isLocalHost = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  if (parsed.protocol !== 'https:' && !(allowLocalHttp && parsed.protocol === 'http:' && isLocalHost)) {
    throw new Error('Remote verification targets must use HTTPS (HTTP is only allowed for localhost/127.0.0.1).');
  }
  return parsed.origin;
}

export function evaluateHealthPayload(rawText) {
  for (const pattern of SECRET_LEAK_PATTERNS) {
    if (pattern.test(rawText)) {
      return { ok: false, reason: 'Sensitive secret pattern detected in /api/health response!' };
    }
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, reason: '/api/health did not return valid JSON.' };
  }
  if (parsed?.ok !== true || parsed?.offlineEnginesIndependent !== true) {
    return { ok: false, reason: '/api/health missing ok=true or offlineEnginesIndependent=true.' };
  }
  return {
    ok: true,
    aiServiceAvailable: Boolean(parsed.aiServiceAvailable),
    clinicalServiceEnabled: Boolean(parsed.clinicalServiceEnabled),
  };
}

export function evaluatePharmacistCsp(cspHeader) {
  if (!cspHeader || typeof cspHeader !== 'string') {
    return { ok: false, reason: 'Missing Content-Security-Policy header on /pharmacist/.' };
  }
  const scriptDirective = cspHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.toLowerCase().startsWith('script-src '));
  if (!scriptDirective) {
    return { ok: false, reason: 'Missing script-src directive in /pharmacist/ CSP.' };
  }
  if (scriptDirective.includes("'unsafe-inline'") || scriptDirective.includes("'unsafe-eval'")) {
    return { ok: false, reason: '/pharmacist/ CSP must not permit unsafe-inline or unsafe-eval in script-src.' };
  }
  if (!scriptDirective.includes("'self'")) {
    return { ok: false, reason: "/pharmacist/ script-src must include 'self'." };
  }
  return { ok: true };
}

const ANDROID_RELEASE_PACKAGE = 'com.aistudio.manokids.rnkvpx';
const FINGERPRINT = /^(?:[0-9A-Fa-f]{2}:){31}[0-9A-Fa-f]{2}$/;
const isFingerprint = value => typeof value === 'string' && FINGERPRINT.test(value) && !/^00(?::00){31}$/.test(value);

export function evaluateAndroidAssetLinks(raw, expectedFingerprint) {
  let links;
  try { links = JSON.parse(raw); } catch { return {ok:false,reason:'Android App Links response is not JSON.'}; }
  if (!Array.isArray(links) || !links.length) return {ok:false,reason:'Android App Links statements are missing.'};
  if (expectedFingerprint !== undefined && !isFingerprint(expectedFingerprint)) return {ok:false,reason:'Expected Android signing fingerprint is invalid.'};
  const statements = links.filter(entry => Array.isArray(entry?.relation) && entry.relation.includes('delegate_permission/common.handle_all_urls'));
  if (!statements.length || statements.some(entry => entry.target?.namespace !== 'android_app' ||
    entry.target?.package_name !== ANDROID_RELEASE_PACKAGE ||
    !Array.isArray(entry.target.sha256_cert_fingerprints) || !entry.target.sha256_cert_fingerprints.length ||
    !entry.target.sha256_cert_fingerprints.every(isFingerprint))) {
    return {ok:false,reason:'Android App Links contain an unexpected package, placeholder or invalid certificate.'};
  }
  const fingerprints = statements.flatMap(entry=>entry.target.sha256_cert_fingerprints.map(value=>value.toUpperCase()));
  if (expectedFingerprint === undefined) return {ok:false,reason:'Android release signing fingerprint has not been independently supplied.'};
  if (fingerprints.some(value=>value !== expectedFingerprint.toUpperCase())) return {ok:false,reason:'Android App Links contain a certificate other than the verified release signing fingerprint.'};
  return {ok:true};
}

async function fetchChecked(url, init = {}, timeoutMs = 10_000) {
  return fetch(url, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

export async function runLiaraVerification(options = {}) {
  const baseOrigin = validateVerifyTargetUrl(options.webUrl, { allowLocalHttp: true });
  const careOrigin = options.careUrl
    ? validateVerifyTargetUrl(options.careUrl, { allowLocalHttp: true })
    : null;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const allowReviewWithoutDatabaseTls = options.allowReviewWithoutDatabaseTls === true;
  const androidReleaseFingerprint = options.androidReleaseFingerprint;
  const requireAndroidRelease = options.requireAndroidRelease === true || androidReleaseFingerprint !== undefined;

  const passed = [];
  const warnings = [];
  const failed = [];

  // 1. /api/health
  try {
    const res = await fetchChecked(`${baseOrigin}/api/health`, {}, timeoutMs);
    const text = await res.text();
    if (res.status !== 200) {
      failed.push(`GET /api/health returned HTTP ${res.status} (expected 200).`);
    } else {
      const evalResult = evaluateHealthPayload(text);
      if (!evalResult.ok) {
        failed.push(evalResult.reason);
      } else {
        passed.push(`GET /api/health OK (offlineEnginesIndependent=true, aiServiceAvailable=${evalResult.aiServiceAvailable})`);
      }
    }
  } catch (err) {
    failed.push(`GET /api/health request failed (${err instanceof Error ? err.name : 'network_error'}).`);
  }

  // 2. /api/ready
  try {
    const res = await fetchChecked(`${baseOrigin}/api/ready`, {}, timeoutMs);
    const data = await res.json();
    if (res.status === 200 && data?.ready === true) {
      passed.push('GET /api/ready OK (ready=true)');
    } else {
      failed.push(`GET /api/ready returned HTTP ${res.status} with ready=${String(data?.ready)}.`);
    }
  } catch {
    failed.push('GET /api/ready failed or returned non-JSON.');
  }

  // 3. Family Web Home (/) + security headers
  try {
    const res = await fetchChecked(`${baseOrigin}/`, {}, timeoutMs);
    const html = await res.text();
    if (res.status !== 200 || !html.includes('id="root"')) {
      failed.push(`GET / returned HTTP ${res.status} or missing root container.`);
    } else {
      passed.push('GET / Family Web App loaded');
    }
    if ((res.headers.get('x-content-type-options') || '').toLowerCase() !== 'nosniff') {
      failed.push('Missing X-Content-Type-Options: nosniff on /.');
    }
    if ((res.headers.get('x-frame-options') || '').toUpperCase() !== 'DENY') {
      failed.push('Missing X-Frame-Options: DENY on /.');
    }
    if (!res.headers.get('content-security-policy')) {
      warnings.push('Content-Security-Policy header absent on / (ensure NODE_ENV=production on Liara).');
    } else {
      passed.push('Security headers & CSP active on /');
    }
  } catch {
    failed.push('GET / failed.');
  }

  // 4. Dedicated Pharmacist Web Portal (/pharmacist/) + strict CSP + external assets
  try {
    const res = await fetchChecked(`${baseOrigin}/pharmacist/`, {}, timeoutMs);
    const html = await res.text();
    if (res.status !== 200 || !html.includes('/pharmacist/portal.js')) {
      failed.push(`GET /pharmacist/ returned HTTP ${res.status} or missing external portal.js.`);
    } else {
      passed.push('GET /pharmacist/ Dedicated Pharmacist Portal reachable');
    }
    const cspEval = evaluatePharmacistCsp(res.headers.get('content-security-policy'));
    if (!cspEval.ok) {
      failed.push(cspEval.reason);
    } else {
      passed.push('GET /pharmacist/ strict CSP verified (zero unsafe-inline scripts)');
    }
    for (const asset of ['/pharmacist/portal.js', '/pharmacist/portal.css']) {
      const assetRes = await fetchChecked(`${baseOrigin}${asset}`, {}, timeoutMs);
      if (assetRes.status !== 200) {
        failed.push(`GET ${asset} returned HTTP ${assetRes.status}.`);
      }
    }
  } catch {
    failed.push('Dedicated Pharmacist Portal verification failed.');
  }

  // 5. Offline clinical guide & Iranian medication studio photos
  for (const imgPath of [
    '/assets/images/img_guide_abdominal_pain.jpg',
    '/assets/images/img_guide_skin_glass_test.jpg',
    '/assets/images/img_med_acetaminophen_ir.jpg',
    '/assets/orbit/companion.webp',
    '/assets/orbit/fever.webp',
    '/assets/orbit/care.webp',
    '/assets/images/orbit-supplement-sprite.webp',
  ]) {
    try {
      const res = await fetchChecked(`${baseOrigin}${imgPath}`, {}, timeoutMs);
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (res.status === 200 && ctype.startsWith('image/')) {
        passed.push(`Static clinical asset OK (${imgPath})`);
      } else {
        failed.push(`Static clinical asset ${imgPath} returned HTTP ${res.status} (${ctype || 'no content-type'}).`);
      }
    } catch {
      failed.push(`Failed fetching static asset ${imgPath}.`);
    }
  }

  // 6. Fail-Closed AI Gateway probe (must reject unauthenticated POST)
  try {
    const res = await fetchChecked(
      `${baseOrigin}/api/gemini/visit-draft`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ childAgeMonths: 24, symptoms: 'smoke-test' }),
      },
      timeoutMs,
    );
    if ([401, 403, 503].includes(res.status)) {
      passed.push(`POST /api/gemini/visit-draft unauthenticated request blocked (HTTP ${res.status})`);
    } else {
      failed.push(`POST /api/gemini/visit-draft returned unexpected HTTP ${res.status} without gateway token!`);
    }
  } catch {
    failed.push('POST /api/gemini/visit-draft probe failed.');
  }

  // 7. Android Digital Asset Links: optional for web-only checks, mandatory for release.
  const androidIssues = requireAndroidRelease ? failed : warnings;
  try {
    const res = await fetchChecked(`${baseOrigin}/.well-known/assetlinks.json`, {redirect:'error'}, timeoutMs);
    if (res.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(res.headers.get('content-type') || '')) {
      androidIssues.push('Android App Links endpoint did not return HTTP 200 application/json.');
    } else {
      const result = evaluateAndroidAssetLinks(await res.text(),androidReleaseFingerprint);
      if (!result.ok) androidIssues.push(result.reason);
      else passed.push('Android App Links match supplied release signing certificate and package; device verification still required.');
    }
  } catch {
    androidIssues.push('Android App Links endpoint verification failed.');
  }

  // 8. Optional Independent PostgreSQL Care Backend readiness probe (read-only)
  if (careOrigin) {
    try {
      const res = await fetchChecked(
        `${careOrigin}/api/care/ready`,
        { headers: { 'x-mano-care': '1' }, redirect: 'error' },
        timeoutMs,
      );
      const data = await res.json();
      if (res.status !== 200 || data?.ready !== true || data?.contract !== 'mano-care-v1' || typeof data.databaseTls !== 'boolean') {
        failed.push(`Independent Care readiness contract rejected (HTTP ${res.status}).`);
      } else if (!data.databaseTls) {
        if (allowReviewWithoutDatabaseTls) {
          warnings.push('SYNTHETIC REVIEW ONLY: database TLS is absent; real patient records remain blocked.');
        } else {
          failed.push('Independent Care database TLS absent; not ready for real patient records.');
        }
      } else {
        passed.push('Independent Care Backend ready (contract=mano-care-v1, databaseTls=true); not a production approval');
      }
    } catch {
      failed.push('Independent Care Backend /api/care/ready check failed.');
    }
  }

  return {
    ok: failed.length === 0,
    reviewOnly: allowReviewWithoutDatabaseTls,
    passed,
    warnings,
    failed,
  };
}

const isDirectRun = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const args = process.argv.slice(2);
  const webUrl = args.find((a) => !a.startsWith('--'));
  const careArg = args.find((a) => a.startsWith('--care-url='));
  const careUrl = careArg ? careArg.slice('--care-url='.length) : undefined;
  const allowReviewWithoutDatabaseTls = args.includes('--synthetic-review-only');
  const androidArg = args.find(a=>a.startsWith('--android-release-sha256='));
  const androidReleaseFingerprint = androidArg?.slice('--android-release-sha256='.length);
  const requireAndroidRelease = args.includes('--require-android-release') || androidArg !== undefined;

  if (!webUrl) {
    console.error('Usage: npm run verify:liara -- https://your-app.liara.run [--care-url=https://care.manokid.com] [--require-android-release --android-release-sha256=<SHA256>]');
    process.exit(1);
  }

  runLiaraVerification({ webUrl, careUrl, allowReviewWithoutDatabaseTls, requireAndroidRelease, androidReleaseFingerprint })
    .then((report) => {
      console.log('=== MANO Kid Liara Post-Deploy Verification ===');
      if (report.reviewOnly) console.warn('[WARN] Synthetic review only; no production authorization.');
      for (const item of report.passed) console.log(`[PASS] ${item}`);
      for (const warn of report.warnings) console.warn(`[WARN] ${warn}`);
      for (const err of report.failed) console.error(`[FAIL] ${err}`);
      if (!report.ok) process.exitCode = 1;
    })
    .catch((err) => {
      console.error(`[FAIL] ${err instanceof Error ? err.message : String(err)}`);
      process.exitCode = 1;
    });
}
