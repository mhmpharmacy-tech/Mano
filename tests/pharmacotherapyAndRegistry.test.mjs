import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCentralAssetRegistry } from '../scripts/validate-asset-registry.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const PRIORITY_30_DRUGS = [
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
  // Wave 2 pediatric priority additions
  'amoxicillin',
  'amoxicillin-clavulanate',
  'azithromycin',
  'cefixime',
  'salbutamol-inhaled',
  'prednisolone-oral',
  'peg-3350',
  'clotrimazole-topical',
  // Wave 3 pediatric priority additions
  'cephalexin',
  'budesonide-inhaled',
  'fluticasone-propionate-inhaled',
  'montelukast',
  'desloratadine',
  'loratadine',
  'mupirocin-topical',
  'hydrocortisone-topical',
  'zinc-sulfate-oral',
  'ors-low-osmolarity',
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

test('pediatric-pharmacotherapy-kb.json covers all 30 priority drugs with all 26 required fields and strict REVIEW_ONLY gating', () => {
  const raw = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'clinical-rules', 'pediatric-pharmacotherapy-kb.json'), 'utf8'),
  );
  assert.equal(raw.schemaVersion, 1);
  assert.equal(raw.revision, '2026-12-03.pharmacotherapy.draft.3');
  assert.equal(raw.mode, 'REVIEW_ONLY');
  assert.equal(raw.publishToFamilyAllowed, false);
  assert.deepEqual(raw.reviewers, []);
  assert.equal(raw.frozenEvidenceHash, null);
  assert.equal(raw.entries.length, 30);

  const ids = raw.entries.map((e) => e.id);
  assert.deepEqual([...ids].sort(), [...PRIORITY_30_DRUGS].sort());

  for (const entry of raw.entries) {
    assert.equal(entry.clinicalReviewStatus, 'NEEDS_CLINICAL_REVIEW');
    for (const field of REQUIRED_FIELDS) {
      assert.ok(typeof entry[field] === 'string' && entry[field].trim().length > 0, `${entry.id} missing ${field}`);
    }
    assert.ok(entry.evidenceSource.url.startsWith('https://'), `${entry.id} invalid source URL`);
    assert.doesNotMatch(entry.evidenceSource.publisher, /uptodate|lexicomp|harriet\s+lane/i, 'Must not claim paywalled sources');
  }

  // Critical pediatric medication safety assertions (Waves 1, 2 & 3)
  const dicyclomine = raw.entries.find((e) => e.id === 'dicyclomine');
  assert.match(dicyclomine.contraindications, /زیر ۶ ماه/);
  const ibuprofen = raw.entries.find((e) => e.id === 'ibuprofen');
  assert.match(ibuprofen.contraindications, /زیر ۶ ماه/);
  const diphenhydramine = raw.entries.find((e) => e.id === 'diphenhydramine');
  assert.match(diphenhydramine.minimumAge, /زیر ۶ سال/);
  const azithromycin = raw.entries.find((e) => e.id === 'azithromycin');
  assert.match(azithromycin.drugInteractions, /QT/i);
  const amoxClav = raw.entries.find((e) => e.id === 'amoxicillin-clavulanate');
  assert.match(amoxClav.weightBasedDosing, /آموکسی‌سیلین/);
  const montelukast = raw.entries.find((e) => e.id === 'montelukast');
  assert.match(montelukast.precautions, /Boxed Warning|روان‌پزشکی|خلقی/);
  const ors = raw.entries.find((e) => e.id === 'ors-low-osmolarity');
  assert.match(ors.administration, /ساشه.*آب/);
  const budesonide = raw.entries.find((e) => e.id === 'budesonide-inhaled');
  assert.match(budesonide.counseling, /شستشوی دهان|دهان/);
});

test('Phase 1-3 Web, Android, and Independent Backend files uphold safety, privacy, and zero-XSS invariants', () => {
  const expectedFiles = [
    'src/domain/pediatricLabReview.ts',
    'src/screens/LabsScreen.tsx',
    'src/domain/productDisambiguation.ts',
    'src/domain/careFollowUp.ts',
    'src/components/CareFollowUpCard.tsx',
    'src/domain/printExport.ts',
    'independent-backend/care/history-records.sql',
    'app/src/main/java/com/example/domain/util/PediatricLabReview.kt',
    'app/src/main/java/com/example/ui/screens/LabsScreen.kt',
    'app/src/main/java/com/example/domain/util/ProductDisambiguation.kt',
    'app/src/main/java/com/example/domain/util/CareFollowUp.kt',
    'app/src/main/java/com/example/ui/components/CareFollowUpCard.kt',
    'app/src/main/java/com/example/notifications/CareReminderScheduler.kt',
    'public/assets/images/ic_brand_labs.png',
  ];
  for (const rel of expectedFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Expected milestone file missing: ${rel}`);
  }

  const labTs = fs.readFileSync(path.join(ROOT, 'src', 'domain', 'pediatricLabReview.ts'), 'utf8');
  assert.match(labTs, /REQUIRES_LAB_RANGE/);
  assert.match(labTs, /URGENT_PHYSICIAN_OR_115/);
  assert.match(labTs, /PEDIATRIC_LAB_NON_DIAGNOSTIC_DISCLAIMER_FA/);

  const kbTs = fs.readFileSync(path.join(ROOT, 'src', 'domain', 'pharmacotherapyKb.ts'), 'utf8');
  assert.match(kbTs, /DUPLICATE_AMOXICILLIN/);
  assert.match(kbTs, /QT_PROLONGATION_PAIR/);
  assert.match(kbTs, /STEROID_NSAID_GI_RISK/);
  assert.match(kbTs, /DUAL_INHALED_CORTICOSTEROID/);
  assert.match(kbTs, /DUPLICATE_NONSEDATING_ANTIHISTAMINE/);
  assert.match(kbTs, /MONTELUKAST_NEUROPSYCHIATRIC_COUNSELING/);
  assert.match(kbTs, /computePharmacotherapyEntryFingerprint/);
  assert.match(kbTs, /isClinicalSignOffCurrent/);
  assert.match(kbTs, /REGIMEN_CHECK_DISCLAIMER_FA/);

  // Print exporter must be DOM-only (zero innerHTML / document.write XSS vectors)
  const printTs = fs.readFileSync(path.join(ROOT, 'src', 'domain', 'printExport.ts'), 'utf8');
  assert.match(printTs, /createElement/);
  assert.match(printTs, /textContent/);
  assert.doesNotMatch(printTs, /\.innerHTML\b|\.outerHTML\b|document\.write\s*\(/i);

  // Independent PostgreSQL history migration must enforce RLS + least privilege
  const sql = fs.readFileSync(path.join(ROOT, 'independent-backend', 'care', 'history-records.sql'), 'utf8');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS lab_records/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS followup_records/i);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/i);
  assert.match(sql, /mano_care_app/);

  const recordsMjs = fs.readFileSync(path.join(ROOT, 'independent-backend', 'care', 'records.mjs'), 'utf8');
  assert.match(recordsMjs, /addLabRecord/);
  assert.match(recordsMjs, /addFollowupRecord/);
  const hostMjs = fs.readFileSync(path.join(ROOT, 'independent-backend', 'care', 'host.mjs'), 'utf8');
  assert.match(hostMjs, /'\/labs'/);
  assert.match(hostMjs, /'\/followups'/);

  // Android CareReminderScheduler must use WorkManager + lock-screen privacy (no SCHEDULE_EXACT_ALARM)
  const reminderKt = fs.readFileSync(
    path.join(ROOT, 'app', 'src', 'main', 'java', 'com', 'example', 'notifications', 'CareReminderScheduler.kt'),
    'utf8',
  );
  assert.match(reminderKt, /VISIBILITY_PRIVATE/);
  assert.match(reminderKt, /setPublicVersion/);
  assert.match(reminderKt, /WorkManager/);
  assert.doesNotMatch(reminderKt, /SCHEDULE_EXACT_ALARM|AlarmManager/);
});

test('central-asset-registry.json passes SHA-256, zero-hotlink, non-equivalence, and formula-safety integrity checks', () => {
  const report = validateCentralAssetRegistry({ rootDir: ROOT });
  assert.equal(report.ok, true, `Asset registry errors: ${report.errors.join('; ')}`);
  assert.equal(report.verifiedCount, 20);
  assert.equal(report.pendingCount, 57);

  // Keep Bebelac 3 blocked; Supramil 2 remains non-displayable until its exact binary is restored.
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'catalog-review', 'central-asset-registry.json'), 'utf8'),
  );
  for (const asset of registry.assets) {
    if (asset.displayAllowed && asset.webPath && asset.androidAssetPath) {
      const webBytes = fs.readFileSync(path.join(ROOT, 'public', asset.webPath.replace(/^\/+/, '')));
      const androidBytes = fs.readFileSync(path.join(ROOT, asset.androidAssetPath));
      assert.deepEqual(webBytes, androidBytes, `Web/Android bytes mismatch for ${asset.productId}`);
    }
  }
  const photoReview = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'product-photo-review.json'), 'utf8'));
  const flagged = photoReview.records.filter((record) => record.watermarkAudit?.status === 'retail-watermark-flagged');
  assert.ok(flagged.length >= 2);
  for (const record of flagged) {
    // The rejected retail-watermarked binaries are removed; their old IDs are not
    // necessarily the canonical IDs of a later, independently supplied package.
    assert.equal(record.localPath, null);
    assert.equal(record.approvedSha256, null);
    assert.equal(
      registry.assets.some((entry) => (record.localPath && entry.webPath === record.localPath) || (record.approvedSha256 && entry.sha256 === record.approvedSha256)),
      false,
      `Rejected watermark record ${record.id} must not resolve to an active asset`,
    );
  }
  // A low-resolution candidate must never inherit the historical runtime approval.
  const quarantinedFerroFort = registry.assets.find((entry) => entry.productId === 'abidi-ferro-fort-children');
  assert.ok(quarantinedFerroFort, 'Missing FerroFort quarantine record');
  assert.equal(quarantinedFerroFort.displayAllowed, false);
  assert.equal(quarantinedFerroFort.confidenceTier, 'review_candidate');
  assert.equal(quarantinedFerroFort.webPath, null);
  assert.equal(quarantinedFerroFort.androidAssetPath, null);
  assert.equal(quarantinedFerroFort.sha256, null);
  assert.equal(quarantinedFerroFort.historicalRuntimeReference?.sha256, '2478ead487ea273b7a14118a1bb5f336f925b2f448b5b01e19cdea6459345423');
  assert.equal(quarantinedFerroFort.quarantineReason, 'owner_review_hold_low_resolution_150x100_2026-12-12');
  // Preserve both historical identities without treating either as an active photo.
  const ferroReview = photoReview.records.find((record) => record.id === 'var_iron_ferrofort');
  assert.ok(ferroReview);
  assert.equal(ferroReview.canonicalProductId, quarantinedFerroFort.productId);
  assert.equal(ferroReview.status, 'rejected-watermark-quarantined');
  assert.equal(ferroReview.watermarkAudit?.detectedWatermark, 'BABYDAROO.COM');
  assert.equal(ferroReview.historicalSha256, '7d11e9ab18a4f3d468b4940d63b343dcffba62ca01aacd2630a8ec1e5d45ef87');
  const candidate = ferroReview.candidateReview;
  assert.equal(candidate.status, 'source-required');
  assert.equal(candidate.historicalSha256, quarantinedFerroFort.historicalRuntimeReference.sha256);
  assert.notEqual(candidate.historicalSha256, ferroReview.historicalSha256);
  assert.deepEqual(candidate.dimensions, { width: 150, height: 100 });
  for (const key of ['localPath', 'webPath', 'androidAssetPath', 'repositoryReviewPath']) assert.equal(candidate[key], null);
  for (const key of ['photoApproved', 'productionDisplayAllowed', 'redistributionPermissionVerified']) assert.equal(candidate[key], false);
  assert.equal(ferroReview.photoApproved, false);
  assert.equal(ferroReview.productionDisplayAllowed, false);
  const approvalData = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'catalog-review', 'photo-approvals.json'), 'utf8'));
  assert.ok(!approvalData.approved.some((entry) => entry.id === quarantinedFerroFort.productId || entry.sha256 === candidate.historicalSha256 || entry.sha256 === ferroReview.historicalSha256));
  const history = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'review', 'catalog-photo-discovery', '20261211-watermark-quarantine-path-consistency.json'), 'utf8'));
  const historicalFinding = history.findings.find((entry) => entry.productId === ferroReview.id);
  assert.equal(historicalFinding.historicalSha256, ferroReview.historicalSha256);
  assert.deepEqual(historicalFinding.candidateReview, candidate);
  assert.equal(historicalFinding.displayAllowed, false);
  const quarantinedPediaBest = registry.assets.find((entry) => entry.productId === 'pediabest-iron-forte');
  assert.ok(quarantinedPediaBest, 'Missing PediaBest Iron Forte quarantine record');
  assert.equal(quarantinedPediaBest.displayAllowed, false);
  assert.equal(quarantinedPediaBest.confidenceTier, 'review_candidate');
  assert.equal(quarantinedPediaBest.webPath, null);
  assert.equal(quarantinedPediaBest.androidAssetPath, null);
  const bebelac3 = registry.assets.find((a) => a.productId === 'bebelac-3');
  assert.ok(bebelac3, 'Missing formula record bebelac-3');
  assert.equal(bebelac3.displayAllowed, false);
  assert.notEqual(bebelac3.imageOrigin, 'controlled_reconstruction');

  const supramil2 = registry.assets.find((a) => a.productId === 'supramil-2');
  assert.ok(supramil2, 'Missing formula record supramil-2');
  assert.equal(supramil2.displayAllowed, false);
  assert.equal(supramil2.imageOrigin, 'original_packaging');
  assert.equal(supramil2.confidenceTier, 'review_candidate');
  assert.equal(supramil2.webPath, null);
  assert.equal(supramil2.androidAssetPath, null);
  assert.equal(supramil2.sha256, null);
  assert.equal(supramil2.quarantineReason, 'runtime_binary_missing_from_main_2026-12-11');
  assert.ok(supramil2.historicalRuntimeReference?.sha256);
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

test('approved SiderAL packshot is mapped to identical Android and Web source bytes', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/catalog-review/central-asset-registry.json'), 'utf8'));
  const record = registry.assets.find(a => a.productId === 'var_iron_sideral');
  assert.equal(record.androidAssetPath, 'app/src/main/res/drawable-nodpi/pack_sideral_gocce.webp');
  assert.deepEqual(fs.readFileSync(path.join(ROOT, record.androidAssetPath)), fs.readFileSync(path.join(ROOT, 'public', record.webPath.replace(/^\/+/, ''))));
  const nativeCatalog = fs.readFileSync(path.join(ROOT, 'app/src/main/java/com/example/ui/components/PediatricSupplementCatalog.kt'), 'utf8');
  const variant = nativeCatalog.split('id = "var_iron_sideral",')[1].split('PediatricPharmacyProductVariant(')[0];
  assert.match(variant, /photoResId = R\.drawable\.pack_sideral_gocce,/);
});
