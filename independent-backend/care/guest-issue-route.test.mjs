import test from 'node:test';
import assert from 'node:assert/strict';
import {issueConfirmedGuestCard,guestIssueAvailable} from './guest-issue-route.mjs';
test('only explicit enabled pharmacist issuance returns a fixed copy-only link',async()=>{
 const id='A'.repeat(43),calls=[];
 const config={issueEnabled:true,dispatchOtp:async()=>{throw Error('must not send');},store:{begin:async()=>null,settle:async()=>false,redeem:async()=>null,read:async()=>null,issue:async(_client,body)=>{calls.push(body);return {locator:id,recipient:'secret synthetic recipient'};}}};
 const actor={role:'pharmacist',pharmacy_id:'synthetic'};
 const body={phone:'synthetic',card:{medicine:'synthetic'},consent:'guest-sms-v1',requestId:'30000000-0000-0000-0000-000000000001'};
 assert.equal(guestIssueAvailable(null),false);
 await assert.rejects(issueConfirmedGuestCard({},actor,body,{...config,issueEnabled:false}));
 await assert.rejects(issueConfirmedGuestCard({},{role:'family'},body,config));
 await assert.rejects(issueConfirmedGuestCard({},actor,{...body,consent:'missing'},config));
 const result=await issueConfirmedGuestCard({},actor,body,config);
 assert.deepEqual(result,{message:'مانوکید | مشاهده دستور داروساز: https://manokid.com/#/guest-care?invite='+id});
 assert.equal(calls.length,1);assert.ok(!JSON.stringify(result).includes('secret synthetic recipient'));
});
