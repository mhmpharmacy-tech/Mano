import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { runHostPreflight } from '../scripts/preflight-host.mjs';
import {
  evaluateHealthPayload,
  evaluateAndroidAssetLinks,
  evaluatePharmacistCsp,
  runLiaraVerification,
  validateVerifyTargetUrl,
} from '../scripts/liara-verify.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

test('Liara configs and .liaraignore exclude Android/keystores while preserving Web + independent-backend', () => {
  for (const cfgName of ['liara.json', 'liara.care.json']) {
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, cfgName), 'utf8'));
    assert.equal(cfg.port, 3000);
    assert.equal(String(cfg.node?.version), '24');
    assert.equal(cfg.node?.timezone, 'Asia/Tehran');
    assert.ok(['iran', 'germany'].includes(cfg.build?.location));
  }

  const rootIgnore = fs.readFileSync(path.join(ROOT, '.liaraignore'), 'utf8');
  for (const excluded of ['app/', 'gradle/', 'debug.keystore', '*.apk', '.env', 'node_modules/']) {
    assert.ok(rootIgnore.includes(excluded), `.liaraignore should exclude ${excluded}`);
  }
  assert.doesNotMatch(rootIgnore, /^\s*independent-backend\/?\s*$/m);
  assert.doesNotMatch(rootIgnore, /^\s*server\/?\s*$/m);
  assert.doesNotMatch(rootIgnore, /^\s*public\/?\s*$/m);

  assert.ok(fs.existsSync(path.join(ROOT, 'independent-backend', '.liaraignore')));
  assert.ok(fs.existsSync(path.join(ROOT, 'independent-backend', '.env.example')));
  assert.ok(fs.existsSync(path.join(ROOT, 'DEPLOYMENT_LIARA.md')));

  const startWebSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'start-web.mjs'), 'utf8');
  assert.match(startWebSrc, /major >= 24/);
  assert.match(startWebSrc, /MANO_CARE_LIARA_REVIEW === 'true'/);
});

test('server/webRuntime.ts defaults trust proxy to 1 bounded hop on Liara when unset', () => {
  const webRuntimeSrc = fs.readFileSync(path.join(ROOT, 'server', 'webRuntime.ts'), 'utf8');
  assert.match(webRuntimeSrc, /LIARA_APP_NAME/);
  assert.match(webRuntimeSrc, /return runningOnLiara \? 1 : false/);
});

test('Liara preflight validates both main app and isolated PostgreSQL care app without echoing secrets', () => {
  const mainReport = runHostPreflight({
    target: 'liara',
    ignoreEnvFile: true,
    env: {
      MANO_TRUST_PROXY: '1',
      MANO_CLINICAL_SERVICE_ENABLED: 'false',
      GEMINI_MODEL: 'gemini-3.8-flash',
      GEMINI_ALLOWED_MODELS: 'gemini-3.8-flash,gemini-3.5-flash-lite,gemini-4-argon',
    },
  });
  assert.equal(mainReport.ok, true, `Unexpected preflight errors: ${mainReport.errors.join('; ')}`);
  assert.ok(mainReport.checks.some((c) => c.includes('liara.json node.version OK')));
  assert.ok(mainReport.checks.some((c) => c.includes('.liaraignore excludes Android')));

  const fakeDbUrl = 'postgresql://mano_care_app:TOP_SECRET_PASS_999@mano-db:5432/mano_care';
  const badCareReport = runHostPreflight({
    target: 'liara',
    ignoreEnvFile: true,
    env: {
      MANO_CARE_LIARA_REVIEW: 'true',
      MANO_CARE_ENABLED: 'true',
      VITE_MANO_PRIVATE_CARE: 'true',
      MANO_CARE_EDGE_CONFIRMED: 'true',
      MANO_CARE_ORIGIN: 'https://care.manokid.com',
      MANO_CARE_DATABASE_URL: fakeDbUrl,
      MANO_CARE_OPERATOR_URL: 'postgresql://owner:BAD@mano-db:5432/mano_care',
      MANO_CARE_EDGE_PROXY_IPS: '10.0.0.2',
    },
  });
  assert.equal(badCareReport.ok, false);
  assert.ok(badCareReport.errors.some((e) => e.includes('MANO_CARE_OPERATOR_URL')));
  assert.doesNotMatch(JSON.stringify(badCareReport), /TOP_SECRET_PASS_999/);
});

test('liara-verify.mjs validates URLs, strict Pharmacist CSP, secret redaction, and full live HTTP verification', async () => {
  assert.throws(() => validateVerifyTargetUrl('http://example.com'), /HTTPS/);
  assert.throws(() => validateVerifyTargetUrl('https://user:pass@manokid.com'), /credentials/);
  assert.equal(validateVerifyTargetUrl('https://manokid.com/path'), 'https://manokid.com');

  assert.equal(evaluateHealthPayload('{"ok":true,"offlineEnginesIndependent":true,"aiServiceAvailable":false}').ok, true);
  assert.equal(evaluateHealthPayload('{"ok":true,"leaked":"AIzaSyDummySecretKey123456789012345"}').ok, false);

  assert.equal(evaluatePharmacistCsp("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'").ok, true);
  assert.equal(evaluatePharmacistCsp("default-src 'self'; script-src 'self' 'unsafe-inline'").ok, false);

  const releaseFingerprint = Array(32).fill('AB').join(':');
  const otherFingerprint = Array(32).fill('CD').join(':');
  const statement = { relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'com.aistudio.manokids.rnkvpx', sha256_cert_fingerprints: [releaseFingerprint] } };
  let assetLinks = [statement];
  assert.equal(evaluateAndroidAssetLinks(JSON.stringify(assetLinks),releaseFingerprint).ok,true);
  assert.equal(evaluateAndroidAssetLinks(JSON.stringify(assetLinks)).ok,false);
  assert.equal(evaluateAndroidAssetLinks(JSON.stringify(assetLinks),otherFingerprint).ok,false);
  assert.equal(evaluateAndroidAssetLinks(JSON.stringify(assetLinks),'REPLACE_WITH').ok,false);
  assert.equal(evaluateAndroidAssetLinks('{}',releaseFingerprint).ok,false);
  assert.equal(evaluateAndroidAssetLinks(JSON.stringify([{relation:statement.relation}]),releaseFingerprint).ok,false);
  assert.equal(evaluateAndroidAssetLinks(JSON.stringify([{...statement,target:{...statement.target,sha256_cert_fingerprints:[releaseFingerprint,otherFingerprint]}}]),releaseFingerprint).ok,false);
  assert.equal(evaluateAndroidAssetLinks(JSON.stringify([{...statement,target:{...statement.target,package_name:'com.aistudio.manokids.rnkvpx.review'}}]),releaseFingerprint).ok,false);
  let carePayload = { ready: true, contract: 'mano-care-v1', databaseTls: true };
  // Spin up ephemeral local HTTP server simulating a compliant Liara dual-app deployment
  const server = http.createServer((req, res) => {
    const url = req.url || '/';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'");

    if (url === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, clinicalServiceEnabled: false, aiServiceAvailable: false, offlineEnginesIndependent: true }));
      return;
    }
    if (url === '/api/ready') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ready: true }));
      return;
    }
    if (url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<html lang="fa" dir="rtl"><body><div id="root"></div></body></html>');
      return;
    }
    if (url === '/pharmacist/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<html lang="fa" dir="rtl"><head><link rel="stylesheet" href="/pharmacist/portal.css"></head><body><script src="/pharmacist/portal.js"></script></body></html>');
      return;
    }
    if (url === '/pharmacist/portal.js' || url === '/pharmacist/portal.css') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('/* ok */');
      return;
    }
    if (url.startsWith('/assets/') && url.endsWith('.webp')) {
      res.writeHead(200, { 'Content-Type': 'image/webp' });
      res.end('test-webp');
      return;
    }
    if (url.startsWith('/assets/images/') && url.endsWith('.jpg')) {
      res.writeHead(200, { 'Content-Type': 'image/jpeg' });
      res.end(Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
      return;
    }
    if (url === '/api/gemini/visit-draft' && req.method === 'POST') {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ code: 'AI_SERVICE_DISABLED' }));
      return;
    }
    if (url === '/.well-known/assetlinks.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(assetLinks));
      return;
    }
    if (url === '/api/care/ready' && req.headers['x-mano-care'] === '1') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(carePayload));
      return;
    }
    res.writeHead(404);
    res.end('Not Found');
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const addr = server.address();
    const baseUrl = `http://127.0.0.1:${addr.port}`;
    const report = await runLiaraVerification({ webUrl: baseUrl, careUrl: baseUrl });
    assert.equal(report.ok, true, `Expected verification pass, got failures: ${report.failed.join('; ')}`);
    assert.ok(report.passed.some((p) => p.includes('Independent Care Backend ready')));
    assert.equal(report.reviewOnly, false);
    assert.ok(report.warnings.some(p=>p.includes('fingerprint has not been independently supplied')));
    const noFingerprint = await runLiaraVerification({webUrl:baseUrl,requireAndroidRelease:true});
    assert.equal(noFingerprint.ok,false);
    const signed = await runLiaraVerification({webUrl:baseUrl,androidReleaseFingerprint:releaseFingerprint});
    assert.equal(signed.ok,true);
    assert.ok(signed.passed.some(p=>p.includes('match supplied release signing certificate')));
    assetLinks = [{...statement,target:{...statement.target,sha256_cert_fingerprints:[releaseFingerprint,'REPLACE_WITH']}}];
    const placeholder = await runLiaraVerification({webUrl:baseUrl,androidReleaseFingerprint:releaseFingerprint});
    assert.equal(placeholder.ok,false);
    assetLinks = [statement];
    carePayload = { ready: true, contract: 'mano-care-v1', databaseTls: false };
    const blocked = await runLiaraVerification({ webUrl: baseUrl, careUrl: baseUrl });
    assert.equal(blocked.ok, false);
    assert.ok(blocked.failed.some(p => p.includes('database TLS absent')));
    const review = await runLiaraVerification({ webUrl: baseUrl, careUrl: baseUrl, allowReviewWithoutDatabaseTls: true });
    assert.equal(review.ok, true);
    assert.equal(review.reviewOnly, true);
    assert.ok(review.warnings.some(p => p.includes('SYNTHETIC REVIEW ONLY')));
    assert.ok(!review.passed.some(p => p.includes('Independent Care Backend ready')));
    carePayload = { ready: true, contract: 'mano-care-v1', databaseTls: 'true', private: 'SYNTHETIC_SECRET_MARKER' };
    const malformed = await runLiaraVerification({ webUrl: baseUrl, careUrl: baseUrl, allowReviewWithoutDatabaseTls: true });
    assert.equal(malformed.ok, false);
    assert.doesNotMatch(JSON.stringify(malformed), /SYNTHETIC_SECRET_MARKER/);
  } finally {
    server.close();
  }
});
