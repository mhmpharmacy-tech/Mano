import assert from 'node:assert/strict';
import test from 'node:test';
import {emptySupplementLabel,normalizeSupplementLabel,compareSupplementLabels} from './supplementCompareReview.ts';
test('label-normalized comparison never fills missing values or treats price as efficacy',()=>{
 const a={...emptySupplementLabel(),product:'synthetic A',labelRef:'synthetic label A',confirmed:true,servingMl:'۵',priceToman:'۱۰۰۰۰۰',packMl:'100',amounts:{iron:'۵',zinc:'0',vitD:'۴۰۰',vitA:''}};
 const b={...emptySupplementLabel(),product:'synthetic B',labelRef:'synthetic label B',confirmed:true,servingMl:'1',amounts:{iron:'2',zinc:'',vitD:'80',vitA:'0'}};
 const d=compareSupplementLabels(a,b)!;
 assert.deepEqual(d.rows.map(x=>[x.left,x.right,x.overlap]),[[1,2,'PRESENT'],[0,null,'UNKNOWN'],[80,80,'PRESENT'],[null,0,'UNKNOWN']]);
 assert.equal(d.leftPricePerMl,1000);assert.equal(d.rightPricePerMl,null);
 for(const patch of [{confirmed:false},{labelRef:''},{product:''},{servingMl:'0'},{servingMl:'1e2'}])assert.equal(normalizeSupplementLabel({...a,...patch}),null);
 assert.equal(normalizeSupplementLabel({...a,amounts:{...a.amounts,iron:'-1'}})?.amounts.iron,null);
});
