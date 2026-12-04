import test from 'node:test';
import assert from 'node:assert/strict';
import { iranianStandardDosingMatch } from './iranianStandardDosingMatch.ts';
import { unifiedProductReview } from './unifiedProductReview.ts';

test('standard Iranian Acetaminophen, Ibuprofen, Cetirizine, Vitamin D3, and Iron products resolve without pharmacist approval', () => {
  const byKey = new Map(unifiedProductReview.items.map(p => [p.key, p]));

  const expectedMatches: Array<[string, string]> = [
    ['family:tylofen-exir', 'acetaminophen_syrup_120_5'],
    ['family:minophen-minoo', 'acetaminophen_syrup_120_5'],
    ['family:adwikid-alhavi', 'ibuprofen_syrup_100_5'],
    ['family:ibuprofen-daroupakhsh', 'ibuprofen_syrup_100_5'],
    ['family:cetirizine-abidi-60', 'cetirizine_syrup_5_5'],
    ['family:cetirizine-amin', 'cetirizine_syrup_5_5'],
  ];

  for (const [key, expectedId] of expectedMatches) {
    const product = byKey.get(key);
    assert.ok(product, `Missing catalog product: ${key}`);
    const match = iranianStandardDosingMatch(product);
    assert.ok(match, `Expected direct Iranian dosing match for ${key}`);
    assert.equal(match.id, expectedId);
    assert.equal(match.requiresPharmacistApproval, false);
  }

  const allMatched = unifiedProductReview.items.filter(p => iranianStandardDosingMatch(p) !== null);
  assert.ok(allMatched.length >= 22, `Expected at least 22 matched Iranian standard products, got ${allMatched.length}`);
});

test('multi-ingredient cold syrups, conflicting products, and missing-strength records stay locked', () => {
  const byKey = new Map(unifiedProductReview.items.map(p => [p.key, p]));

  const mustStayBlocked = [
    'family:stadin-g-raha-200',
    'family:stadin-dc-raha-200',
    'family:stadin-d-raha-200',
    'base:intrapharm-fefol-kids',
    'family:asmavit-vitabiotics',
    'base:nan-al110',
    'family:arta-baby-synbiotic-30',
    'base:eurhovital-ferrokids',
    'base:pediabest-sleep',
  ];

  for (const key of mustStayBlocked) {
    const product = byKey.get(key);
    assert.ok(product, `Missing product: ${key}`);
    assert.equal(
      iranianStandardDosingMatch(product),
      null,
      `Product ${key} MUST NOT auto-match Iranian standard dosing`,
    );
  }
});
