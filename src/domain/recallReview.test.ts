import test from 'node:test';
import assert from 'node:assert/strict';
import {checkHistoricalRecall,normalizeRecallLot,recallNotices,recallLabels,validateRecallRegistry} from './recallReview.ts';
import {unifiedProductReview} from './unifiedProductReview.ts';
const key='family:alfamino-400-recall-review';
test('historical recall registry references an existing review-only product',()=>{
 const n=recallNotices[0];assert.equal(n.productKey,key);
 assert.equal(n.noticeDate,'2026-01-21');
 assert.equal(n.confirmedInMultipleReports.length,8);
 assert.equal(n.additionalReported.length,0);
 assert.equal(new Set([...n.confirmedInMultipleReports,...n.additionalReported]).size,8);
 assert.ok(unifiedProductReview.items.some(p=>p.key===key&&!p.clinicalApproved));
});
test('exact reported lot matching, localized digits and case',()=>{
 for(const lot of recallNotices[0].confirmedInMultipleReports)assert.equal(checkHistoricalRecall(key,lot),'reported_match');
 assert.equal(checkHistoricalRecall(key,' ۵۱۵۵۰۰۱۷y۱ '),'reported_match');
 assert.equal(checkHistoricalRecall(key,'٥١٤٨٠٠١٧Y٢'),'reported_match');
 assert.equal(checkHistoricalRecall(key,'1Y51550018'),'not_listed');
 assert.equal(checkHistoricalRecall('base:nan-ha-1','51550017Y1'),'not_listed');
 for(const bad of ['','1Y5155 0017','1Y51550017/','1Y51550017\u200f','x'.repeat(65)])assert.equal(checkHistoricalRecall(key,bad),'invalid');
 assert.equal(normalizeRecallLot('01a'),'01A');
 assert.ok(recallLabels.not_listed.includes('مجوز عرضه'));
});

test('malformed recall evidence never yields a not-listed result',()=>{
 const fresh=()=>({schemaVersion:1,mode:'historical_review_only',checkedDate:'2026-12-02',notices:JSON.parse(JSON.stringify(recallNotices))});
 assert.equal(validateRecallRegistry(fresh()),true);
 const corruptions:Array<(d:ReturnType<typeof fresh>)=>void>=[
  d=>{d.notices=[];},
  d=>{d.notices[0].confirmedInMultipleReports=[];},
  d=>{d.notices[0].additionalReported=[d.notices[0].confirmedInMultipleReports[0]];},
  d=>{d.notices.push(d.notices[0]);},
  d=>{d.notices[0].sources=['http://example.org','https://example.org'];},
  d=>{d.notices[0].sources=['https://example.org','https://example.org'];},
  d=>{d.notices[0].noticeDate='2026-02-30';},
  d=>{d.notices[0].noticeDate='2027-01-01';},
  d=>{d.notices[0].market='US';},
  d=>{d.notices[0].confirmedInMultipleReports=[123];},
 ];
 for(const corrupt of corruptions){const d=fresh();corrupt(d);assert.equal(validateRecallRegistry(d),false);assert.equal(checkHistoricalRecall(key,'1Y51550018',d),'unavailable');assert.equal(checkHistoricalRecall(key,'1Y51550017',d),'unavailable');}
 assert.equal(checkHistoricalRecall(key,'1Y51550017',null),'unavailable');
});


test('Baby Sleep historical ethanol nonconformity is limited to the reported lot',()=>{
 const key='base:arsham-baby-sleep';
 const notice=recallNotices.find(n=>n.productKey===key);
 assert.ok(notice);
 assert.equal(notice.noticeDate,'2025-09-17');
 assert.deepEqual(notice.confirmedInMultipleReports,['248503']);
 assert.ok(unifiedProductReview.items.some(p=>p.key===key&&!p.clinicalApproved));
 assert.equal(checkHistoricalRecall(key,' ۲۴۸۵۰۳ '),'reported_match');
 assert.equal(checkHistoricalRecall(key,'٢٤٨٥٠٣'),'reported_match');
 assert.equal(checkHistoricalRecall(key,'248504'),'not_listed');
 assert.equal(checkHistoricalRecall(key,'248 503'),'invalid');
 assert.equal(checkHistoricalRecall('family:alfamino-400-recall-review','248503'),'not_listed');
 assert.ok(recallLabels.not_listed.includes('مجوز عرضه'));
});

test('Iran manufacturer lots remain product-scoped and in printed order',()=>{
 const ids={"family:alfamino-400-recall-review": ["51480017Y2", "51550017Y1", "51560017Y1", "51990017Y1", "52040017Y2", "52050017Y1", "52060017Y1", "52090017Y1"], "base:nan-ha-1": ["52680017A1", "52690017A1"]};
 for(const [product, codes] of Object.entries(ids)){
  assert.deepEqual(recallNotices.find(n=>n.productKey===product)?.confirmedInMultipleReports,codes);
  for(const code of codes){
   const localized=code.replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.charAt(Number(d)));
   assert.equal(checkHistoricalRecall(product,code),'reported_match');
   assert.equal(checkHistoricalRecall(product,localized),'reported_match');
   for(const other of Object.keys(ids)){
    if(other!==product) assert.equal(checkHistoricalRecall(other,localized),'not_listed');
   }
  }
 }
 assert.equal(checkHistoricalRecall(key,'52680017A1'),'not_listed');
 assert.equal(checkHistoricalRecall('family:nan-ha-2','52680017A1'),'unavailable');
});
