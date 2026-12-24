import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import manifest from '../data/catalog-review/20261222-owner-bili-stop-15.json';
import {findActiveAtlasProduct, findPublicAtlasProduct} from './publicAtlasProduct.ts';
const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('approved Bili-Stop photo replaces only the matching 15 mL display',()=>{
  assert.equal(findActiveAtlasProduct(manifest.productKey)?.reportedIdentity?.pack,'۱۵ میلی‌لیتر');
  assert.equal(findPublicAtlasProduct(manifest.productKey)?.visual.path,manifest.path);
  assert.equal(hash(readFileSync(manifest.sourceOriginal)),manifest.sourceSha256);
  const bytes=readFileSync('public'+manifest.path);
  assert.equal(hash(bytes),manifest.sha256);
  assert.equal(bytes.toString('ascii',12,16),'VP8L');
  assert.equal(manifest.clinicalApprovalGranted,false);
  assert.equal(manifest.labelTextVerified,false);
});
