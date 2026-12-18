// MANO internal evidence addenda index. Do not import into the app or expose to patients.
// Run: node scripts/clinical-evidence-index.mjs --check
// Search: node scripts/clinical-evidence-index.mjs --search "آهن"
// Exact key: node scripts/clinical-evidence-index.mjs --product "base:bsk-liposofer"
// Source pointers refer to zero-based rows in docs/review/clinical-intelligence-20261217/.
// The original clinical-intelligence-review.mjs remains the six-batch base workbench.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir="docs/review/clinical-intelligence-20261217/";
const names=[
  "brand-comparison-batch-01.json",
  "probiotic-strain-comparison-batch-02.json",
  "growth-appetite-comparison-batch-03.json",
  "multivitamin-overlap-batch-04.json",
  "growth-appetite-sleep-product-evidence.json",
  "growth-sleep-appetite-immunity-batch-03.json",
  "probiotic-source-reconciliation-batch-02.json",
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
export function buildSupplementalIndex(catalog,scope,batches){
 const fail=m=>{throw new Error(m)};
 if(!Array.isArray(catalog.items)||!Array.isArray(scope.excludedKeys)||!Array.isArray(batches))fail("invalid inputs");
 const all=new Map();for(const p of catalog.items){if(typeof p.key!=="string"||!p.key||all.has(p.key))fail("invalid catalog key");all.set(p.key,p);}
 const excluded=new Set(scope.excludedKeys);if([...excluded].some(k=>!all.has(k)))fail("invalid scope");
 const products=[...all.values()].filter(p=>!excluded.has(p.key)).map(p=>({key:p.key,name:p.name,group:p.group,reviewOnly:true,addenda:[]}));
 const active=new Map(products.map(p=>[p.key,p]));
 const seenFiles=new Set(),quarantine=[],batchSummaries=[];
 for(const {file,doc} of batches){
  if(typeof file!=="string"||!/^[-a-z0-9]+\.json$/.test(file)||seenFiles.has(file))fail("invalid batch filename");
  seenFiles.add(file);
  if(doc.schemaVersion!==1||doc.mode!=="internal_review_only_nonruntime"||!Array.isArray(doc.rows))fail("unsafe batch "+file);
  const seen=new Set();let attached=0;
  const contextFields=["sourceRegister","sources","clinicalSources","claims","claimClasses","clinicalMatrix","safetyRules","comparisonNotes","priorityIdentityIssue"].filter(k=>Object.hasOwn(doc,k));
  for(const [rowIndex,row] of doc.rows.entries()){
   if(typeof row.key!=="string"||!row.key||seen.has(row.key))fail("invalid or duplicate row "+file);seen.add(row.key);
   if(row.labelVerified!==false||row.clinicalApproved!==false||row.publishAllowed!==false||(!Object.hasOwn(row,"dose")&&!Object.hasOwn(row,"doseCalculationEligible"))||(Object.hasOwn(row,"dose")&&row.dose!==null)||(Object.hasOwn(row,"doseCalculationEligible")&&row.doseCalculationEligible!==false))fail("unsafe row flags "+file+" "+row.key);
   const pointer={file,rowIndex,key:row.key,contextFields,reviewOnly:true};
   if(!active.has(row.key)){quarantine.push({...pointer,reason:all.has(row.key)?"excluded_catalog_key":"unknown_catalog_key"});continue;}
   active.get(row.key).addenda.push(pointer);attached++;
  }
  if(Array.isArray(doc.unboundLeads))for(const [leadIndex,lead] of doc.unboundLeads.entries())quarantine.push({file,leadIndex,key:lead.candidateKey??null,reason:"explicit_unbound_lead",reviewOnly:true});
  batchSummaries.push({file,rows:doc.rows.length,attached,quarantined:doc.rows.length-attached,unboundLeads:Array.isArray(doc.unboundLeads)?doc.unboundLeads.length:0});
 }
 return {schemaVersion:1,mode:"internal_review_only_nonruntime",policy:"Pointers only; not an approval or recommendation. Batch context is not a product-specific claim. Existing six-batch workbench remains separate. Do not publish or use in runtime.",counts:{active:products.length,withAddenda:products.filter(p=>p.addenda.length).length,withoutAddenda:products.filter(p=>!p.addenda.length).length,attachments:products.reduce((n,p)=>n+p.addenda.length,0),batches:batchSummaries.length,quarantined:quarantine.length},products,batchSummaries,quarantine};
}
export function searchSupplementalIndex(index,query){
 const norm=x=>String(x??"").normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[۰-۹]/g,c=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g,c=>String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).toLowerCase().trim();
 const q=norm(query);return index.products.filter(p=>[p.key,p.name,p.group].some(s=>norm(s).includes(q)));
}
function selfTest(){
 const c={items:[{key:"a",name:"كيد ۳",group:"supplement"},{key:"b",name:"B",group:"other"},{key:"x",name:"Excluded"}]},s={excludedKeys:["x"]};
 const row=key=>({key,labelVerified:false,clinicalApproved:false,publishAllowed:false,dose:null});
 const doc={schemaVersion:1,mode:"internal_review_only_nonruntime",rows:[row("a"),row("x"),row("z")],unboundLeads:[{candidateKey:"a"}],claims:{sample:"batch context"}};
 const batch=(d=doc)=>[{file:"test.json",doc:d}];
 const assert=(ok,m)=>{if(!ok)throw new Error("self-test "+m)};
 const index=buildSupplementalIndex(c,s,batch());
 assert(index.counts.active===2&&index.counts.withAddenda===1&&index.counts.attachments===1&&index.counts.quarantined===3,"scope and quarantine");
 assert(searchSupplementalIndex(index,"کید 3").length===1,"Persian normalization");
 const reject=(mutate)=>{const d=JSON.parse(JSON.stringify(doc));mutate(d);let threw=false;try{buildSupplementalIndex(c,s,batch(d));}catch{threw=true;}assert(threw,"unsafe or malformed row rejected");};
 for(const flag of ["labelVerified","clinicalApproved","publishAllowed","doseCalculationEligible"])reject(d=>{d.rows[0][flag]=true});
 reject(d=>{d.rows[0].dose=1});reject(d=>{delete d.rows[0].dose});reject(d=>d.rows.push(row("a")));reject(d=>{d.mode="public"});
 return "10 structural checks passed";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
 const index=buildSupplementalIndex(read('src/data/clinical-rules/unified-product-review.json'),read('src/data/clinical-rules/owner-catalog-scope-v71.json'),names.map(file=>({file,doc:read(dir+file)})));
 const [flag,query]=process.argv.slice(2);
 if(flag==='--check')console.log(JSON.stringify({tests:selfTest(),counts:index.counts,batches:index.batchSummaries,quarantine:index.quarantine},null,2));
 else if(flag==='--search'&&query?.trim())console.log(JSON.stringify(searchSupplementalIndex(index,query),null,2));
 else if(flag==='--product'&&query?.trim()){
  const p=index.products.find(p=>p.key===query);
  if(!p)throw new Error('unknown or excluded catalog key');
  console.log(JSON.stringify(p,null,2));
 }else throw new Error('Use --check, --search QUERY, or --product EXACT_KEY');
}
