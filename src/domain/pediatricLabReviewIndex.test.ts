import test from 'node:test';
import assert from 'node:assert/strict';
import index from '../data/clinical-rules/pediatric-lab-review-index.json';
import {comparePrintedLabRange} from './familyCareIntake.ts';

test('lab presets remain naming and unit examples only, not reference ranges',()=>{
 assert.equal(index.schemaVersion,1);
 assert.equal(index.mode,'lab_parameter_index_review_only');
 assert.equal(index.panels.length,5);
 const parameters=index.panels.flatMap(p=>p.parameters);
 assert.equal(parameters.length,15);
 assert.equal(new Set(parameters.map(p=>p.id)).size,15);
 assert.deepEqual(index.panels.filter(p=>!p.arithmeticAllowed).map(p=>p.id),['urinalysis','neonatal_bilirubin_tsh']);
 for(const p of parameters){
  assert.deepEqual(Object.keys(p).sort(),['codeEn','id','labelFa','reportedUnitExamples'].sort());
  assert.ok(p.reportedUnitExamples.length>0&&p.reportedUnitExamples.every(u=>typeof u==='string'&&u.trim().length>0));
 }
});

test('presets do not relax existing explicit printed range arithmetic requirements',()=>{
 assert.equal(comparePrintedLabRange('5','1','8','mg/L',false,'mg/L'),null);
 assert.equal(comparePrintedLabRange('5','1','8','mg/L',true,'mg/dL'),null);
 assert.equal(comparePrintedLabRange('5','','8','mg/L',true,'mg/L'),null);
 assert.equal(comparePrintedLabRange('5','1','','mg/L',true,'mg/L'),null);
 assert.equal(comparePrintedLabRange('5','1','8','',true,''),null);
 assert.equal(comparePrintedLabRange('5','1','8','mg/L',true,'mg/L'),'within');
});
