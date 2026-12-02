import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../data/clinical-rules/iran-product-evidence.json';
import {readProductEvidence,filterProductEvidence,buildProductCounselingWorksheet} from './iranProductEvidence.ts';
test('review-only ledger retains unknowns and conflict',()=>{
 const d=readProductEvidence();assert.ok(d);assert.equal(d.products.length,97);
 assert.equal(filterProductEvidence(d.products,'','RESEARCHED').length,51);
 assert.equal(filterProductEvidence(d.products,'irox-nappy-cream-20','conflict').length,1);
 assert.equal(filterProductEvidence(d.products,'','pending').length,46);
});
test('rejects promoted or malformed evidence',()=>{
 assert.equal(readProductEvidence({...ledger,mode:'published'}),null);
 assert.equal(readProductEvidence({...ledger,products:ledger.products.slice(1)}),null);
 for(const patch of [{stock:'available'},{photoRights:'cleared'},{clinicalApproval:'APPROVED'},{sources:['http://example.com']}]) {
  assert.equal(readProductEvidence({...ledger,products:ledger.products.map((p,i)=>i===0?{...p,...patch}:p)}),null);
 }
});

test('all product drafts retain unverified status and category-specific gaps',()=>{
 const d=readProductEvidence();assert.ok(d);
 for(const p of d.products){
  const w=buildProductCounselingWorksheet(p.id);assert.ok(w);
  assert.ok(w.includes(p.id)&&w.includes(p.nameFa));assert.match(w,/NEEDS_CLINICAL_REVIEW/);assert.match(w,/بازبین مستقل/);
  assert.ok(w.includes(p.categoryId==='infant_formula'?'نسبت آماده‌سازی':p.categoryId==='baby_care'?'محل مصرف':'واحد مصرف برچسب'));
 }
 assert.equal(buildProductCounselingWorksheet('missing'),null);
 assert.equal(buildProductCounselingWorksheet(d.products[0].id,{...ledger,mode:'published'}),null);
});
