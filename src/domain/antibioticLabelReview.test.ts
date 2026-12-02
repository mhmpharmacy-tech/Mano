import assert from 'node:assert/strict';
import test from 'node:test';
import {antibioticLabelRegistry,buildAntibioticLabelDraft,parseLabelPositive} from './antibioticLabelReview.ts';
test('four antibiotic groups have explicit separate ingredients and references',()=>{
 assert.equal(antibioticLabelRegistry.drugs.length,4);
 assert.equal(antibioticLabelRegistry.drugs.find(x=>x.id==='susp_co_amoxiclav')?.ingredients.length,2);
 for(const d of antibioticLabelRegistry.drugs)assert.ok(d.sources.length);
});
test('draft never infers diluent from final volume or accepts incomplete combination',()=>{
 const base={product:'synthetic test package',labelRef:'synthetic test label',strength1:'۱۲۵',basisMl:'۵',finalMl:'60',preparation:'synthetic',storage:'synthetic',discard:'synthetic',counseling:'synthetic'};
 const w=buildAntibioticLabelDraft('susp_amoxicillin',base,true);
 assert.match(w??'',/نامعلوم؛ از حجم نهایی استنباط نشود/);
 assert.match(w??'',/NEEDS_CLINICAL_REVIEW/);
 assert.equal(buildAntibioticLabelDraft('susp_amoxicillin',base,false),null);
 assert.equal(buildAntibioticLabelDraft('susp_co_amoxiclav',base,true),null);
 assert.ok(buildAntibioticLabelDraft('susp_co_amoxiclav',{...base,strength2:'31.25'},true));
 for(const v of ['0','-1','1 25','1e3','Infinity',''])assert.equal(parseLabelPositive(v),null);
 assert.equal(buildAntibioticLabelDraft('susp_amoxicillin',{...base,waterMl:'0'},true),null);
 assert.equal(buildAntibioticLabelDraft('susp_amoxicillin',{...base,strength2:'31.25'},true),null);
 assert.equal(buildAntibioticLabelDraft('missing',base,true),null);
});
