import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import regional from '../data/catalog-review/atlas-regional-photo-references.json';
import {atlasProductPhotoState,findActiveAtlasProduct} from './publicAtlasProduct.ts';
const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('regional photographic references retain identity, provenance and representative scope',()=>{
  for(const row of regional.entries){
    const p=findActiveAtlasProduct(row.productKey);
    assert.ok(p);
    for(const field of ['active','form','strength','pack'] as const) assert.equal(p.reportedIdentity?.[field],row.expectedIdentity[field]);
    assert.equal(hash(readFileSync(row.sourceOriginal)),row.sourceSha256);
    const image=readFileSync('public'+row.path);
    assert.equal(hash(image),row.sha256);
    assert.equal(image.toString('ascii',12,16),'VP8L');
    assert.equal(row.clinicalApprovalGranted,false);
    assert.equal(row.iranianRetailPackVerified,false);
    const state=atlasProductPhotoState(row.productKey);
    assert.ok(state.kind==='available' && state.entry.representative);
  }
});
