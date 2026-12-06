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

test('hidden-overlap auditor catches dangerous real-world Iranian household combinations across the catalog', async () => {
  const { evaluateCatalogHiddenOverlap } = await import('./catalogHiddenOverlapAudit.ts');
  const byKey = new Map(unifiedProductReview.items.map(p => [p.key, p]));

  // 1. Tylofen (Acetaminophen) + Stadin-DC (hidden Acetaminophen) => critical liver toxicity warning
  const acetOverlap = evaluateCatalogHiddenOverlap([
    byKey.get('family:tylofen-exir')!,
    byKey.get('family:stadin-dc-raha-200')!,
  ]);
  assert.ok(acetOverlap.some(f => f.id === 'hidden_acetaminophen_duplication' && f.severity === 'danger'));

  // 2. Cetirizine + Stadin-DC => duplicate antihistamine warning
  const antiOverlap = evaluateCatalogHiddenOverlap([
    byKey.get('family:cetirizine-abidi-60')!,
    byKey.get('family:stadin-dc-raha-200')!,
  ]);
  assert.ok(antiOverlap.some(f => f.id === 'duplicate_antihistamine' && f.severity === 'danger'));

  // 3. Kinder Multivitamin + Vitamin A+D / D3 => cumulative Vitamin D warning
  const vitDOverlap = evaluateCatalogHiddenOverlap([
    byKey.get('base:eurhovital-kinder-multivitamin')!,
    byKey.get('family:pediabest-d3-30')!,
  ]);
  assert.ok(vitDOverlap.some(f => f.id === 'cumulative_vitamin_d'));

  // 4. Iron drops + Calcikid => Iron + Calcium absorption interaction
  const ironCalc = evaluateCatalogHiddenOverlap([
    byKey.get('base:pharmanutra-sideral-gocce')!,
    byKey.get('family:eurhovital-calcikid-200')!,
  ]);
  assert.ok(ironCalc.some(f => f.id === 'iron_calcium_absorption'));
});


test('heuristic overlap requires distinct products and does not infer a cross-product interaction from one combination',async()=>{
 const {evaluateCatalogHiddenOverlap}=await import('./catalogHiddenOverlapAudit.ts');
 const acet=unifiedProductReview.items.find(p=>p.key==='family:tylofen-exir')!;
 const combined={...acet,key:'synthetic:iron-calcium',name:'آهن و کلسیم',ingredients:['آهن','کلسیم'],reportedIdentity:null,sourceCategory:'medicine'};
 const unrelated={...acet,key:'synthetic:unrelated',name:'نمونه',ingredients:[],reportedIdentity:null,sourceCategory:'medicine'};
 assert.deepEqual(evaluateCatalogHiddenOverlap([acet,acet]),[]);
 assert.ok(!evaluateCatalogHiddenOverlap([combined,unrelated]).some(f=>f.id==='iron_calcium_absorption'));
 const ibu=unifiedProductReview.items.find(p=>p.key==='family:adwikid-alhavi')!;
 const ibu2=unifiedProductReview.items.find(p=>p.key==='family:ibukim-hakim')!;
 const finding=evaluateCatalogHiddenOverlap([ibu,ibu2]).find(f=>f.id==='duplicate_ibuprofen');assert.ok(finding);assert.match(finding.detailFa,/احتمال/);assert.match(finding.actionFa,/تعیین فاصله یا دوز نیست/);
});
