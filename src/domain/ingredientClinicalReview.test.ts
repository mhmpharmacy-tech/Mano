import test from 'node:test';
import assert from 'node:assert/strict';
import {ingredientReviewFor,ingredientReviewRegistry} from './ingredientClinicalReview.ts';
import {unifiedProductReview as data} from './unifiedProductReview.ts';
test('ingredient drafts link only to 31 matching single-ingredient oral records',()=>{
 const pairs=data.items.map(p=>[p,ingredientReviewFor(p)] as const).filter(([,r])=>r!==null);
 assert.equal(pairs.length,31);
 assert.equal(ingredientReviewRegistry.profiles.length,8);
 for(const [p,r] of pairs){assert.ok(r);assert.equal(p.reportedIdentity?.active,r.active);assert.ok(r.forms.some(f=>f===p.reportedIdentity?.form));assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);assert.ok(r.source.startsWith('https://'));assert.equal(r.status,'NEEDS_CLINICAL_REVIEW');}
});
test('combined cold medicines and altered identity do not inherit a single ingredient draft',()=>{
 const p=data.items.find(p=>p.key==='family:tylofen-exir');assert.ok(p);assert.ok(ingredientReviewFor(p));
 assert.equal(ingredientReviewFor({...p,reportedIdentity:{...p.reportedIdentity!,active:'استامینوفن + گایافنزین'}}),null);
 assert.equal(ingredientReviewFor({...p,reportedIdentity:{...p.reportedIdentity!,form:'شیاف'}}),null);
 const combo=data.items.find(p=>p.key==='family:stadin-g-raha-200');assert.ok(combo);assert.equal(ingredientReviewFor(combo),null);
});

test('montelukast and famotidine draft references preserve important safety warnings',()=>{
 const get=(key:string)=>{const p=data.items.find(p=>p.key===key);assert.ok(p);return ingredientReviewFor(p);};
 const m=get('family:actolukast-4-gran');assert.ok(m);assert.ok(m.warnings.some(w=>w.includes('Boxed Warning')));assert.equal(m.dose,null);
 assert.equal(get('family:actolukast-5-chew')?.id,m.id);
 const f=get('family:famotidine-shayegan');assert.ok(f);assert.ok(f.warnings.some(w=>w.includes('QT')));assert.equal(f.dose,null);
 const c=get('family:cetirizine-amin');assert.ok(c);assert.ok(c.warnings.some(w=>w.includes('خواب‌آلودگی')));
 assert.equal(get('family:dezokid-alhavi-120')?.id,'desloratadine-oral');
});
