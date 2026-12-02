import assert from 'node:assert/strict';
import test from 'node:test';
import registry from '../data/clinical-rules/neonatal-drops-review.json';
import {dropsReviewData,theoreticalDropCount} from './neonatalDropsReview.ts';
test('drop arithmetic requires exact product, device and documented factor',()=>{
 const i={product:'synthetic product',device:'synthetic device',source:'synthetic label',confirmed:true,volumeMl:'۰٫۵',dropsPerMl:'۲۳'};
 assert.equal(theoreticalDropCount(i),11.5);
 for(const change of [{confirmed:false},{product:''},{device:''},{source:''},{dropsPerMl:''},{dropsPerMl:'0'},{volumeMl:'1e3'},{volumeMl:'-1'}])assert.equal(theoreticalDropCount({...i,...change}),null);
 assert.equal(dropsReviewData()?.entries.length,5);
 assert.equal(dropsReviewData({...registry,mode:'ACTIVE'}),null);
});
