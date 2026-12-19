// Offline conservative comparison; never import into family runtime.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadDashboard} from './clinical-review-dashboard.mjs';
export function compareEvidence(keys,catalog,scope,ledger,triage,quant,display){
 const fail=m=>{throw Error(m)},txt=x=>typeof x==="string"&&x.trim().length>0;
 if(catalog.schemaVersion!==1||catalog.mode!=="review_only"||!Array.isArray(catalog.items)||!Array.isArray(scope.excludedKeys)||ledger.schemaVersion!==1||ledger.mode!=="review_only"||!Array.isArray(ledger.identityConflicts)||!ledger.identityConflicts.length||!triage||!Array.isArray(triage.products)||!Array.isArray(triage.claims))fail("invalid registry");
 if(!Array.isArray(keys)||keys.length!==2||keys[0]===keys[1]||keys.some(k=>!txt(k)))fail("two distinct exact keys required");
 const map=new Map(catalog.items.map(x=>[x.key,x])),exclude=new Set(scope.excludedKeys),t=new Map(triage.products.map(x=>[x.key,x]));
 if(map.size!==catalog.items.length||t.size!==triage.products.length||[...exclude].some(k=>!map.has(k))||[...map.keys()].filter(k=>!exclude.has(k)).length!==t.size||[...t.keys()].some(k=>!map.has(k)||exclude.has(k)))fail("invalid scope");
 if(keys.some(k=>!map.has(k)||exclude.has(k)||!t.has(k)))fail("unknown or excluded key");
 const [a,b]=keys.map(k=>map.get(k)),[ta,tb]=keys.map(k=>t.get(k));
 if([ta,tb].some(p=>p.reviewOnly!==true||!Array.isArray(p.findings)))fail("invalid triage");
 const seen=new Set();for(const x of ledger.identityConflicts){if(!map.has(x.key)||seen.has(x.key)||x.status!=="unresolved"||x.clinicalApproved!==false||!txt(x.reason)||!Array.isArray(x.sources)||!x.sources.length)fail("invalid ledger hold");seen.add(x.key);}
 const base={reviewOnly:true,clinicalApproved:false,publishAllowed:false,substitutionAllowed:false,doseCalculationEligible:false,keys,policy:"Reported values only, no unit conversions, ranking, efficacy or equivalence. Missing data are unknown, never zero."};
 const block=reason=>({...base,status:"blocked",reason,quantitative:[]});
 if(keys.some(k=>seen.has(k))||[a,b].some(p=>p.sourceStatus==="conflict")||[ta,tb].some(p=>p.findings.length))return block("existing_or_supplemental_review_flag");
 if([a,b].some(p=>["formula","special_formula","special_nutrition"].includes(p.group)))return block("nutrition_products_individual_review_only");
 if(a.group!==b.group||a.sourceCategory!==b.sourceCategory||a.drugGroup!==b.drugGroup)return block("category_mismatch");
 const ia=a.reportedIdentity,ib=b.reportedIdentity;
 if(!txt(ia?.active)||!txt(ib?.active)||!txt(ia?.form)||!txt(ib?.form)||ia.form!==ib.form)return block("missing_or_different_identity_or_form");
 if(a.group==="medicine"&&(ia.active!==ib.active||!txt(ia.strength)||!txt(ib.strength)||ia.strength!==ib.strength))return block("medicine_active_or_strength_mismatch");
 if(quant.schemaVersion!==1||quant.mode!=="exact_reported_quantity_comparison_review_only"||!Array.isArray(quant.pairs)||!Array.isArray(quant.allowedComponents)||display.schemaVersion!==1||display.mode!=="quantitative_evidence_display_review_only"||!Array.isArray(display.rows))fail("invalid quantitative registry");
 const ids=new Map(display.rows.map(r=>[r.id,r]));if(ids.size!==display.rows.length)fail("duplicate source id");
 const validSource=r=>r&&r.clinicalApproved===false&&r.labelVerified===false&&r.eligibleForDoseCalculation===false&&r.dose===null&&["source_reported_not_verified","pictured_carton_transcription"].includes(r.scope)&&typeof r.sourceUrl==="string"&&/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?(?:[/?#]|$)/i.test(r.sourceUrl)&&!/\\|\s/.test(r.sourceUrl);
 const unit=s=>typeof s==="string"?s.match(/^\d+(?:\.\d+)? (mg|mcg|IU|mcg RE|mg NE|mg alpha-TE)$/)?.[1]:undefined;
 const result=[];
 for(const p of quant.pairs.filter(p=>(p.leftKey===a.key&&p.rightKey===b.key)||(p.leftKey===b.key&&p.rightKey===a.key))){
  if(!["supplement","cough"].includes(a.group))fail("unexpected quantitative group");
  const l=ids.get(p.leftId),r=ids.get(p.rightId);
  if(!validSource(l)||!validSource(r)||l.productKey!==p.leftKey||r.productKey!==p.rightKey||l.scope!==r.scope||!Array.isArray(p.matches))fail("unsafe source pair");
  for(const m of p.matches){
   const x=l.entries[m.leftEntry],y=r.entries[m.rightEntry];if(!x||!y||x.component!==y.component||!quant.allowedComponents.includes(x.component)||x.detail!==null||y.detail!==null||!(/^\d+(?:\.\d+)? mL$/).test(x.basisText)||x.basisText!==y.basisText||!unit(x.valueText)||unit(x.valueText)!==unit(y.valueText))fail("unsafe quantity match");
   const left={key:l.productKey,value:x.valueText,source:l.sourceUrl,scope:l.scope},right={key:r.productKey,value:y.valueText,source:r.sourceUrl,scope:r.scope};
   result.push({component:x.component,basis:x.basisText,values:l.productKey===a.key?[left,right]:[right,left]});
  }
 }
 return {...base,status:"identity_review_only",products:[a,b].map(p=>({key:p.key,name:p.name,reportedIdentity:p.reportedIdentity,labelVerified:false})),quantitative:result};
}
function selfTest(){
 const mode="review_only",p=(key)=>({key,name:key,group:"supplement",sourceCategory:"zinc",drugGroup:null,reportedIdentity:{active:"zinc",form:"syrup",strength:"unknown"}});
 const cat={schemaVersion:1,mode,items:[p("a"),p("b")]},scope={excludedKeys:[]},ledger={schemaVersion:1,mode,identityConflicts:[{key:"b",status:"unresolved",clinicalApproved:false,reason:"hold",sources:["https://example.org"]}]};
 const tri={products:["a","b"].map(key=>({key,reviewOnly:true,findings:[]})),claims:[]};
 const q={schemaVersion:1,mode:"exact_reported_quantity_comparison_review_only",allowedComponents:[],pairs:[]},d={schemaVersion:1,mode:"quantitative_evidence_display_review_only",rows:[]};
 const assert=v=>{if(!v)throw Error("test failure")};
 assert(compareEvidence(["a","b"],cat,scope,ledger,tri,q,d).status==="blocked");
 assert(compareEvidence(["b","a"],cat,scope,ledger,tri,q,d).quantitative.length===0);
 let rejected=false;try{compareEvidence(["a","a"],cat,scope,ledger,tri,q,d)}catch{rejected=true}assert(rejected);
 const c=JSON.parse(JSON.stringify(cat));c.items.push(p("c"));const t={...tri,products:[...tri.products,{key:"c",reviewOnly:true,findings:[]}]};
 const run=(x=c,y=t)=>compareEvidence(["a","c"],x,scope,ledger,y,q,d);
 assert(run().status==="identity_review_only"&&!run().substitutionAllowed);
 t.products[2].findings.push({});assert(run().status==="blocked");t.products[2].findings=[];
 c.items[2].group="formula";assert(run().status==="blocked");c.items[2].group="supplement";
 c.items[2].reportedIdentity.form="drop";assert(run().status==="blocked");
 return "7 structural checks passed";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const read=n=>JSON.parse(readFileSync(new URL('../src/data/clinical-rules/'+n,import.meta.url),'utf8'));const args=[read('unified-product-review.json'),read('owner-catalog-scope-v71.json'),read('catalog-storage-brand-review.json'),loadDashboard(),read('quantitative-comparison-review.json'),read('quantitative-evidence-display.json')];const [flag,...keys]=process.argv.slice(2);if(flag==='--check'){const results=args[4].pairs.map(p=>compareEvidence([p.leftKey,p.rightKey],...args));console.log(JSON.stringify({tests:selfTest(),registeredSourcePairs:results.length,blocked:results.filter(r=>r.status==='blocked').length,available:results.filter(r=>r.status!=='blocked').length},null,2));}else if(flag==='--pair')console.log(JSON.stringify(compareEvidence(keys,...args),null,2));else throw Error('Use --check or --pair EXACT_KEY EXACT_KEY');}
