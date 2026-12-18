// Offline clinical publication boundary. Never import this module into public runtime.
// It deliberately emits no public clinical text and cannot authorize publication.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadDashboard} from './clinical-review-dashboard.mjs';
export function buildReleaseBoundary(catalog,scope,profiles,authorization,dashboard){
 const fail=m=>{throw Error(m)},txt=x=>typeof x==="string"&&x.trim().length>0;
 if(catalog?.schemaVersion!==1||!Array.isArray(catalog.items)||!Array.isArray(scope?.excludedKeys)||!Array.isArray(profiles?.profiles)||authorization?.schemaVersion!==1||authorization.mode!=="claim_level_editorial_authorization_review_only"||!Array.isArray(authorization.claims)||!Array.isArray(authorization.pendingClaims)||!Array.isArray(dashboard?.products)||!Array.isArray(dashboard?.claims))fail("invalid registry");
 const unique=(xs,key)=>{const m=new Map();for(const x of xs){const k=key(x);if(!txt(k)||m.has(k))fail("duplicate or invalid key");m.set(k,x)}return m};
 const cat=unique(catalog.items,x=>x.key),pmap=unique(profiles.profiles,x=>x.id),dmap=unique(dashboard.products,x=>x.key),excluded=new Set(scope.excludedKeys);
 if([...excluded].some(k=>!cat.has(k))||cat.size-excluded.size!==dmap.size||[...dmap.keys()].some(k=>!cat.has(k)||excluded.has(k)))fail("scope mismatch");
 const accepted=unique([...authorization.claims,...authorization.pendingClaims],x=>x.id);
 const productClaims=new Map(),unassigned=[];
 for(const c of accepted.values()){
  if(c.releaseStatus!=="not_authorized_for_release"||!Array.isArray(c.evidence)||!c.evidence.length||!txt(c.textFa))fail("unexpected release state "+c.id);
  if(c.profileId===null){unassigned.push(c.id);continue;}
  const p=pmap.get(c.profileId);
  if(!p||!Array.isArray(p.productKeys)||p.clinicalApproved!==false||p.labelVerified!==false||p.dose!==null)fail("unsafe profile "+c.profileId);
  for(const key of p.productKeys){
   const x=cat.get(key);
   if(!x||x.reportedIdentity?.active!==p.active||!Array.isArray(p.forms)||!p.forms.includes(x.reportedIdentity?.form))fail("profile identity mismatch "+key);
   if(excluded.has(key))continue;
   if(!productClaims.has(key))productClaims.set(key,[]);
   productClaims.get(key).push(c.id);
  }
 }
 const rows=[...dmap.values()].map(d=>{
  const x=cat.get(d.key);
  if(d.reviewOnly!==true||x.clinicalApproved!==false||x.labelVerified!==false||!Array.isArray(d.findings)||!Array.isArray(d.addenda))fail("unexpected product state");
  const reasons=["independent_clinical_release_not_authorized","local_label_not_verified","exact_public_text_not_approved"];
  if(d.findings.length||x.sourceStatus==="conflict")reasons.push("source_or_identity_review_required");
  return {key:d.key,name:x.name,group:x.group,reviewOnly:true,existingEditorialClaimIds:productClaims.get(d.key)??[],supplementalPointers:d.addenda.map(a=>({file:a.file,rowIndex:a.rowIndex})),reviewReasons:reasons,publicContent:[],clinicalApproved:false,labelVerified:false,publishAllowed:false,doseCalculationEligible:false};
 });
 if(dashboard.claims.some(c=>c.reviewOnly!==true||c.independentGrade!==null||c.publishAllowed!==false||c.clinicalApproved!==false))fail("unsafe research claims");
 return {mode:"internal_review_only_nonruntime",schemaVersion:1,policy:"No release from this tool. Existing editorial claims and research addenda are separate. Profile linkage is not product applicability. Public projection contains no text; existing independent Atlas education is unchanged. A future authorized release requires explicit reviewed migration.",counts:{products:rows.length,editorialClaims:accepted.size,productsWithEditorialLinks:rows.filter(r=>r.existingEditorialClaimIds.length).length,unassignedEditorialClaims:unassigned.length,researchClaims:dashboard.claims.length,publicClaims:0},rows,unassignedEditorialClaimIds:unassigned};
}
function selfTest(){
 const mode="claim_level_editorial_authorization_review_only",cat={schemaVersion:1,items:[{key:"a",name:"A",group:"supplement",reportedIdentity:{active:"a",form:"drop"},clinicalApproved:false,labelVerified:false}]},scope={excludedKeys:[]};
 const p={profiles:[{id:"p",active:"a",forms:["drop"],productKeys:["a"],clinicalApproved:false,labelVerified:false,dose:null}]};
 const auth={schemaVersion:1,mode,claims:[{id:"c",profileId:"p",releaseStatus:"not_authorized_for_release",evidence:[{}],textFa:"internal only"}],pendingClaims:[]};
 const d={products:[{key:"a",reviewOnly:true,findings:[],addenda:[]}],claims:[]};
 const run=(a=auth,x=d,pp=p)=>buildReleaseBoundary(cat,scope,pp,a,x),assert=v=>{if(!v)throw Error("test failure")};
 const out=run();assert(out.counts.publicClaims===0);assert(out.rows[0].publicContent.length===0&&!out.rows[0].publishAllowed);assert(out.rows[0].existingEditorialClaimIds[0]==="c");assert(!JSON.stringify(out).includes("internal only"));
 const rejects=f=>{let bad=false;try{f()}catch{bad=true}assert(bad)};
 rejects(()=>run({...auth,claims:[{...auth.claims[0],releaseStatus:"authorized"}]}));
 rejects(()=>run(auth,{...d,products:[]}));
 rejects(()=>run(auth,d,{profiles:[{...p.profiles[0],active:"other"}]}));
 rejects(()=>run(auth,{...d,claims:[{reviewOnly:true,independentGrade:"high",publishAllowed:false,clinicalApproved:false}]}));
 const hold=run(auth,{...d,products:[{...d.products[0],findings:[{}]}]});assert(hold.rows[0].reviewReasons.includes("source_or_identity_review_required"));
 return "9 structural assertions passed";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
 const q=buildReleaseBoundary(read('src/data/clinical-rules/unified-product-review.json'),read('src/data/clinical-rules/owner-catalog-scope-v71.json'),read('src/data/clinical-rules/ingredient-clinical-review.json'),read('docs/review/clinical-publication-authorizations-20261203.json'),loadDashboard());
 if(process.argv[2]==='--check')console.log(JSON.stringify({tests:selfTest(),counts:q.counts},null,2));
 else if(process.argv[2]==='--queue')console.log(JSON.stringify(q,null,2));
 else throw Error('Use --check or --queue; no publish command');
}
