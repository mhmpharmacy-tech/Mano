import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../data/clinical-rules/iran-product-evidence.json';
import {baseReportedIdentity,readProductEvidence,filterProductEvidence,buildProductCounselingWorksheet} from './iranProductEvidence.ts';
test('review-only ledger retains unknowns and conflict',()=>{
 const d=readProductEvidence();assert.ok(d);assert.equal(d.products.length,97);
 assert.equal(filterProductEvidence(d.products,'','RESEARCHED').length,97);
 assert.equal(filterProductEvidence(d.products,'irox-nappy-cream-20','conflict').length,1);
 assert.equal(filterProductEvidence(d.products,'','pending').length,0);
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

test('legacy identity requires exact same-row manufacturer evidence and stays unverified',()=>{
 const row=ledger.products.find(p=>p.id==='bsk-liposofer');assert.ok(row);
 const result=baseReportedIdentity(row);assert.equal(result.valid,true);
 assert.equal(result.identity?.active,'آهن لیپوزومال');assert.equal(result.identity?.strength,null);
 const clone=()=>JSON.parse(JSON.stringify(row));
 const patches=[
  {...clone(),reportedIdentityEvidence:{...clone().reportedIdentityEvidence,source:'https://example.org/other'}},
  {...clone(),status:'conflict'},
  {...clone(),reportedIdentityEvidence:{...clone().reportedIdentityEvidence,status:'APPROVED'}},
  {...clone(),reportedIdentityEvidence:{...clone().reportedIdentityEvidence,identity:{...clone().reportedIdentityEvidence.identity,form:null}}},
  {...clone(),reportedIdentityEvidence:{...clone().reportedIdentityEvidence,identity:{...clone().reportedIdentityEvidence.identity,dose:1}}}
 ];
 for(const bad of patches){assert.equal(baseReportedIdentity(bad).valid,false);assert.equal(readProductEvidence({...ledger,products:ledger.products.map((p): unknown => p.id===row.id ? bad : p)}),null);}
 const absent=clone();delete absent.reportedIdentityEvidence;
 assert.deepEqual(baseReportedIdentity(absent),{valid:true,identity:null});
});
