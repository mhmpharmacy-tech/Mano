import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pharmacotherapyKbData,computePharmacotherapyEntryFingerprint,isClinicalSignOffCurrent,type ClinicalSignOffRecord,type PharmacotherapyEntry} from './pharmacotherapyKb.ts';

const fields=['id','genericName','genericNameFa','brandNameContextFa','pharmacologicClass','mechanismOfAction','indication','pediatricDosing','weightBasedDosing','maximumSingleDose','maximumDailyDose','frequency','duration','minimumAge','contraindications','precautions','renalAdjustment','hepaticAdjustment','drugInteractions','adverseEffects','monitoring','administration','storage','counseling','offLabelStatus','evidenceSource.publisher','evidenceSource.url','evidenceSource.section','evidenceSource.retrievedOn','evidenceRevision','clinicalReviewStatus'];
function setField(entry:PharmacotherapyEntry,path:string,value:string){
 const clone=structuredClone(entry);
 const [first,second]=path.split('.');
 const record=clone as unknown as Record<string,unknown>;
 if(second)(record[first] as Record<string,unknown>)[second]=value;
 else record[first]=value;
 return clone;
}
test('pharmacotherapy manifest remains review-only and all fields bind local review fingerprint',()=>{
 const kb=pharmacotherapyKbData();
 assert.ok(kb);
 assert.equal(kb.entries.length,30);
 assert.equal(kb.publishToFamilyAllowed,false);
 assert.equal(kb.mode,'REVIEW_ONLY');
 assert.ok(kb.entries.every(e=>e.clinicalReviewStatus==='NEEDS_CLINICAL_REVIEW'));
 assert.equal(pharmacotherapyKbData({...kb,publishToFamilyAllowed:true}),null);
 for(const entry of kb.entries){
  const paths=Object.keys(entry).flatMap(k=>k==='evidenceSource'?Object.keys(entry.evidenceSource).map(s=>'evidenceSource.'+s):[k]);
  assert.deepEqual([...fields].sort(),paths.sort());
  const record=entry as unknown as Record<string,unknown>;
  const values=fields.map(path=>{const [key,sub]=path.split('.');return (sub?(record[key] as Record<string,string>)[sub]:record[key]) as string;});
  const expected=createHash('sha256').update('mano-pharmacotherapy-v2:'+values.map(v=>Buffer.byteLength(v,'utf8')+':'+v).join('')).digest('hex');
  assert.equal(computePharmacotherapyEntryFingerprint(entry),expected);
  const review:ClinicalSignOffRecord={id:'synthetic',drugId:entry.id,kbRevision:kb.revision,contentFingerprint:expected,reviewerNameFa:'آزمایشی',reviewerRoleFa:'آزمایشی',reviewerLicenseId:'',decision:'APPROVED_BY_CLINICIAN',reviewNoteFa:'synthetic only',signedAtIso:'2026-12-04T00:00:00Z',signedAtLabelFa:'آزمایشی'};
  assert.equal(isClinicalSignOffCurrent(review,entry,kb.revision),true);
  for(const field of fields){
   const changed=setField(entry,field,'synthetic mutation | آزمون');
   assert.notEqual(computePharmacotherapyEntryFingerprint(changed),expected,field);
   assert.equal(isClinicalSignOffCurrent(review,changed,kb.revision),false,field);
  }
  assert.equal(isClinicalSignOffCurrent({...review,contentFingerprint:'0'.repeat(64)},entry,kb.revision),false);
 }
 const vector=fields.reduce((e,path)=>setField(e,path,'آزمون|x'),kb.entries[0]);
 assert.equal(computePharmacotherapyEntryFingerprint(vector),'8697570b8e16e68790fcd9255f5afa50077c9c5220682731f35ce51ce21c7176');
});
