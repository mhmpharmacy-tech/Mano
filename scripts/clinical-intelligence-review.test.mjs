import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildReviewPackets,renderWorkbench} from './clinical-intelligence-review.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const catalog=read('src/data/clinical-rules/unified-product-review.json');
const scope=read('src/data/clinical-rules/owner-catalog-scope-v71.json');
const dir='docs/review/clinical-intelligence-20261217/';
const names=['formula-evidence-batch-01.json','supplement-evidence-batch-02.json','supplement-evidence-batch-02-completion.json','medicine-evidence-batch-03.json','medicine-evidence-batch-03-completion.json','remaining-evidence-batch-04.json'];
const batches=names.map(n=>read(dir+n));
const altered=mutate=>{const b=structuredClone(batches);mutate(b);return b};
test('exact active catalog coverage and nonempty evidence',()=>{
 const p=buildReviewPackets(catalog,scope,batches);
 const expected=catalog.items.filter(x=>!scope.excludedKeys.includes(x.key)).map(x=>x.key).sort();
 assert.deepEqual(p.map(x=>x.key).sort(),expected);
 assert.ok(p.every(x=>x.reviewOnly===true&&x.claims.length&&x.sources.length));
});
test('reject unsafe approval, label, publication or dosing',()=>{
 for(const flag of ['clinicalApproved','labelVerified','publishAllowed','doseCalculationEligible']){
  assert.throws(()=>buildReviewPackets(catalog,scope,altered(b=>b[0].rows[0][flag]=true)),/unsafe review flags/);
 }
});
test('reject missing and unexpected duplicate product keys',()=>{
 assert.throws(()=>buildReviewPackets(catalog,scope,altered(b=>b[0].rows.shift())),/coverage mismatch/);
 assert.throws(()=>buildReviewPackets(catalog,scope,altered(b=>b[0].rows.push(b[0].rows[0]))),/unexpected duplicate/);
});
test('reject excluded or unknown product',()=>{
 assert.throws(()=>buildReviewPackets(catalog,scope,altered(b=>b[0].rows[0].key='base:unknown')),/inactive key/);
});
test('reject insecure and credentialed URLs',()=>{
 for(const u of ['javascript:alert(1)','http://example.org','https://user:secret@example.org/']){
  assert.throws(()=>buildReviewPackets(catalog,scope,altered(b=>b[0].sourceRegister.CMA.url=u)),/invalid source registry/);
 }
});
test('reject unresolved source or class',()=>{
 assert.throws(()=>buildReviewPackets(catalog,scope,altered(b=>b[0].rows[0].sourceIds.push('unknown'))),/unresolved source/);
 assert.throws(()=>buildReviewPackets(catalog,scope,altered(b=>b[1].rows[0].claimClassIds.push('unknown'))),/missing claim/);
});
test('render escapes catalog names and contains offline review warning',()=>{
 const h=renderWorkbench([{key:'test',name:'<img src=x onerror=alert(1)>',group:'test',claims:[],notes:[],sources:[]}]);
 assert.ok(h.includes('&lt;img'));assert.ok(!h.includes('<img src=x'));assert.ok(h.includes('انتشار عمومی ممنوع'));
});
test('owner-excluded frozen rows never enter review packets',()=>{
 const packets=buildReviewPackets(catalog,scope,batches);
 assert.ok(packets.every(p=>!scope.excludedKeys.includes(p.key)));
 const excluded=catalog.items.find(p=>scope.excludedKeys.includes(p.key));
 assert.ok(excluded);
 assert.throws(()=>buildReviewPackets(catalog,scope,altered(b=>{b[0].rows.push({...b[0].rows[0],key:excluded.key,clinicalApproved:true})})),/unsafe review flags/);
});
