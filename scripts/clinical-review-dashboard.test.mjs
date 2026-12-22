import test from 'node:test';
import assert from 'node:assert/strict';
import {joinDashboard,renderDashboard,loadDashboard} from './clinical-review-dashboard.mjs';
const mode='internal_review_only_nonruntime';
const fixture=()=>{
 const p={key:'a',name:'<img src=x onerror=alert(1)>',group:'medicine',reviewOnly:true,claims:[{text:'draft',faq:[]}],notes:[],sources:[{url:'https://example.org'}]};
 const row={key:'a',labelVerified:false,clinicalApproved:false,publishAllowed:false,dose:null};
 return [[p],{mode,products:[{key:'a',reviewOnly:true,addenda:[{file:'a.json',rowIndex:0,key:'a'}]}],quarantine:[]},{mode,rows:[],quarantined:[]},{mode,rows:[]},[{file:'a.json',doc:{rows:[row]}}]];
};
test('real catalog joins exactly and keeps grades independent',()=>{
 const d=loadDashboard();
 assert.ok(d.counts.products>0);
 assert.equal(new Set(d.products.map(p=>p.key)).size,d.counts.products);
 assert.equal(d.counts.addenda,d.products.reduce((n,p)=>n+p.addenda.length,0));
 assert.ok(d.products.every(p=>p.reviewOnly&&p.claims.length));
 assert.ok(d.claims.every(c=>c.independentGrade===null&&!c.publishAllowed));
 const h=renderDashboard(d);
 assert.ok(h.includes('فقط خواندنی'));
 assert.ok(h.includes('Content-Security-Policy'));
 assert.equal((h.match(/data-kind="product"/g)||[]).length,d.counts.products);
 assert.equal((h.match(/data-kind="claim"/g)||[]).length,d.counts.claims);
});
test('reject mismatched key, unsafe publication and dose',()=>{
 for(const patch of [{key:'wrong'},{publishAllowed:true},{clinicalApproved:true},{labelVerified:true},{dose:1}]){
  const f=fixture();Object.assign(f[4][0].doc.rows[0],patch);
  assert.throws(()=>joinDashboard(...f),/unsafe pointer/);
 }
});
test('reject incomplete scope, unsafe mode and independent grading',()=>{
 let f=fixture();f[1].products=[];assert.throws(()=>joinDashboard(...f),/scope mismatch/);
 f=fixture();f[2].mode='public';assert.throws(()=>joinDashboard(...f),/unsafe mode/);
 f=fixture();f[3].rows=[{reviewOnly:true,independentGrade:'high',clinicalApproved:false,publishAllowed:false,doseCalculationEligible:false}];
 assert.throws(()=>joinDashboard(...f),/unsafe grading/);
});
test('escape untrusted labels and avoid unsafe hyperlinks',()=>{
 const f=fixture();f[0][0].sources.push({url:'javascript:alert(1)'});
 const h=renderDashboard(joinDashboard(...f));
 assert.ok(h.includes('&lt;img'));assert.ok(!h.includes('<img src=x'));
 assert.ok(!h.includes('href="javascript:'));
});
