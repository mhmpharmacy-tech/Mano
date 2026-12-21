import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAtlasBabyCareCounseling} from './atlasBabyCareCounseling.ts';
test('23 baby care records have unique identity-bound educational FAQ and safety boundaries',()=>{
 const keys=["family:colicez-vitane","family:gripe-mixture-nurse-harveyse","family:dentikid-barij","family:adt-baby-vanilla","family:vione-bubblegum-60","family:misswake-kitty-50","family:misswake-labubu-50","family:matilda-atopic-cleanser","family:matilda-gentle-shampoo","family:babyline-hair-body-shampoo","family:firooz-soap-aloe","family:firooz-shampoo-tropical","family:firooz-soap-blueberry","family:lovesea-kids-hairbody-pink-300","family:stemcell-kids-hairbody-250","family:elvina-baby-hairbody-250","family:seagull-babyfirst-shampoo-250g","family:adra-baby-gel-250","family:medipain-baby-syndet-100","family:bsk-colief-30","family:pediabest-colic-mint-30","family:irox-kids-dental-strawberry","family:irox-kids-dental-banana"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasBabyCareCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(!questions.has(g.question),key);questions.add(g.question);assert.ok(g.warning);assert.match(g.limitation,/نه تأیید/);}
 const get=(key:string)=>buildAtlasBabyCareCounseling(key)!;
 assert.match(get('family:colicez-vitane').answer,/اثبات درمان کولیک/);
 assert.match(get('family:adt-baby-vanilla').answer,/متعارض/);
 assert.match(get('family:dentikid-barij').warning,/تب/);
 assert.match(get('family:misswake-labubu-50').answer,/حساسیت/);
 assert.match(get('family:irox-kids-dental-strawberry').answer,/ژل مسواک/);
 assert.match(get('family:bsk-colief-30').answer,/متفاوت/);
 assert.equal(buildAtlasBabyCareCounseling('family:rasip-raha'),null);
 assert.equal(buildAtlasBabyCareCounseling('unknown'),null);
});
test('detail renders baby care warning before FAQ',()=>{
 const src=readFileSync(new URL('../components/AtlasProductDetail.tsx',import.meta.url),'utf8');
 assert.match(src,/buildAtlasBabyCareCounseling\(productKey\)/);
 assert.match(src,/data-testid="atlas-baby-care-counseling"/);
 assert.ok(src.indexOf('{babyCare.warning}')>=0&&src.indexOf('{babyCare.warning}')<src.indexOf('{babyCare.question}'));
});
