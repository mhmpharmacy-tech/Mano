import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  internationalClinicalDossiersRegistry,
  internationalDossierFor,
  validateInternationalDossierRegistry,
} from './internationalClinicalDossiers.ts';
import {
  DOSAGE_FORM_ILLUSTRATIONS,
  resolveDosageFormIllustration,
} from './dosageFormIllustration.ts';
import { unifiedProductReview } from './unifiedProductReview.ts';
import { ingredientReviewFor } from './ingredientClinicalReview.ts';
import { catalogIdentityConflict } from './catalogStorageBrandReview.ts';

const ROOT = process.cwd();

test('international clinical dossiers cover 100% of the 57 pending eligible products fail-closed', () => {
  assert.equal(validateInternationalDossierRegistry(), true);

  const reconciliation = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, 'docs/review/clinical-coverage-reconciliation-20261203.json'),
      'utf8',
    ),
  ) as {
    counts: { pending: number };
    items: Array<{ productKey: string }>;
  };

  const pendingEligibleKeys = reconciliation.items.map(item => item.productKey);

  assert.equal(pendingEligibleKeys.length, reconciliation.counts.pending);
  assert.equal(pendingEligibleKeys.length, 57);

  const byKey = new Map(unifiedProductReview.items.map(p => [p.key, p]));
  const dossierKeys = internationalClinicalDossiersRegistry.dossiers.flatMap(d => d.productKeys);

  assert.equal(new Set(dossierKeys).size, dossierKeys.length, 'No duplicate keys across dossiers');
  assert.equal(dossierKeys.length, 57, 'Dossiers must cover exactly the 57 pending eligible products');

  for (const key of pendingEligibleKeys) {
    const product = byKey.get(key);
    assert.ok(product, `Missing product in unified catalog: ${key}`);
    assert.equal(ingredientReviewFor(product), null, `${key} should remain unlinked in legacy profile map`);

    const dossier = internationalDossierFor(product);
    assert.ok(dossier, `Missing international clinical dossier for ${key}`);
    assert.equal(dossier.iranLabelVerified, false, `${key} must preserve iranLabelVerified=false`);
    assert.equal(dossier.clinicalApproved, false, `${key} must preserve clinicalApproved=false`);
    assert.equal(dossier.doseCalculationEligible, false, `${key} must lock doseCalculationEligible=false`);
    assert.ok(dossier.warningsFa.length >= 2, `${key} needs detailed safety warnings`);
    assert.ok(dossier.sources.length >= 2, `${key} needs authoritative international citations`);
    assert.ok(
      dossier.sources.some(s => /FDA|Medscape|UpToDate|NIH|AAP|WHO|EMA/i.test(s.authority)),
      `${key} must cite recognized authorities`,
    );
  }
});

test('international clinical dossier validator fails closed on tampered safety flags or bad URLs', () => {
  const sampleProduct = unifiedProductReview.items.find(p => p.key === 'base:eurhovital-ferrokids')!;
  assert.ok(internationalDossierFor(sampleProduct));

  const tamperedApproved = structuredClone(internationalClinicalDossiersRegistry) as unknown as {
    dossiers: Array<Record<string, unknown>>;
  };
  tamperedApproved.dossiers[0].iranLabelVerified = true;
  assert.equal(validateInternationalDossierRegistry(tamperedApproved), false);
  assert.equal(internationalDossierFor(sampleProduct, tamperedApproved), null);

  const tamperedDose = structuredClone(internationalClinicalDossiersRegistry) as unknown as {
    dossiers: Array<Record<string, unknown>>;
  };
  tamperedDose.dossiers[0].doseCalculationEligible = true;
  assert.equal(validateInternationalDossierRegistry(tamperedDose), false);

  const tamperedUrl = structuredClone(internationalClinicalDossiersRegistry) as unknown as {
    dossiers: Array<{ sources: Array<{ url: string }> }>;
  };
  tamperedUrl.dossiers[0].sources[0].url = 'http://insecure.example.com/ref';
  assert.equal(validateInternationalDossierRegistry(tamperedUrl), false);
});

test('Fefol Kids, Asmavit, and NAN AL 110 vs NAN LF surface explicit unresolved UI conflict alerts', () => {
  const expectedConflicts: Array<[string, RegExp]> = [
    ['base:intrapharm-fefol-kids', /۷ میلی‌گرم.*۱۴ میلی‌گرمی/],
    ['family:asmavit-vitabiotics', /آسم/],
    ['base:nan-al110', /CMPA|پروتئین شیر گاو/],
    ['family:arta-baby-synbiotic-30', /۱۲ سال/],
  ];

  for (const [key, pattern] of expectedConflicts) {
    const conflict = catalogIdentityConflict(key);
    assert.ok(conflict, `Expected unresolved conflict alert for ${key}`);
    assert.equal(conflict.status, 'unresolved');
    assert.equal(conflict.clinicalApproved, false);
    assert.match(conflict.reason, pattern);
    assert.ok(conflict.sources.length >= 2);
  }
});

test('all 5 dosage-form studio illustrations exist byte-identically on Web and Android and resolve cleanly', () => {
  const files = [
    'img_form_syrup_bottle.jpg',
    'img_form_oral_drops.jpg',
    'img_form_sachet_powder.jpg',
    'img_form_formula_tin.jpg',
    'img_form_skin_tube.jpg',
  ];

  for (const name of files) {
    const webPath = path.join(ROOT, 'public/assets/images/forms', name);
    const androidPath = path.join(ROOT, 'app/src/main/res/drawable', name);
    assert.ok(fs.existsSync(webPath), `Missing Web illustration: ${webPath}`);
    assert.ok(fs.existsSync(androidPath), `Missing Android drawable: ${androidPath}`);
    assert.deepEqual(fs.readFileSync(webPath), fs.readFileSync(androidPath), `Byte mismatch for ${name}`);
  }

  assert.equal(resolveDosageFormIllustration('infant_formula', 'شیر خشک نان AL 110').key, 'formula_tin');
  assert.equal(resolveDosageFormIllustration('skin_care', 'کرم سوختگی پای کودک').key, 'skin_tube');
  assert.equal(resolveDosageFormIllustration('probiotics', 'پودر ساشه کیدی‌لاکت').key, 'sachet_powder');
  assert.equal(resolveDosageFormIllustration('iron', 'قطره آهن لیپوزومال ففول کیدز').key, 'oral_drops');
  assert.equal(resolveDosageFormIllustration('cough', 'شربت آویشن و عسل کودک').key, 'syrup_bottle');
  assert.equal(DOSAGE_FORM_ILLUSTRATIONS.syrup_bottle.captionFa, 'تصویرسازی شکل دارویی · عکس واقعی بسته نیست');
});
