import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAtlasRespiratoryCounseling} from './atlasRespiratoryCounseling.ts';
test('21 respiratory records have unique exact-key education and urgent warnings',()=>{
 const keys=["family:pelargin-kids","family:pediabest-cough","family:zingavish-artiman","family:tussiyan-kids-goldaru","family:bronchotidi-toliddaru","family:pelargin-drops","family:asmavit-vitabiotics","family:bb-cold-goldaru","family:ivoramy-kids-ahura","family:pedi-cough-dineh","family:respovit-vitane","family:behestan-prospan-cherry-100","family:behestan-prospan-menthol-100","family:aras-co-night-60","family:artiman-thyme-120","family:sina-icough-kids-60","family:dineh-avipact-120","family:peliom-behshad","family:peliom-plus-behshad-120","family:thymex-irandarouk","family:thymex-plus-irandarouk-140"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasRespiratoryCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(!questions.has(g.question),key);questions.add(g.question);assert.match(g.warning,/ارزیابی فوری/);assert.match(g.limitation,/نه تأیید/);}
 const get=(key:string)=>buildAtlasRespiratoryCounseling(key)!;
 assert.match(get('family:pelargin-kids').answer,/زیر یک سال ممنوع/);
 assert.match(get('family:bb-cold-goldaru').answer,/نباید بلعیده شود/);
 assert.match(get('family:thymex-plus-irandarouk-140').answer,/متعارض/);
 assert.match(get('family:asmavit-vitabiotics').answer,/جایگزین درمان آسم نیست/);
 assert.equal(buildAtlasRespiratoryCounseling('family:rasip-raha'),null);
 assert.equal(buildAtlasRespiratoryCounseling('unknown'),null);
});
test('product detail connects respiratory education and visible urgent warning',()=>{
 const src=readFileSync(new URL('../components/AtlasProductDetail.tsx',import.meta.url),'utf8');
 assert.match(src,/buildAtlasRespiratoryCounseling\(productKey\)/);
 assert.match(src,/data-testid="atlas-respiratory-counseling"/);
 assert.ok(src.indexOf('{respiratory.warning}')>=0&&src.indexOf('{respiratory.warning}')<src.indexOf('{respiratory.question}'));
});
