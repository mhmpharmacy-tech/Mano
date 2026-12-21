import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAtlasDermatologyCounseling} from './atlasDermatologyCounseling.ts';
test('33 dermatology records have unique exact-key FAQ and safety boundaries',()=>{
 const keys=["base:irox-nappy-cream-10","base:irox-nappy-cream-20","base:firooz-nappy-cream-calendula","base:mustela-vitamin-barrier-123","base:sudocrem-125g","base:irox-sweet-sleep-hair-body","base:irox-sweet-sleep-shampoo","base:irox-baby-body-lotion","base:firooz-baby-lotion","base:firooz-baby-moisturizing-cream","base:seagull-kids-sunscreen-spf30","base:seagull-kids-sunscreen-spray-spf50","family:firooz-zinc-10-50","family:ardene-nappy","family:proderma-cicavest","family:seagull-babyfirst-nappy","family:matilda-nappy-3in1","family:eczacin-atopy-control-50","family:matilda-atopic-200","family:matilda-cradle-cap-50","family:my-kids-roll-spf50plus","family:matilda-kids-roll-spf50plus","family:hydroderm-kids-spf30","family:sunsafe-kids-spf30","family:hydroderm-diaper-75","family:seagull-babyfirst-nappy-lotion-125","family:seagull-babyfirst-moisture-100","family:seagull-babyfirst-urea-6-100","family:seagull-babyfirst-moisture-lotion-200","family:ardene-solaris-newgen-kids-100","family:hydroderm-baby-sun-spray-100","family:babyskin-kids-sun-35-50","family:elvina-kids-sun-spray-150"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasDermatologyCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(!questions.has(g.question),key);questions.add(g.question);assert.match(g.warning,/ارزیابی پزشکی/);assert.match(g.limitation,/نه تأیید/);}
 const get=(key:string)=>buildAtlasDermatologyCounseling(key)!;
 assert.match(get('base:irox-nappy-cream-20').answer,/لزوماً/);
 assert.match(get('base:mustela-vitamin-barrier-123').answer,/عفونت/);
 assert.match(get('family:hydroderm-baby-sun-spray-100').answer,/استنشاق/);
 assert.match(get('family:seagull-babyfirst-urea-6-100').answer,/سوزش/);
 assert.equal(buildAtlasDermatologyCounseling('family:rasip-raha'),null);
 assert.equal(buildAtlasDermatologyCounseling('unknown'),null);
});
test('product detail connects skin counseling and visible warning',()=>{
 const src=readFileSync(new URL('../components/AtlasProductDetail.tsx',import.meta.url),'utf8');
 assert.match(src,/buildAtlasDermatologyCounseling\(productKey\)/);
 assert.match(src,/data-testid="atlas-dermatology-counseling"/);
 assert.ok(src.indexOf('{dermatology.warning}')>=0&&src.indexOf('{dermatology.warning}')<src.indexOf('{dermatology.question}'));
});
