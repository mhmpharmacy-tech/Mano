import test from 'node:test';
import assert from 'node:assert/strict';
import {unifiedProductReview as data} from './unifiedProductReview.ts';
import {reportedBrandGroup,productStorageEvidence} from './catalogStorageBrandReview.ts';
test('representative stable across a reported group, strengths and forms remain separate',()=>{
 const p=data.items.find(p=>p.key==='family:tylofen-exir')!;
 const group=reportedBrandGroup(p);
 assert.equal(group.length,7);
 for(const row of group)assert.deepEqual(reportedBrandGroup(row).map(r=>r.key),group.map(r=>r.key));
 assert.ok(!group.some(r=>r.key==='family:minophen-minoo'));
 assert.deepEqual(reportedBrandGroup({...p,reportedIdentity:{...p.reportedIdentity!,strength:'999 mg/5mL'}}),[]);
 assert.ok(group.every(r=>!r.labelVerified&&!r.clinicalApproved));
});
test('storage only applies to the exact product, unknown remains unknown',()=>{
 assert.match(productStorageEvidence('base:zisttakhmir-pedilact')?.after??'',/۲ ماه/);
 assert.match(productStorageEvidence('base:zisttakhmir-kidilact')?.after??'',/مشخص نیست/);
 assert.equal(productStorageEvidence('family:clavicillin-kowsar'),undefined);
 assert.equal(productStorageEvidence('base:biogaia-drops'),undefined);
});
