import test from 'node:test';
import assert from 'node:assert/strict';
import {checkHistoricalRecall,normalizeRecallLot,recallNotices,recallLabels} from './recallReview.ts';
import {unifiedProductReview} from './unifiedProductReview.ts';
const key='family:alfamino-400-recall-review';
test('historical recall registry references an existing review-only product',()=>{
 const n=recallNotices[0];assert.equal(n.productKey,key);
 assert.equal(n.noticeDate,'2026-01-21');
 assert.equal(n.confirmedInMultipleReports.length,7);
 assert.equal(n.additionalReported.length,1);
 assert.equal(new Set([...n.confirmedInMultipleReports,...n.additionalReported]).size,8);
 assert.ok(unifiedProductReview.items.some(p=>p.key===key&&!p.clinicalApproved));
});
test('exact reported lot matching, localized digits and case',()=>{
 for(const lot of recallNotices[0].confirmedInMultipleReports)assert.equal(checkHistoricalRecall(key,lot),'reported_match');
 assert.equal(checkHistoricalRecall(key,' ۱y۵۱۵۵۰۰۱۷ '),'reported_match');
 assert.equal(checkHistoricalRecall(key,'٢Y٥١٤٨٠٠١٧'),'additional_report');
 assert.equal(checkHistoricalRecall(key,'1Y51550018'),'not_listed');
 assert.equal(checkHistoricalRecall('base:nan-ha-1','1Y51550017'),'unavailable');
 for(const bad of ['','1Y5155 0017','1Y51550017/','1Y51550017\u200f','x'.repeat(65)])assert.equal(checkHistoricalRecall(key,bad),'invalid');
 assert.equal(normalizeRecallLot('01a'),'01A');
 assert.ok(recallLabels.not_listed.includes('مجوز عرضه'));
});
