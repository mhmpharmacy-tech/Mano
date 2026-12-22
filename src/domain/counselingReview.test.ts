import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyCounselingDraft,buildCounselingDraft,counselingRegistry} from './counselingReview.ts';
test('counseling draft distinguishes unknown from documented and not applicable, without approval',()=>{
 const d={...emptyCounselingDraft(),product:'synthetic package',identity:'synthetic SKU',label:'synthetic leaflet'};
 assert.equal(counselingRegistry.fields.length,8);
 assert.equal(buildCounselingDraft(d,false),null);
 assert.match(buildCounselingDraft(d,true)??'',/نامعلوم: 8/);
 assert.equal(buildCounselingDraft({...d,sections:{food:{status:'documented',note:'synthetic',source:''}}},true),null);
 assert.equal(buildCounselingDraft({...d,sections:{food:{status:'not_applicable',note:'synthetic',source:''}}},true),null);
 assert.equal(buildCounselingDraft({...d,sections:{food:{status:'unknown',note:'synthetic',source:''}}},true),null);
 const w=buildCounselingDraft({...d,sections:{food:{status:'not_applicable',note:'synthetic',source:'synthetic reference'},storage:{status:'documented',note:'synthetic',source:'synthetic reference'}}},true);
 assert.match(w??'',/نامعلوم: 6/);assert.match(w??'',/NEEDS_CLINICAL_REVIEW/);assert.match(w??'',/عدم کاربرد گزارش‌شده؛ نیازمند تأیید/);
 assert.equal(buildCounselingDraft({...d,sections:{unexpected:{status:'unknown',note:'',source:''}}},true),null);
});
