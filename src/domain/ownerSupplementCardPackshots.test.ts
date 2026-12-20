import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ownerSupplementCardPackshotsFor } from './ownerSupplementCardPackshots.ts';

test('authorized Adzir has one exact visual-only photo and GainUp has five named flavor references', () => {
  const adzir = ownerSupplementCardPackshotsFor('var_multi_adzir');
  const gain = ownerSupplementCardPackshotsFor('var_food_gainup_pediatric');
  assert.equal(adzir.length, 1);
  assert.equal(adzir[0].id, 'adz-30');
  assert.equal(adzir[0].scope, 'single_package');
  assert.equal(gain.length, 5);
  assert.equal(gain.find(p=>p.primary)?.id, 'gainup-banana-300');
  assert.equal(new Set(gain.map(p=>p.name)).size, 5);
  const complete = ownerSupplementCardPackshotsFor('var_food_pediasure_complete');
  assert.equal(complete.length, 1);
  assert.equal(complete[0].scope, 'foreign_package_reference');
  assert.equal(complete[0].id, 'pediasure-complete-vanilla-900');
  for (const p of [...adzir, ...gain, ...complete]) {
    assert.equal(p.clinicalApprovalGranted, false);
    assert.equal(p.labelTextVerified, false);
    const file = readFileSync(new URL('../../public' + p.path, import.meta.url));
    assert.equal(createHash('sha256').update(file).digest('hex'), p.sha256);
    assert.equal(file.subarray(8,12).toString('ascii'), 'WEBP');
    const vp8l = file.indexOf('VP8L', 12);
    assert.ok(vp8l >= 12);
    assert.equal(file[vp8l + 8], 0x2f);
    const dimensions = file.readUInt32LE(vp8l + 9);
    assert.equal((dimensions & 0x3fff) + 1, 1600);
    assert.equal(((dimensions >>> 14) & 0x3fff) + 1, 1600);
  }
  for (const id of ['var_iron_adzofer','var_iron_pediabest','var_iron_feroglobin','var_food_pediasure_fsmp','family:pediasure-fsmp-400','var_omega3_eurhovital_kids_zink','__proto__']) {
    assert.deepEqual(ownerSupplementCardPackshotsFor(id), [], id);
  }
});
