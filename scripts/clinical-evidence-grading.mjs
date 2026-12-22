// Offline claim-level review queue; no runtime import or publication.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir="docs/review/clinical-intelligence-20261217/";
const names=[
  "growth-sleep-appetite-immunity-batch-03.json",
  "probiotic-strain-comparison-batch-02.json",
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
export function buildGradingQueue(batches){
 const fail=m=>{throw Error(m)},text=x=>typeof x==="string"&&x.trim().length>0;
 const validUrl=x=>typeof x==="string"&&/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?(?:[/?#]|$)/i.test(x)&&!/\s|\\/.test(x);
 const rows=[],files=new Set();
 for(const {file,doc} of batches){
  if(!/^[a-z0-9-]+\.json$/.test(file)||files.has(file)||doc.schemaVersion!==1||doc.mode!=="internal_review_only_nonruntime")fail("invalid batch");
  files.add(file);const field=doc.claims?"claims":"clinicalMatrix",claims=doc[field];
  if(!claims||typeof claims!=="object"||!Object.keys(claims).length)fail("missing claims "+file);
  const seen=new Set();
  for(const [index,c] of Object.entries(claims)){
   const id=c.id??index,statement=c.fa??c.result??c.indicationFa;
   if(!text(id)||seen.has(id)||!text(statement))fail("invalid claim "+file);seen.add(id);
   const sourceIds=c.sources??c.sourceIds??[];
   if(!Array.isArray(sourceIds))fail("invalid sources");
   const urls=c.url?[c.url]:sourceIds.map(x=>{if(!Object.hasOwn(doc.sourceRegister??{},x))fail("missing source "+x);return doc.sourceRegister[x].url;});
   if(!urls.length||!urls.every(validUrl))fail("invalid source urls "+id);
   const raw=text(c.certainty)?c.certainty:null;
   const literal=raw&&/^(high|moderate|low|very low)$/i.test(raw.trim())?raw.trim().toLowerCase():null;
   rows.push({id:file+"#"+id,sourceFile:file,pointer:"/"+field+"/"+index,statement,sourceUrls:[...new Set(urls)],sourceReportedCertaintyText:raw,reportedLiteralLevel:literal,reportedCertaintyStatus:literal?"literal_level_unverified":raw?"contextual_text_needs_outcome_review":"not_structured",sourceReportedRecommendation:c.recommendation??null,populationOrScope:c.population??c.scope??null,limitations:c.limits??c.limitFa??null,organisms:c.organisms??null,independentGrade:null,gradeDomains:{riskOfBias:null,inconsistency:null,indirectness:null,imprecision:null,publicationBias:null},outcome:null,comparator:null,applicabilityToIranianProduct:"not_assessed",reviewOnly:true,clinicalApproved:false,publishAllowed:false,doseCalculationEligible:false});
  }
 }
 return {schemaVersion:1,mode:"internal_review_only_nonruntime",methodology:"Outcome-specific GRADE-inspired review queue, not an independent GRADE assessment. Source text is a recorded summary, not a verified source rating. Do not infer strength of recommendation from certainty. Missing grade is not very low certainty. No product ranking, efficacy or prescribing permission.",methodologySources:["https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-14","https://www.cdc.gov/acip-grade-handbook/hcp/chapter-7-grade-criteria-determining-certainty-of-evidence/index.html"],counts:{files:files.size,claims:rows.length,literalLevel:rows.filter(x=>x.reportedLiteralLevel).length,contextualText:rows.filter(x=>x.reportedCertaintyStatus==="contextual_text_needs_outcome_review").length,notStructured:rows.filter(x=>x.reportedCertaintyStatus==="not_structured").length,independentlyGraded:0},rows};
}
function selfTest(){
 const base={schemaVersion:1,mode:"internal_review_only_nonruntime",claims:{a:{url:"https://example.org",result:"test",certainty:"moderate"},b:{url:"https://example.org",result:"test",certainty:"low for A; high for B"},c:{url:"https://example.org",result:"test",certainty:"safety warning"},d:{url:"https://example.org",result:"test"}}};
 const run=d=>buildGradingQueue([{file:"test.json",doc:d}]);const assert=v=>{if(!v)throw Error("self-test failed")};const x=run(base);
 assert(x.counts.literalLevel===1&&x.counts.contextualText===2&&x.counts.notStructured===1);
 assert(x.rows.every(r=>r.independentGrade===null&&!r.publishAllowed&&!r.clinicalApproved&&!r.doseCalculationEligible));
 assert(x.rows[1].reportedLiteralLevel===null&&x.rows[2].reportedLiteralLevel===null);
 assert(x.rows[3].reportedCertaintyStatus==="not_structured");
 for(const mutate of [d=>d.mode="public",d=>d.claims.a.url="javascript:alert(1)",d=>{delete d.claims.a.url;d.claims.a.sources=["missing"]},d=>d.claims.a.result=""]){const d=JSON.parse(JSON.stringify(base));mutate(d);let failed=false;try{run(d)}catch{failed=true}assert(failed);}
 return "8 structural checks passed";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const q=buildGradingQueue(names.map(file=>({file,doc:JSON.parse(readFileSync(new URL('../'+dir+file,import.meta.url),'utf8'))})));if(process.argv[2]==='--check')console.log(JSON.stringify({tests:selfTest(),counts:q.counts},null,2));else if(process.argv[2]==='--queue')console.log(JSON.stringify(q,null,2));else throw Error('Use --check or --queue');}
