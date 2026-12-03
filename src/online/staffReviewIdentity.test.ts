import test from 'node:test';
import assert from 'node:assert/strict';
import type {OnlineSession,ParentCase} from './contracts.ts';
import {isSameVerifiedStaffSession,staffCaseDraftKey,matchesStaffReviewTransition} from './staffReviewIdentity.ts';

const session:OnlineSession={generation:7,connected:true,pending:false,user:{uid:'synthetic-staff',email:null,emailVerified:true,staffRole:'pharmacist',staffVerified:true,pharmacyId:'synthetic-pharmacy'}};
const user=session.user!;
const before:ParentCase={pharmacyId:'synthetic-pharmacy',caseId:'synthetic-case',createdAt:100,status:'RECEIVED',questionSummaryFa:'پرسش آزمایشی',parentResponse:null};
const after:ParentCase={...before,status:'REVIEWED',parentResponse:{replyTextFa:'پاسخ آزمایشی',respondedAt:200,attestationConfirmed:true}};

test('staff identity guard rejects pending, switched and revoked staff sessions even at same generation',()=>{
 assert.equal(isSameVerifiedStaffSession(session,{...session,user:{...user}}),true);
 for(const current of [
  {...session,pending:true},{...session,generation:8},{...session,user:null},
  {...session,user:{...user,uid:'other-staff'}},{...session,user:{...user,pharmacyId:'other-pharmacy'}},
  {...session,user:{...user,pharmacyId:null}},{...session,user:{...user,emailVerified:false}},
  {...session,user:{...user,staffVerified:false}},{...session,user:{...user,staffRole:'admin' as const}},
 ])assert.equal(isSameVerifiedStaffSession(session,current),false);
 assert.equal(isSameVerifiedStaffSession({...session,pending:true},session),false);
});

test('a different tenant, record, creation time, status or question has a different draft identity',()=>{
 assert.equal(staffCaseDraftKey(before),staffCaseDraftKey({...before}));
 for(const row of [{...before,pharmacyId:'other'},{...before,caseId:'other'},{...before,createdAt:101},{...before,status:'PENDING' as const},{...before,questionSummaryFa:'متن متفاوت'}]){
  assert.notEqual(staffCaseDraftKey(before),staffCaseDraftKey(row));
  assert.equal(matchesStaffReviewTransition(before,{...after,...row},true),false);
 }
});

test('response validation requires intended transition and unchanged case snapshot',()=>{
 assert.equal(matchesStaffReviewTransition(before,after,true),true);
 assert.equal(matchesStaffReviewTransition({...before,status:'PENDING'},before,false),true);
 assert.equal(matchesStaffReviewTransition(before,before,true),false);
 assert.equal(matchesStaffReviewTransition(before,after,false),false);
 for(const row of [{...after,pharmacyId:'other'},{...after,caseId:'other'},{...after,createdAt:101},{...after,questionSummaryFa:'متن متفاوت'}])assert.equal(matchesStaffReviewTransition(before,row,true),false);
});
