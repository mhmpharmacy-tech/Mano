import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MEDICATIONS_CATALOG } from '../src/data/medications.ts';
import { SYMPTOM_FLOWS } from '../src/data/symptomFlows.ts';
import { evaluateTriage } from '../src/domain/triageEngine.ts';
import { runHostPreflight } from '../scripts/preflight-host.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

test('all 10 Iranian medications have real offline photos synced across Web and Android', () => {
  assert.equal(MEDICATIONS_CATALOG.length, 10);
  for (const med of MEDICATIONS_CATALOG) {
    assert.ok(med.photoPath, `Medication ${med.slug} must define photoPath`);
    assert.match(med.photoPath, /^\/assets\/images\/[a-z0-9_]+\.jpg$/);
    const filename = path.basename(med.photoPath);
    const webAsset = path.join(ROOT, 'public', 'assets', 'images', filename);
    const androidAsset = path.join(ROOT, 'app', 'src', 'main', 'res', 'drawable', filename);
    assert.ok(fs.existsSync(webAsset), `Missing Web asset: ${webAsset}`);
    assert.ok(fs.existsSync(androidAsset), `Missing Android drawable: ${androidAsset}`);
  }
});

test('every symptom flow relatedMedicationSlugs resolves cleanly and abdominal_pain + skin_rash have real guide illustrations', () => {
  const validSlugs = new Set(MEDICATIONS_CATALOG.map((m) => m.slug));
  for (const flow of SYMPTOM_FLOWS) {
    for (const slug of flow.relatedMedicationSlugs) {
      assert.ok(validSlugs.has(slug), `Broken medication slug "${slug}" in symptom flow "${flow.id}"`);
    }
    if (flow.heroImageKey) {
      const filename = path.basename(flow.heroImageKey);
      assert.ok(fs.existsSync(path.join(ROOT, 'public', 'assets', 'images', filename)), `Missing Web hero image: ${filename}`);
      if (filename.startsWith('img_guide_')) {
        assert.ok(fs.existsSync(path.join(ROOT, 'app', 'src', 'main', 'res', 'drawable', filename)), `Missing Android drawable: ${filename}`);
      }
    }
  }
  const abd = SYMPTOM_FLOWS.find((f) => f.id === 'abdominal_pain');
  const skin = SYMPTOM_FLOWS.find((f) => f.id === 'skin_rash');
  assert.ok(abd && abd.heroImageKey?.includes('img_guide_abdominal_pain.jpg'));
  assert.ok(skin && skin.heroImageKey?.includes('img_guide_skin_glass_test.jpg'));
  for (const guideFile of [
    'img_guide_abdominal_pain.jpg',
    'img_guide_skin_eczema.jpg',
    'img_guide_skin_glass_test.jpg',
    'img_guide_skin_hives_heat.jpg',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', 'assets', 'images', guideFile)));
    assert.ok(fs.existsSync(path.join(ROOT, 'app', 'src', 'main', 'res', 'drawable', guideFile)));
  }
});

test('deterministic offline triage escalates abdominal_pain & skin_rash red flags to URGENT_EMERGENCY without self-care', () => {
  const abd = SYMPTOM_FLOWS.find((f) => f.id === 'abdominal_pain');
  const skin = SYMPTOM_FLOWS.find((f) => f.id === 'skin_rash');
  assert.ok(abd && skin);

  const abdUrgent = evaluateTriage({
    flow: abd,
    ageBand: 'PRESCHOOL_3_6Y',
    temperatureCelsius: 37.8,
    durationHours: 6,
    selectedRedFlagIds: new Set(['abd_rlq_severe']),
  });
  assert.equal(abdUrgent.outcome, 'URGENT_EMERGENCY');
  assert.equal(abdUrgent.canShowSelfCare, false);
  assert.equal(abdUrgent.showPharmacistOption, false);

  const abd24h = evaluateTriage({
    flow: abd,
    ageBand: 'SCHOOL_6_PLUS',
    temperatureCelsius: 37.0,
    durationHours: 26,
    selectedRedFlagIds: new Set(),
  });
  assert.equal(abd24h.outcome, 'NEEDS_TIMELY_REVIEW');

  const skinGlass = evaluateTriage({
    flow: skin,
    ageBand: 'TODDLER_1_3Y',
    temperatureCelsius: 38.6,
    durationHours: 4,
    selectedRedFlagIds: new Set(['rash_glass_nonblanch']),
  });
  assert.equal(skinGlass.outcome, 'URGENT_EMERGENCY');
  assert.equal(skinGlass.canShowSelfCare, false);

  const skinAnaphylaxis = evaluateTriage({
    flow: skin,
    ageBand: 'PRESCHOOL_3_6Y',
    temperatureCelsius: null,
    durationHours: 1,
    selectedRedFlagIds: new Set(['rash_anaphylaxis']),
  });
  assert.equal(skinAnaphylaxis.outcome, 'URGENT_EMERGENCY');
  assert.equal(skinAnaphylaxis.canShowSelfCare, false);
});

test('dedicated Pharmacist Web Portal has zero inline scripts/styles and strict CSP removes unsafe-inline on /pharmacist/', () => {
  const html = fs.readFileSync(path.join(ROOT, 'public', 'pharmacist', 'index.html'), 'utf8');
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, 'Pharmacist portal must not contain inline scripts');
  assert.doesNotMatch(html, /<style\b/i, 'Pharmacist portal must use external CSS');
  assert.match(html, /src="\/pharmacist\/portal\.js"/);
  assert.match(html, /href="\/pharmacist\/portal\.css"/);

  const webRuntimeSrc = fs.readFileSync(path.join(ROOT, 'server', 'webRuntime.ts'), 'utf8');
  assert.match(webRuntimeSrc, /const legacyInline = \/\^\\\/preview\(\?:\\\/\|\$\)\/\.test\(requestPath\)/);
  assert.match(webRuntimeSrc, /export function resolveTrustProxySetting/);

  const askScreenSrc = fs.readFileSync(path.join(ROOT, 'src', 'screens', 'AskPharmacistScreen.tsx'), 'utf8');
  assert.match(askScreenSrc, /href="\/pharmacist\/"/);
  assert.doesNotMatch(askScreenSrc, /id: 'desk'/);
});

test('cPanel/DirectAdmin startup files, .env.example keys, and preflight security checks hold without leaking secrets', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'app.cjs')));
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts', 'cpanel-entry.mjs')));
  assert.ok(fs.existsSync(path.join(ROOT, 'DEPLOYMENT_CPANEL_AND_KEYS.md')));

  const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  for (const requiredKey of [
    'NODE_ENV=',
    'PORT=',
    'MANO_TRUST_PROXY=',
    'MANO_CLINICAL_SERVICE_ENABLED=',
    'GEMINI_API_KEY=',
    'MANO_GATEWAY_ACCESS_TOKEN=',
    'GEMINI_MODEL=',
    'GEMINI_ALLOWED_MODELS=',
  ]) {
    assert.ok(envExample.includes(requiredKey), `Missing key ${requiredKey} in .env.example`);
  }

  // Preflight rejects invalid trust proxy and weak tokens without leaking secrets
  const fakeSecret = 'SYNTHETIC_SUPER_SECRET_KEY_1234567890';
  const badReport = runHostPreflight({
    ignoreEnvFile: true,
    env: {
      MANO_TRUST_PROXY: 'true',
      MANO_CLINICAL_SERVICE_ENABLED: 'true',
      GEMINI_API_KEY: fakeSecret,
      MANO_GATEWAY_ACCESS_TOKEN: 'too-short',
      GEMINI_MODEL: 'unapproved-model-999',
      GEMINI_ALLOWED_MODELS: 'gemini-3.8-flash,gemini-3.5-flash-lite,gemini-4-argon',
    },
  });
  assert.equal(badReport.ok, false);
  assert.ok(badReport.errors.some((e) => e.includes('MANO_TRUST_PROXY')));
  assert.ok(badReport.errors.some((e) => e.includes('MANO_GATEWAY_ACCESS_TOKEN')));
  assert.ok(badReport.errors.some((e) => e.includes('GEMINI_MODEL')));
  assert.doesNotMatch(JSON.stringify(badReport), new RegExp(fakeSecret), 'Preflight must never echo secret values');

  // Preflight passes valid cPanel offline-first configuration
  const goodReport = runHostPreflight({
    ignoreEnvFile: true,
    env: {
      MANO_TRUST_PROXY: '1',
      MANO_CLINICAL_SERVICE_ENABLED: 'false',
      GEMINI_MODEL: 'gemini-3.8-flash',
      GEMINI_ALLOWED_MODELS: 'gemini-3.8-flash,gemini-3.5-flash-lite,gemini-4-argon',
    },
  });
  assert.equal(goodReport.ok, true);
});
