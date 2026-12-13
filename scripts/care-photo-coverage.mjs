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
const byKey=new Map(published.map(x=>[x.productKey,x]));
const exact=new Set(options.map(x=>x.key));
const rows=catalog.map(c=>{
 const p=byKey.get(c.key);
 const missing=exact.has(c.key)?[]:fields.filter(k=>typeof c.reportedIdentity?.[k]!=='string'||!c.reportedIdentity[k].trim());
 const state=excluded.has(c.key)?'excluded':conflicts.has(c.key)||c.sourceStatus==='conflict'?'identity-conflict':
 exact.has(c.key)?'card-reference':!p?'missing-photo':p.visualKind==='reference_reconstruction'?'reconstruction':'visual-only';
 return {key:c.key,name:c.name,group:c.group,state,missingIdentity:missing,...(p&&!['excluded','identity-conflict'].includes(state)?{path:p.path,kind:p.visualKind,sha256:p.sha256}:{})};
});
const ids=new Set(rows.map(x=>x.key));
for(const p of published)if(!ids.has(p.productKey)){
 rows.push({key:p.productKey,name:p.name,group:p.category,state:excluded.has(p.productKey)?'excluded':conflicts.has(p.productKey)?'identity-conflict':exact.has(p.productKey)?'card-reference':p.visualKind==='reference_reconstruction'?'reconstruction':'visual-only',missingIdentity:exact.has(p.productKey)?[]:fields,...(!excluded.has(p.productKey)&&!conflicts.has(p.productKey)?{path:p.path,kind:p.visualKind,sha256:p.sha256}:{})});
}
const counts=Object.fromEntries(['card-reference','visual-only','reconstruction','missing-photo','identity-conflict','excluded'].map(s=>[s,rows.filter(r=>r.state===s).length]));
const result={schemaVersion:1,scope:'coverage_not_clinical_approval',catalogCount:catalog.length,publishedCount:published.length,counts,rows};
assert.equal(new Set(rows.map(x=>x.key)).size,rows.length);
assert.equal(counts['card-reference'],options.length);
assert.equal(rows.filter(r=>r.path).length,published.length);
const path=fileURLToPath(new URL('../src/data/catalog-review/care-photo-coverage.json',import.meta.url));
const serialized=JSON.stringify(result,null,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path,serialized);
else assert.equal(readFileSync(path,'utf8'),serialized,'Care photo coverage is stale; regenerate and review');
console.log(JSON.stringify({catalogCount:result.catalogCount,publishedCount:result.publishedCount,counts}));
