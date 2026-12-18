// Offline clinical review triage; never import into runtime.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const paths=[
  "src/data/clinical-rules/unified-product-review.json",
  "src/data/clinical-rules/owner-catalog-scope-v71.json",
  "src/data/clinical-rules/catalog-storage-brand-review.json",
  "docs/review/clinical-intelligence-20261217/iron-evidence-reconciliation-batch-03.json",
  "docs/review/clinical-intelligence-20261217/vitamin-ad-evidence-reconciliation-batch-04.json",
  "docs/review/clinical-intelligence-20261217/zinc-evidence-reconciliation-batch-05.json",
  "docs/review/clinical-intelligence-20261217/omega3-evidence-reconciliation-batch-06.json",
  "docs/review/clinical-intelligence-20261217/bone-calcium-evidence-reconciliation-batch-07.json",
  "docs/review/clinical-intelligence-20261217/respiratory-evidence-reconciliation-batch-08.json",
  "docs/review/clinical-intelligence-20261217/dermatology-evidence-reconciliation-batch-09.json",
  "docs/review/clinical-intelligence-20261217/baby-care-evidence-reconciliation-batch-10.json",
  "docs/review/clinical-intelligence-20261217/infant-nutrition-evidence-reconciliation-batch-11.json"
];
const names=[
  "iron-evidence-reconciliation-batch-03.json",
  "vitamin-ad-evidence-reconciliation-batch-04.json",
  "zinc-evidence-reconciliation-batch-05.json",
  "omega3-evidence-reconciliation-batch-06.json",
  "bone-calcium-evidence-reconciliation-batch-07.json",
  "respiratory-evidence-reconciliation-batch-08.json",
  "dermatology-evidence-reconciliation-batch-09.json",
  "baby-care-evidence-reconciliation-batch-10.json",
  "infant-nutrition-evidence-reconciliation-batch-11.json"
];
export function buildQueue(cat,scope,ledger,batches){
 const fail=m=>{throw Error(m)},txt=v=>typeof v==="string"&&v.trim().length>0;
 const https=v=>typeof v==="string"&&/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?(?:[/?#]|$)/i.test(v)&&!/\s|\\/.test(v);
 if(!Array.isArray(cat.items)||!Array.isArray(scope.excludedKeys)||ledger.schemaVersion!==1||ledger.mode!=="review_only"||!Array.isArray(ledger.identityConflicts)||!ledger.identityConflicts.length)fail("invalid inputs");
 const all=new Map(cat.items.map(x=>[x.key,x])),excluded=new Set(scope.excludedKeys),items=new Map(),quarantined=[],seen=new Set();
 if(all.size!==cat.items.length||[...excluded].some(k=>!all.has(k)))fail("invalid scope");
 const add=(key,entry)=>{if(!all.has(key)||excluded.has(key)){quarantined.push({key,...entry,reasonForQuarantine:all.has(key)?"excluded":"unknown"});return;}if(!items.has(key))items.set(key,{key,name:all.get(key).name,group:all.get(key).group,reviewOnly:true,findings:[]});items.get(key).findings.push(entry)};
 for(const [i,c] of ledger.identityConflicts.entries()){
 if(!all.has(c.key)||seen.has(c.key)||c.status!=="unresolved"||c.clinicalApproved!==false||!txt(c.reason)||!Array.isArray(c.sources)||!c.sources.length||!c.sources.every(https))fail("invalid ledger "+c.key);
 seen.add(c.key);add(c.key,{type:"existing_registry_hold",priority:"existing_hold",sourceFile:"src/data/clinical-rules/catalog-storage-brand-review.json",pointer:"/identityConflicts/"+i,reason:c.reason,sources:c.sources});
 }
 const files=new Set();
 for(const {file,doc} of batches){
 if(!/^[a-z0-9-]+\.json$/.test(file)||files.has(file)||doc.schemaVersion!==1||doc.mode!=="internal_review_only_nonruntime"||!Array.isArray(doc.rows))fail("invalid batch");
 files.add(file);const keys=new Set();
 for(const [i,row] of doc.rows.entries()){
 if(!txt(row.key)||keys.has(row.key)||row.labelVerified!==false||row.clinicalApproved!==false||row.publishAllowed!==false||row.doseCalculationEligible!==false)fail("unsafe row "+file);
 keys.add(row.key);const o=row.observation,status=o?.status;if(typeof status!=="string")continue;
 const p0=/^P0_/i.test(status),priority=/^priority_/i.test(status),conflict=/(?:^|_)conflict(?:_|$)/i.test(status);
 if(!p0&&!priority&&!conflict)continue;
 if(!txt(o.fa)||!Array.isArray(o.sources)||!o.sources.length||!o.sources.every(id=>Object.hasOwn(doc.sourceRegister??{},id)&&https(doc.sourceRegister[id].url)))fail("unresolved source "+row.key);
 add(row.key,{type:"research_flag",priority:p0?"P0_reported":priority?"priority_reported":"conflict_reported",status,sourceFile:"docs/review/clinical-intelligence-20261217/"+file,pointer:"/rows/"+i+"/observation",reason:o.fa,sources:o.sources.map(id=>doc.sourceRegister[id].url)});
 }}
 const rows=[...items.values()].map(p=>({...p,existingHold:p.findings.some(f=>f.type==="existing_registry_hold"),reportedP0:p.findings.some(f=>f.priority==="P0_reported"),clinicalApproved:false,labelVerified:false,publishAllowed:false,doseCalculationEligible:false}));
 rows.sort((a,b)=>Number(b.reportedP0)-Number(a.reportedP0)||Number(b.existingHold)-Number(a.existingHold)||a.key.localeCompare(b.key));
 return {schemaVersion:1,mode:"internal_review_only_nonruntime",policy:"Triage of explicit flags only; not independent conflict detection, a new runtime hold, or clinical adjudication. No arithmetic. Absence does not mean safe. Ledger remains authoritative.",counts:{active:cat.items.length-excluded.size,ledgerRows:ledger.identityConflicts.length,products:rows.length,existingHold:rows.filter(x=>x.existingHold).length,reportedP0:rows.filter(x=>x.reportedP0).length,newReviewCandidates:rows.filter(x=>!x.existingHold).length,findings:rows.reduce((n,x)=>n+x.findings.length,0),quarantined:quarantined.length},rows,quarantined};
}
function selfTest(){
 const cat={items:[{key:"a",name:"A"},{key:"b",name:"B"},{key:"c",name:"C"}]},scope={excludedKeys:["c"]},ledger={schemaVersion:1,mode:"review_only",identityConflicts:[{key:"a",status:"unresolved",clinicalApproved:false,reason:"existing",sources:["https://example.org"]}]};
 const row=(key,status)=>({key,labelVerified:false,clinicalApproved:false,publishAllowed:false,doseCalculationEligible:false,observation:{status,fa:"test",sources:["s"]}});
 const doc={schemaVersion:1,mode:"internal_review_only_nonruntime",sourceRegister:{s:{url:"https://example.org"}},rows:[row("a","P0_CONFLICT"),row("b","priority_review"),row("c","P0_CONFLICT"),row("unknown","P0_CONFLICT")]};
 const run=(d=doc)=>buildQueue(cat,scope,ledger,[{file:"test.json",doc:d}]);const assert=v=>{if(!v)throw Error("self-test failed")};const o=run();assert(o.counts.products===2&&o.counts.findings===3&&o.counts.quarantined===2);assert(o.rows[0].key==="a"&&o.rows[0].existingHold&&o.rows[0].reportedP0);assert(o.rows.every(x=>!x.publishAllowed&&!x.doseCalculationEligible));
 for(const mutate of [d=>d.rows[0].publishAllowed=true,d=>d.rows[0].observation.sources=["missing"],d=>d.sourceRegister.s.url="javascript:alert(1)",d=>d.rows.push(d.rows[0]),d=>d.mode="public"]){const d=JSON.parse(JSON.stringify(doc));mutate(d);let failed=false;try{run(d)}catch{failed=true}assert(failed);}
 return "8 structural checks passed";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const [cat,scope,ledger,...docs]=paths.map(p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8')));const q=buildQueue(cat,scope,ledger,names.map((file,i)=>({file,doc:docs[i]})));const flag=process.argv[2];if(flag==='--check')console.log(JSON.stringify({tests:selfTest(),counts:q.counts,quarantined:q.quarantined},null,2));else if(flag==='--queue')console.log(JSON.stringify(q,null,2));else throw Error('Use --check or --queue');}
