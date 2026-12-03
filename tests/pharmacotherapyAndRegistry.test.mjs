import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCentralAssetRegistry } from '../scripts/validate-asset-registry.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const PRIORITY_12_DRUGS = [
  'acetaminophen',
  'ibuprofen',
  'cetirizine',
  'ketotifen',
  'diphenhydramine',
  'ondansetron',
  'oseltamivir',
  'famotidine',
  'nystatin',
  'metronidazole',
  'dicyclomine',
  'hyoscine-butylbromide',
];

const REQUIRED_FIELDS = [
  'id',
  'genericName',
  'genericNameFa',
  'brandNameContextFa',
  'pharmacologicClass',
  'mechanismOfAction',
  'indication',
  'pediatricDosing',
  'weightBasedDosing',
  'maximumSingleDose',
  'maximumDailyDose',
  'frequency',
  'duration',
  'minimumAge',
  'contraindications',
  'precautions',
  'renalAdjustment',
  'hepaticAdjustment',
  'drugInteractions',
  'adverseEffects',
  'monitoring',
  'administration',
  'storage',
  'counseling',
  'offLabelStatus',
  'evidenceRevision',
];

test('pediatric-pharmacotherapy-kb.json covers all 12 priority drugs with all 26 required fields and strict REVIEW_ONLY gating', () => {
  const raw = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'clinical-rules', 'pediatric-pharmacotherapy-kb.json'), 'utf8'),
  );
  assert.equal(raw.schemaVersion, 1);
  assert.equal(raw.mode, 'REVIEW_ONLY');
  assert.equal(raw.publishToFamilyAllowed, false);
  assert.deepEqual(raw.reviewers, []);
  assert.equal(raw.frozenEvidenceHash, null);
  assert.equal(raw.entries.length, 12);

  const ids = raw.entries.map((e) => e.id);
  assert.deepEqual([...ids].sort(), [...PRIORITY_12_DRUGS].sort());

  for (const entry of raw.entries) {
    assert.equal(entry.clinicalReviewStatus, 'NEEDS_CLINICAL_REVIEW');
    for (const field of REQUIRED_FIELDS) {
      assert.ok(typeof entry[field] === 'string' && entry[field].trim().length > 0, `${entry.id} missing ${field}`);
    }
    assert.ok(entry.evidenceSource.url.startsWith('https://'), `${entry.id} invalid source URL`);
    assert.doesNotMatch(entry.evidenceSource.publisher, /uptodate|lexicomp|harriet\s+lane/i, 'Must not claim paywalled sources');
  }

  // Critical pediatric medication safety assertions
  const dicyclomine = raw.entries.find((e) => e.id === 'dicyclomine');
  assert.match(dicyclomine.contraindications, /زیر ۶ ماه/);
  const ibuprofen = raw.entries.find((e) => e.id === 'ibuprofen');
  assert.match(ibuprofen.contraindications, /زیر ۶ ماه/);
  const diphenhydramine = raw.entries.find((e) => e.id === 'diphenhydramine');
  assert.match(diphenhydramine.minimumAge, /زیر ۶ سال/);
});

test('central-asset-registry.json passes SHA-256, zero-hotlink, non-equivalence, and formula-safety integrity checks', () => {
  const report = validateCentralAssetRegistry({ rootDir: ROOT });
  assert.equal(report.ok, true, `Asset registry errors: ${report.errors.join('; ')}`);
  assert.equal(report.verifiedCount, 7);
  assert.equal(report.pendingCount, 3);

  // Verify Bebelac 3 & Supramil 2 remain blocked from erroneous reconstructions
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'catalog-review', 'central-asset-registry.json'), 'utf8'),
  );
  for (const formulaId of ['bebelac-3', 'supramil-2']) {
    const rec = registry.assets.find((a) => a.productId === formulaId);
    assert.ok(rec, `Missing formula record ${formulaId}`);
    assert.equal(rec.displayAllowed, false);
    assert.notEqual(rec.imageOrigin, 'controlled_reconstruction');
  }
});

test('validateCentralAssetRegistry rejects hotlinks, equivalence claims, and formula reconstructions', () => {
  const tmpDir = fs.mkdtempSync(path.join(ROOT, '.tmp-reg-test-'));
  try {
    const badPath = path.join(tmpDir, 'bad-registry.json');
    fs.writeFileSync(
      badPath,
      JSON.stringify({
        schemaVersion: 1,
        assets: [
          {
            productId: 'bad-formula',
            category: 'infant_formula',
            webPath: 'https://retailer.example/pic.jpg',
            androidAssetPath: null,
            sha256: 'a'.repeat(64),
            imageOrigin: 'controlled_reconstruction',
            confidenceTier: 'controlled_reconstruction',
            sourceReference: 'bad',
            representativeMapping: {
              isRepresentative: true,
              sharedWithProductIds: ['other'],
              therapeuticEquivalenceClaim: true,
              bioequivalenceClaim: true,
            },
            displayAllowed: true,
          },
        ],
      }),
    );
    const badReport = validateCentralAssetRegistry({ rootDir: ROOT, registryPath: badPath });
    assert.equal(badReport.ok, false);
    assert.ok(badReport.errors.some((e) => e.includes('hotlink')));
    assert.ok(badReport.errors.some((e) => e.includes('therapeuticEquivalenceClaim')));
    assert.ok(badReport.errors.some((e) => e.includes('infant_formula')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
