import {createHash} from 'node:crypto';

// Isolated policy prototype. No HTTP handler, database write, signature or release path.
// Actors and timestamps must eventually come from authenticated server state, never request JSON.
const fields=['administration','food','missed','interactions','adverse','urgent','storage','followup'];
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const text=(v,max=1000)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
const hash=v=>createHash('sha256').update(JSON.stringify(v),'utf8').digest('hex');
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const date=v=>Number.isSafeInteger(v)&&v>0;
const actorValid=a=>exact(a,['accountId','role','verified','active'])&&uuid(a.accountId)&&a.role==='pharmacist'&&a.verified===true&&a.active===true;

export function freezeCounselingEvidence(input){
 if(!exact(input,['revision','product','identity','label','sections'])||!text(input.revision,80)||![input.product,input.identity,input.label].every(v=>text(v))||!exact(input.sections,fields))return null;
 const sections={};
 for(const id of fields){
  const s=input.sections[id];
  if(!exact(s,['status','note','source']))return null;
  if(s.status==='unknown'){
   if(s.note!==''||s.source!=='')return null;
  }else if(!['documented','not_applicable'].includes(s.status)||!text(s.note)||!text(s.source))return null;
  sections[id]=Object.freeze({status:s.status,note:s.note,source:s.source});
 }
 const evidence=Object.freeze({schemaVersion:1,revision:input.revision,product:input.product,identity:input.identity,label:input.label,sections:Object.freeze(sections)});
 return Object.freeze({evidence,sha256:hash(evidence)});
}

// Recreate the snapshot to detect any modification; never trust a provided digest alone.
function validFrozen(snapshot){
 if(!exact(snapshot,['evidence','sha256'])||!exact(snapshot.evidence,['schemaVersion','revision','product','identity','label','sections'])||snapshot.evidence.schemaVersion!==1)return false;
 const {schemaVersion,...input}=snapshot.evidence;
 const canonical=freezeCounselingEvidence(input);
 return !!canonical&&canonical.sha256===snapshot.sha256;
}

// Assessment of review packet integrity only. Even two matching reviews never authorize publication.
export function assessCounselingReview({snapshot,author,first,second,nowMs}={}){
 const result=reason=>({status:reason,publicationAllowed:false,careCardTransferAllowed:false});
 if(!validFrozen(snapshot))return result('INVALID_EVIDENCE');
 if(!actorValid(author)||!date(nowMs))return result('INVALID_ACTOR_OR_TIME');
 if(Object.values(snapshot.evidence.sections).some(s=>s.status==='unknown'))return result('INCOMPLETE_EVIDENCE');
 const reviewValid=r=>exact(r,['actor','sha256','decision','reviewedAtMs','reviewDueMs','rationale'])&&actorValid(r.actor)&&r.sha256===snapshot.sha256&&['accept_for_further_review','reject'].includes(r.decision)&&date(r.reviewedAtMs)&&date(r.reviewDueMs)&&r.reviewedAtMs<=nowMs&&r.reviewDueMs>r.reviewedAtMs&&text(r.rationale);
 if(!first||!second)return result('PENDING_INDEPENDENT_REVIEW');
 if(!reviewValid(first)||!reviewValid(second))return result('INVALID_REVIEW');
 if(new Set([author.accountId,first.actor.accountId,second.actor.accountId]).size!==3)return result('REVIEWER_NOT_INDEPENDENT');
 if(first.decision==='reject'||second.decision==='reject')return result('REJECTED');
 if(first.reviewDueMs<=nowMs||second.reviewDueMs<=nowMs)return result('REVIEW_EXPIRED');
 return result('PACKET_COMPLETE_NOT_AUTHORIZED');
}
