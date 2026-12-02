import test from 'node:test';
import assert from 'node:assert/strict';
import {comparePrintedLabRange as compare,familyCareRegistry as r} from './familyCareIntake.ts';
test('lab comparison is arithmetic only and requires explicit matching units/range',()=>{
 assert.equal(compare('۱۲٫۵','۱۰','۱۵','mg/dL',true),'within');
 assert.equal(compare('9','10','15','mg/dL',true),'below');
 assert.equal(compare('16','10','15','mg/dL',true),'above');
 for(const args of [['1','2','3','',true],['1','2','3','g',false],['1','3','2','g',true],['1e2','1','3','g',true],['NaN','1','3','g',true],['1','','3','g',true]] as const)assert.equal(compare(args[0],args[1],args[2],args[3],args[4]),null);
});
test('all additional market records remain review only',()=>{
 assert.equal(r.mode,'review_only');assert.equal(new Set(r.products.map(p=>p.id)).size,r.products.length);
 for(const p of r.products){assert.equal(p.clinicalApproval,null);assert.equal(p.irc,null);assert.equal(p.verifiedLabel,null);assert.equal(p.stock,'unknown');assert.equal(p.photoApproval,null);assert.ok(p.source.startsWith('https://'));}
});
