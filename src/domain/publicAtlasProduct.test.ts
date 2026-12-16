import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasQuestionDraft, findPublicAtlasProduct } from './publicAtlasProduct.ts';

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
