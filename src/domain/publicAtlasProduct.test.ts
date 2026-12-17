import test from 'node:test';
import assert from 'node:assert/strict';
import { findActiveAtlasProduct, atlasQuestionDraft, findPublicAtlasProduct, publicAtlasProducts, searchPublicAtlasProducts, findLensLabelCandidates } from './publicAtlasProduct.ts';

test('known public visual has a product detail and editable question draft',()=>{
  const key='base:kharazmi-adsol';
  const product=findPublicAtlasProduct(key);
  assert.ok(product);
  assert.ok(atlasQuestionDraft('atlas:'+key).includes(product.product?.name??product.visual.name));
});
test('unknown or arbitrary topic does not prefill a question',()=>{
  assert.equal(findPublicAtlasProduct('not-a-public-product'),undefined);
  assert.equal(atlasQuestionDraft('atlas:not-a-public-product'),'');
  assert.equal(atlasQuestionDraft('fever'),'');
});

test('approved family alias keeps its own product identity and representative warning',()=>{
  const entry=findPublicAtlasProduct('family:cephalexin-dana-250');
  assert.ok(entry);
  assert.equal(entry.product.key,'family:cephalexin-dana-250');
  assert.equal(entry.visual.productKey,'family:cephalexin-dana-125');
  assert.equal(entry.representative,true);
});
test('excluded products never appear in the unified catalog or consultation draft',()=>{
  assert.equal(findPublicAtlasProduct('family:tamavir-60-75'),undefined);
  assert.equal(atlasQuestionDraft('atlas:family:tamavir-60-75'),'');
  assert.ok(!publicAtlasProducts.some(p=>p.key==='family:tamavir-60-75'));
  assert.ok(searchPublicAtlasProducts('').some(p=>p.key==='family:cephalexin-dana-250'));
});
test('explicit duplicate package alias stays visual-only',()=>{
  const entry=findPublicAtlasProduct('base:kharazmi-calcicare');
  assert.ok(entry);
  assert.equal(entry.representative,true);
  assert.equal(entry.visual.productKey,'family:kharazmi-calcicare-200');
});

test('text-only active products support direct detail and consultation without claiming an image',()=>{
  const product=publicAtlasProducts.find(p=>!findPublicAtlasProduct(p.key));
  assert.ok(product);
  assert.equal(findActiveAtlasProduct(product.key)?.name,product.name);
  assert.equal(findPublicAtlasProduct(product.key),undefined);
  assert.ok(atlasQuestionDraft('atlas:'+product.key).includes(product.name.slice(0,100)));
  assert.equal(findActiveAtlasProduct('family:tamavir-60-75'),undefined);
});


test('Lens finds active candidates by reported name or brand without inferring identity from an image',()=>{
 const p=findActiveAtlasProduct('family:cephalexin-dana-250');
 assert.ok(p);
 const observed={...p.reportedIdentity,strength:'synthetic conflicting strength'};
 const r=findLensLabelCandidates(p.name,observed);
 const row=r.candidates.find(x=>x.product.key===p.key);
 assert.ok(row);
 assert.equal(row.referenceKind,'representative');
 assert.equal(row.rows.find(x=>x.key==='strength')?.status,'different_text');
 assert.ok(!findLensLabelCandidates('  ').total);
 assert.ok(!findLensLabelCandidates('250').total);
 assert.ok(!findLensLabelCandidates('tamavir').candidates.some(x=>x.product.key==='family:tamavir-60-75'));
});
test('Lens leaves absent observed attributes unknown rather than borrowing a reference label',()=>{
 const p=findActiveAtlasProduct('base:kharazmi-adsol');
 assert.ok(p);
 const row=findLensLabelCandidates(p.name).candidates.find(x=>x.product.key===p.key);
 assert.ok(row);
 assert.ok(row.rows.every(x=>x.status==='unknown'));
});
