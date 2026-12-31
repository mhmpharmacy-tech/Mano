import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_MEDICATIONS } from '../data/contentRepository.ts';
import {
  canAccessPharmacistMedicationReference,
  getMedicationBridgeBySlug,
  getMedicationClinicalBridgeManifest,
  isSafeClinicalEvidenceUrl,
  resolvePharmacistMedicationReference,
  validateMedicationClinicalBridge,
} from './medicationClinicalBridge.ts';
import { findPharmacotherapyEntryById, pharmacotherapyKbData } from './pharmacotherapyKb.ts';
import { internationalClinicalDossiersRegistry } from './internationalClinicalDossiers.ts';
import { resolveAssetProvenance } from './productDisambiguation.ts';
import type { OnlineSession } from '../online/contracts.ts';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..', '..');

function makeSession(overrides: Partial<OnlineSession> & { user?: OnlineSession['user'] } = {}): OnlineSession {
  return {
    generation: 1,
    connected: true,
    pending: false,
    user: {
      uid: 'u-1',
      email: 'pharm@example.com',
      emailVerified: true,
      staffRole: 'pharmacist',
      pharmacyId: 'pharm-01',
      staffVerified: true,
    },
    ...overrides,
  };
}

test('medication clinical bridge enforces canonical 1:1 coverage, zero duplicates, and valid KB/dossier links', () => {
  const manifest = getMedicationClinicalBridgeManifest();
  assert.ok(manifest, 'Bridge manifest must pass schema validation');
  assert.equal(validateMedicationClinicalBridge(manifest), true);
  assert.equal(manifest.policy.publishUnapprovedDossiersToFamilyAllowed, false);
  assert.equal(manifest.policy.pharmacistReferenceRequiresVerifiedStaff, true);
  assert.equal(manifest.entries.length, ALL_MEDICATIONS.length);

  const kb = pharmacotherapyKbData();
  assert.ok(kb);
  const dossierIds = new Set(internationalClinicalDossiersRegistry.dossiers.map((d) => d.id));

  const seenCanonical = new Set<string>();
  for (const med of ALL_MEDICATIONS) {
    const entry = getMedicationBridgeBySlug(med.slug);
    assert.ok(entry, `Missing canonical bridge entry for ${med.slug}`);
    assert.ok(!seenCanonical.has(entry.canonicalId), `Duplicate canonicalId ${entry.canonicalId}`);
    seenCanonical.add(entry.canonicalId);

    for (const kbId of entry.linkedPharmacotherapyIds) {
      assert.ok(
        findPharmacotherapyEntryById(kbId, kb),
        `Broken pharmacotherapy KB link ${kbId} on ${med.slug}`,
      );
    }
    for (const dossierId of entry.linkedDossierIds) {
      assert.ok(
        dossierIds.has(dossierId),
        `Broken Iranian dossier link ${dossierId} on ${med.slug}`,
      );
    }
  }
});

test('3-tier calm safety hierarchy calibrates supportive vs caution vs critical pediatric medications', () => {
  const saline = getMedicationBridgeBySlug('saline-nasal-drops-spray');
  const simethicone = getMedicationBridgeBySlug('simethicone-dimethicone-drops');
  const ors = getMedicationBridgeBySlug('ors-oral-rehydration');
  const acetaminophen = getMedicationBridgeBySlug('acetaminophen-pediatric');
  const coughCold = getMedicationBridgeBySlug('otc-cough-cold-caution');
  const antibiotics = getMedicationBridgeBySlug('antibiotic-suspensions-pediatric');

  assert.equal(saline?.safetyTier, 'INFO');
  assert.equal(saline?.dosageFormAlertSeverity, 'info');
  assert.equal(simethicone?.safetyTier, 'INFO');
  assert.equal(simethicone?.dosageFormAlertSeverity, 'info');
  assert.equal(ors?.safetyTier, 'INFO');

  assert.equal(acetaminophen?.safetyTier, 'CAUTION');
  assert.equal(acetaminophen?.dosageFormAlertSeverity, 'caution');
  assert.equal(acetaminophen?.avoidanceAlertSeverity, 'danger');

  assert.equal(coughCold?.safetyTier, 'CRITICAL');
  assert.equal(coughCold?.dosageFormAlertSeverity, 'danger');
  assert.equal(antibiotics?.safetyTier, 'CRITICAL');
  assert.equal(antibiotics?.avoidanceAlertSeverity, 'danger');
});

test('Pharmacist Medication Reference strictly fails closed for guests, family users, pending sessions, and unverified staff', () => {
  assert.equal(canAccessPharmacistMedicationReference(null), false);
  assert.equal(resolvePharmacistMedicationReference('acetaminophen-pediatric', null), null);

  const pendingSession = makeSession({ pending: true });
  assert.equal(canAccessPharmacistMedicationReference(pendingSession), false);
  assert.equal(resolvePharmacistMedicationReference('acetaminophen-pediatric', pendingSession), null);

  const familySession = makeSession({
    user: {
      uid: 'u-parent',
      email: 'parent@example.com',
      emailVerified: true,
      staffRole: null,
      pharmacyId: null,
      staffVerified: false,
    },
  });
  assert.equal(canAccessPharmacistMedicationReference(familySession), false);
  assert.equal(resolvePharmacistMedicationReference('acetaminophen-pediatric', familySession), null);

  const unverifiedEmailPharm = makeSession({
    user: {
      uid: 'u-p2',
      email: 'p2@example.com',
      emailVerified: false,
      staffRole: 'pharmacist',
      pharmacyId: 'pharm-01',
      staffVerified: true,
    },
  });
  assert.equal(canAccessPharmacistMedicationReference(unverifiedEmailPharm), false);

  const unverifiedClaimPharm = makeSession({
    user: {
      uid: 'u-p3',
      email: 'p3@example.com',
      emailVerified: true,
      staffRole: 'pharmacist',
      pharmacyId: 'pharm-01',
      staffVerified: false,
    },
  });
  assert.equal(canAccessPharmacistMedicationReference(unverifiedClaimPharm), false);

  // Verified pharmacist unlocks linked KB + REVIEW_ONLY Iranian dossiers
  const verifiedPharm = makeSession();
  assert.equal(canAccessPharmacistMedicationReference(verifiedPharm), true);
  const acetBundle = resolvePharmacistMedicationReference('acetaminophen-pediatric', verifiedPharm);
  assert.ok(acetBundle);
  assert.equal(acetBundle.canonicalId, 'med_acetaminophen_pediatric');
  assert.equal(acetBundle.pharmacotherapyEntries.length, 1);
  assert.equal(acetBundle.pharmacotherapyEntries[0].entry.id, 'acetaminophen');
  assert.equal(acetBundle.iranianDossiers.length, 2);
  for (const dossier of acetBundle.iranianDossiers) {
    assert.equal(dossier.iranLabelVerified, false);
    assert.equal(dossier.clinicalApproved, false);
    assert.equal(dossier.doseCalculationEligible, false);
  }

  // Verified admin also unlocks
  const verifiedAdmin = makeSession({
    user: {
      uid: 'u-admin',
      email: 'admin@example.com',
      emailVerified: true,
      staffRole: 'admin',
      pharmacyId: null,
      staffVerified: true,
    },
  });
  assert.equal(canAccessPharmacistMedicationReference(verifiedAdmin), true);
});

test('every canonical medication asset matches byte-for-byte SHA-256 across Web and Android with honest provenance', () => {
  for (const med of ALL_MEDICATIONS) {
    assert.ok(med.photoPath, `Missing photoPath on ${med.slug}`);
    const fileName = path.basename(med.photoPath);
    const webDisk = path.join(ROOT, 'public', med.photoPath.replace(/^\/+/, ''));
    const androidDisk = path.join(ROOT, 'app', 'src', 'main', 'res', 'drawable', fileName);

    assert.ok(fs.existsSync(webDisk), `Missing Web asset ${webDisk}`);
    assert.ok(fs.existsSync(androidDisk), `Missing Android drawable ${androidDisk}`);

    const webSha = crypto.createHash('sha256').update(fs.readFileSync(webDisk)).digest('hex');
    const androidSha = crypto.createHash('sha256').update(fs.readFileSync(androidDisk)).digest('hex');
    assert.equal(webSha, androidSha, `Web/Android SHA-256 mismatch for ${med.slug}`);

    const provenance = resolveAssetProvenance(med.slug, med.photoPath);
    assert.equal(provenance.kind, 'EDUCATIONAL_ILLUSTRATION');
    assert.equal(provenance.assetId, med.slug);
  }
});

test('evidence URL validator and RTL/security UI bindings enforce safe links, lazy loading, and zero raw HTML injection', () => {
  assert.equal(isSafeClinicalEvidenceUrl('https://reference.medscape.com/drug/tylenol-acetaminophen-343346'), true);
  assert.equal(isSafeClinicalEvidenceUrl('http://insecure.example.com'), false);
  assert.equal(isSafeClinicalEvidenceUrl('javascript:alert(1)'), false);
  assert.equal(isSafeClinicalEvidenceUrl('data:text/html,hi'), false);
  assert.equal(isSafeClinicalEvidenceUrl('https://user:pass@example.com'), false);

  const webFiles = [
    path.join(ROOT, 'src', 'screens', 'MedicinesScreen.tsx'),
    path.join(ROOT, 'src', 'screens', 'MedicineDetailScreen.tsx'),
    path.join(ROOT, 'src', 'components', 'MedicineGuideArt.tsx'),
    path.join(ROOT, 'src', 'components', 'PharmacistMedicationReferenceTab.tsx'),
  ];
  for (const file of webFiles) {
    const src = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(src, /dangerouslySetInnerHTML|innerHTML|eval\(/);
  }

  const detailSrc = fs.readFileSync(path.join(ROOT, 'src', 'screens', 'MedicineDetailScreen.tsx'), 'utf8');
  assert.match(detailSrc, /<MedicineGuideArt slug=\{med.slug\} detailed/);
  const guideArt = fs.readFileSync(path.join(ROOT, 'src', 'components', 'MedicineGuideArt.tsx'), 'utf8');
  assert.match(guideArt, /<img[^>]+loading=\{prioritize \? "eager" : "lazy"\}/);
  assert.match(guideArt, /<img[^>]+decoding="async"/);
  assert.match(detailSrc, /med-detail-tab-family/);
  assert.match(detailSrc, /med-detail-tab-pharmacist/);

  const pharmTabSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'PharmacistMedicationReferenceTab.tsx'),
    'utf8',
  );
  assert.match(pharmTabSrc, /rel="noopener noreferrer"/);
  assert.match(pharmTabSrc, /dir="ltr"/);
});
