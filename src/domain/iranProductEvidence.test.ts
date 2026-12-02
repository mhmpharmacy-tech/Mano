import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../data/clinical-rules/iran-product-evidence.json';
import {readProductEvidence,filterProductEvidence} from './iranProductEvidence.ts';
test('review-only ledger retains unknowns and conflict',()=>{
 const d=readProductEvidence();assert.ok(d);assert.equal(d.products.length,97);
 assert.equal(filterProductEvidence(d.products,'','RESEARCHED').length,4);
 assert.equal(filterProductEvidence(d.products,'irox-nappy-cream-20','conflict').length,1);
 assert.equal(filterProductEvidence(d.products,'','pending').length,93);
});
test('rejects promoted or malformed evidence',()=>{
 assert.equal(readProductEvidence({...ledger,mode:'published'}),null);
 assert.equal(readProductEvidence({...ledger,products:ledger.products.slice(1)}),null);
 for(const patch of [{stock:'available'},{photoRights:'cleared'},{clinicalApproval:'APPROVED'},{sources:['http://example.com']}]) {
  assert.equal(readProductEvidence({...ledger,products:ledger.products.map((p,i)=>i===0?{...p,...patch}:p)}),null);
 }
});
