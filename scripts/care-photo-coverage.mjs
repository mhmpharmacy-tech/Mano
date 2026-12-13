import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const catalog=read('src/data/clinical-rules/unified-product-review.json').items;
const published=read('src/data/catalog-review/published-product-photos.json').entries;
const options=read('src/data/catalog-review/care-card-photo-options.json').entries;
const excluded=new Set(read('src/data/clinical-rules/owner-catalog-scope-v71.json').excludedKeys);
const conflicts=new Set(read('src/data/clinical-rules/catalog-storage-brand-review.json').identityConflicts.map(x=>x.key));
const fields=['active','form','strength','pack','manufacturer'];
const discrepancies=read('src/data/catalog-review/care-identity-discrepancies-20261213.json');
assert.equal(discrepancies.schemaVersion,1);
assert.equal(discrepancies.scope,'unresolved_source_discrepancies_not_approval');
const pendingKeys=new Set();
for(const d of discrepancies.entries){
 assert(catalog.some(c=>c.key===d.key)&&fields.includes(d.field));
 assert(!pendingKeys.has(d.key));
 assert(typeof d.resolution==='string'&&d.resolution.trim()&&d.clinicalApproved===false&&d.photoAttachmentApproved===false);
 assert(!options.some(o=>o.key===d.key),'Unresolved identity must not enter card options');
 assert(!published.some(p=>p.productKey===d.key),'Resolve recorded discrepancy before publishing the held package');
 pendingKeys.add(d.key);
 conflicts.add(d.key);
}

const identityReview=read('src/data/catalog-review/care-identity-manufacturer-review.json');
const observations=read('src/data/catalog-review/care-card-package-observations-20261213.json');
assert.equal(observations.scope,'visual_reference_not_label_or_clinical_verification');
assert.equal(identityReview.schemaVersion,1);
assert.equal(identityReview.scope,'reported_manufacturer_not_package_verification');
assert.equal(new Set(identityReview.entries.map(e=>e.key)).size,identityReview.entries.length);
for(const e of identityReview.entries){
 const row=catalog.find(c=>c.key===e.key);
 assert(row&&row.sourceStatus!=='conflict'&&!excluded.has(e.key)&&!conflicts.has(e.key));
 assert(typeof e.manufacturer==='string'&&e.manufacturer.trim());
 assert(['secondary_registry_report','manufacturer_product_page'].includes(e.sourceType));
 const source=new URL(e.source);
 assert.equal(source.protocol,'https:');
 assert.equal(e.packageMatched,false);
 assert.equal(e.labelVerified,false);
 assert.equal(e.clinicalApproved,false);
 if(e.identity){
   assert.equal(e.sourceType,'manufacturer_product_page');
   assert.equal(e.identity.manufacturer,e.manufacturer);
   for(const k of fields)assert(typeof e.identity[k]==='string'&&e.identity[k].trim());
 }
 if(e.reportedAmounts){
   assert(Array.isArray(e.reportedAmounts)&&e.reportedAmounts.every(v=>typeof v==='string'&&v.trim()));
   assert(typeof e.amountBasis==='string'&&e.amountBasis.trim());
 }
 // A reported company is not evidence that the actual package photo matches.
 const selected=options.find(o=>o.key===e.key);
 if(selected){
   const observation=observations.entries.find(o=>o.key===e.key&&o.sha256===selected.sha256);
   assert(observation&&observation.decision==='eligible_reference_requires_pharmacist_physical_package_confirmation');
   assert.equal(observation.labelVerified,false);
   assert.equal(observation.clinicalApproved,false);
   assert.deepEqual(observation.identity,selected.identity);
 }
}

const byKey=new Map(published.map(x=>[x.productKey,x]));
const exact=new Set(options.map(x=>x.key));
const reviewByKey=new Map(identityReview.entries.map(e=>[e.key,e]));
const optionByKey=new Map(options.map(e=>[e.key,e]));
function reportedFields(c){
 const r=reviewByKey.get(c.key),o=optionByKey.get(c.key);
 return {...c.reportedIdentity,...(r?{manufacturer:r.manufacturer}:{}),...r?.identity,...o?.identity};
}

const rows=catalog.map(c=>{
 const p=byKey.get(c.key);
 const identity=reportedFields(c);
 const missing=fields.filter(k=>typeof identity[k]!=='string'||!identity[k].trim());
 const state=excluded.has(c.key)?'excluded':conflicts.has(c.key)||c.sourceStatus==='conflict'?'identity-conflict':
 exact.has(c.key)?'card-reference':!p?'missing-photo':p.visualKind==='reference_reconstruction'?'reconstruction':'visual-only';
 return {key:c.key,name:c.name,group:c.group,state,missingIdentity:missing,...(p&&!['excluded','identity-conflict'].includes(state)?{path:p.path,kind:p.visualKind,sha256:p.sha256}:{})};
});
const ids=new Set(rows.map(x=>x.key));
for(const p of published)if(!ids.has(p.productKey)){
 rows.push({key:p.productKey,name:p.name,group:p.category,state:excluded.has(p.productKey)?'excluded':conflicts.has(p.productKey)?'identity-conflict':exact.has(p.productKey)?'card-reference':p.visualKind==='reference_reconstruction'?'reconstruction':'visual-only',missingIdentity:exact.has(p.productKey)?[]:fields,...(!excluded.has(p.productKey)&&!conflicts.has(p.productKey)?{path:p.path,kind:p.visualKind,sha256:p.sha256}:{})});
}
const counts=Object.fromEntries(['card-reference','visual-only','reconstruction','missing-photo','identity-conflict','excluded'].map(s=>[s,rows.filter(r=>r.state===s).length]));
const inScope=rows.filter(r=>!['excluded','identity-conflict'].includes(r.state));
const identityProgress={inScope:inScope.length,completeReported:inScope.filter(r=>r.missingIdentity.length===0).length,
 incompleteReported:inScope.filter(r=>r.missingIdentity.length>0).length,
 missingByField:Object.fromEntries(fields.map(k=>[k,inScope.filter(r=>r.missingIdentity.includes(k)).length])),
 reviewedSourceReports:identityReview.entries.length};
const result={schemaVersion:1,scope:'coverage_not_clinical_approval',catalogCount:catalog.length,publishedCount:published.length,counts,identityProgress,rows};
assert.equal(new Set(rows.map(x=>x.key)).size,rows.length);
assert.equal(counts['card-reference'],options.length);
assert.equal(rows.filter(r=>r.path).length,published.length);
const path=fileURLToPath(new URL('../src/data/catalog-review/care-photo-coverage.json',import.meta.url));
const serialized=JSON.stringify(result,null,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,serialized);
else assert.equal(readFileSync(path,'utf8'),serialized,'Care photo coverage is stale; regenerate and review');
console.log(JSON.stringify({catalogCount:result.catalogCount,publishedCount:result.publishedCount,counts}));
