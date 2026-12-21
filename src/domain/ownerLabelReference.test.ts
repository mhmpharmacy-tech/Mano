import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const label=JSON.parse(readFileSync(new URL('../data/catalog-review/fefol-kids-immunity-label-reference.json',import.meta.url),'utf8'));
const catalog=JSON.parse(readFileSync(new URL('../data/clinical-rules/unified-product-review.json',import.meta.url),'utf8'));

test('Fefol label transcription stays specific to the syrup and does not confer clinical approval',()=>{
  const row=catalog.items.find((p:{key:string})=>p.key===label.productKey);
  assert.ok(row);
  assert.equal(label.serving,'۵ میلی‌لیتر');
  assert.equal(label.items.find((i:{name:string})=>i.name.includes('آهن')).amount,'۱۵ mg');
  assert.equal(label.items.find((i:{name:string})=>i.name.includes('زینک')).amount,'۳٫۵ mg');
  assert.equal(label.gtin,'6269470800419');
  assert.equal(label.labelVerified,false);
  assert.equal(row.clinicalApproved,false);
  assert.equal(row.labelVerified,false);
  assert.equal(label.clinicalApprovalGranted,false);
});

test('Tamavir concentration and Alfamino recall remain separate identities',()=>{
  const tamavir=catalog.items.find((p:{key:string})=>p.key==='family:tamavir-60-75');
  const other=catalog.items.find((p:{key:string})=>p.key==='family:oseltamivir-mahhakim-60');
  const alfamino=catalog.items.find((p:{key:string})=>p.key==='family:alfamino-400-recall-review');
  assert.equal(tamavir.reportedIdentity.strength,'60 mg/5 mL');
  assert.equal(other.reportedIdentity.strength,'30 mg/5 mL');
  assert.equal(alfamino.clinicalApproved,false);
  assert.match(alfamino.name,/فراخوان/);
});

import { findActiveAtlasProduct } from './publicAtlasProduct.ts';
test('Tamavir is publicly identifiable without changing clinical review scope',()=>{
  const product=findActiveAtlasProduct('family:tamavir-60-75');
  assert.equal(product?.reportedIdentity?.strength,'60 mg/5 mL');
  const scope=JSON.parse(readFileSync(new URL('../data/clinical-rules/owner-catalog-scope-v71.json',import.meta.url),'utf8'));
  assert.ok(scope.excludedKeys.includes('family:tamavir-60-75'));
});
