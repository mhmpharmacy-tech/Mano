import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasResidualReference } from './atlasResidualReference.ts';
import { findPublicAtlasProduct } from './publicAtlasProduct.ts';

test('five residual groups retain distinct limitations without becoming ordinary product images',()=>{
  for(const [key,kind] of [
    ['family:triamcinolone-irandarou-oint-15','related_form'],
    ['family:trimizan-behvazan-oint-15','related_form'],
    ['family:oseltamivir-mahhakim-60','related_strength'],
    ['family:alfamino-400-recall-review','recall_only'],
    ['family:alltone-folimax-30','general_only'],
    ['family:vitabiotics-feroglobin-plus-liquid-200','general_only'],
  ] as const){
    assert.equal(atlasResidualReference(key)?.kind,kind);
    assert.equal(findPublicAtlasProduct(key),undefined);
  }
  assert.equal(atlasResidualReference('family:tamavir-60-75'),undefined);
  assert.equal(atlasResidualReference('unknown'),undefined);
});
