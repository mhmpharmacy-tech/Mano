import assert from 'node:assert/strict';
import test from 'node:test';
import registry from '../data/clinical-rules/neonatal-drops-review.json';
import {dropsReviewData,theoreticalDropCount,validateDocumentedDropEquivalent} from './neonatalDropsReview.ts';
test('drop arithmetic requires exact product, device and documented factor',()=>{
 const i={product:'synthetic product',device:'synthetic device',source:'synthetic label',confirmed:true,volumeMl:'۰٫۵',dropsPerMl:'۲۳'};
 assert.equal(theoreticalDropCount(i),11.5);
 for(const change of [{confirmed:false},{product:''},{device:''},{source:''},{dropsPerMl:''},{dropsPerMl:'0'},{volumeMl:'1e3'},{volumeMl:'-1'}])assert.equal(theoreticalDropCount({...i,...change}),null);
 assert.equal(dropsReviewData()?.entries.length,5);
 assert.equal(dropsReviewData({...registry,mode:'ACTIVE'}),null);
});

test('documented drop equivalence checks supplied counts exactly and never rounds',()=>{
 const fixture={productKey:'synthetic-exact-product',device:'synthetic original dropper',source:'synthetic label calibration',confirmed:true,
  referenceDrops:'۲۳',referenceMl:'۱',reviewedDrops:'۴۶',reviewedMl:'۲'};
 const check=(change:Record<string,unknown>={},key:unknown=fixture.productKey,volume:unknown='2.000')=>
  validateDocumentedDropEquivalent({...fixture,...change},key,volume);
 assert.deepEqual(check(),fixture);
 assert.deepEqual(check({referenceDrops:'۳',referenceMl:'۰٫۳',reviewedDrops:'۱',reviewedMl:'۰٫۱'},fixture.productKey,'0.100'),
  {...fixture,referenceDrops:'۳',referenceMl:'۰٫۳',reviewedDrops:'۱',reviewedMl:'۰٫۱'});
 for(const change of [{confirmed:false},{source:''},{device:''},{referenceDrops:''},{referenceMl:'0'},
  {reviewedDrops:'45'},{reviewedDrops:'46.1'},{reviewedMl:'2.0001'},{reviewedMl:'2e0'},{extra:true}])assert.equal(check(change),null);
 assert.equal(check({},'another-product'),null);
 assert.equal(check({},fixture.productKey,'2.5'),null);
 assert.equal(check({reviewedMl:'0.5',reviewedDrops:'11'},fixture.productKey,'0.5'),null);
 assert.equal(check({reviewedMl:'0.5',reviewedDrops:'12'},fixture.productKey,'0.5'),null);
 assert.equal(check({reviewedMl:'0.5',reviewedDrops:'11.5'},fixture.productKey,'0.5'),null);
 assert.equal(dropsReviewData()?.mode,'REVIEW_ONLY');
});
