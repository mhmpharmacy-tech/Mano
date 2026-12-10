import registry from '../data/clinical-rules/catalog-storage-brand-review.json';

function record(value:unknown):value is Record<string,unknown>{
 return !!value&&typeof value==='object'&&!Array.isArray(value);
}
function httpsSource(value:unknown):boolean{
 if(typeof value!=='string')return false;
 try{const u=new URL(value);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}
}
/** Null means unavailable/invalid, never zero conflicts. The current review-only schema
 * requires a nonempty unresolved-conflict ledger. A future empty ledger needs a reviewed migration.
 */
export function readIdentityConflictKeys(rows:readonly {key:string}[],input:unknown=registry):ReadonlySet<string>|null{
 if(!record(input)||input.schemaVersion!==1||input.mode!=='review_only'||!Array.isArray(input.identityConflicts)||!input.identityConflicts.length||!rows.length)return null;
 const known=new Set(rows.map(p=>p.key)),seen=new Set<string>();
 for(const c of input.identityConflicts){
  if(!record(c)||typeof c.key!=='string'||!known.has(c.key)||seen.has(c.key)||c.status!=='unresolved'||c.clinicalApproved!==false||typeof c.reason!=='string'||!c.reason.trim()||!Array.isArray(c.sources)||!c.sources.length||!c.sources.every(httpsSource))return null;
  seen.add(c.key);
 }
 return seen;
}
