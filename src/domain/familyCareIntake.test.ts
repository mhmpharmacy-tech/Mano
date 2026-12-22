import test from 'node:test';
import assert from 'node:assert/strict';
import {comparePrintedLabRange as compare,familyCareRegistry as r,filterFamilyMarket,familyMarketRegistryValid} from './familyCareIntake.ts';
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

test('market filters and fail-closed identity/source registry',()=>{assert.equal(familyMarketRegistryValid(r),true);assert.ok(filterFamilyMarket('توسيـان'.replace('ـ',''),'cough','linked').some(p=>p.id==='tussiyan-kids-goldaru'));assert.equal(filterFamilyMarket('۱۲۰','medicine','all').length>0,true);assert.ok(filterFamilyMarket('','all','missing').every(p=>p.photoReference===null));const clone=()=>JSON.parse(JSON.stringify(r));let bad=clone();bad.products.push(bad.products[0]);assert.equal(familyMarketRegistryValid(bad),false);bad=clone();bad.products[0].clinicalApproval=true;assert.equal(familyMarketRegistryValid(bad),false);bad=clone();bad.products[0].source='http://example.org';assert.equal(familyMarketRegistryValid(bad),false);bad=clone();const linked=bad.products.find((p:typeof r.products[number])=>p.photoReference);bad.products[0].photoReference=linked.photoReference;assert.equal(familyMarketRegistryValid(bad),false);});

test('specific medicine families remain separate',()=>{assert.equal(filterFamilyMarket('','medicine','all','antibiotic').length,35);assert.equal(filterFamilyMarket('','medicine','all','antihistamine').length,22);assert.equal(filterFamilyMarket('','food','all','antibiotic').length,0);assert.equal(filterFamilyMarket('','medicine','all','gastrointestinal').length,31);assert.equal(filterFamilyMarket('','medicine','all','nasal').length,19);assert.equal(filterFamilyMarket('','medicine','all','oral_antifungal').length,3);});

test('saline concentration and route variants remain separate',()=>{const p=filterFamilyMarket('راینوپ','medicine','all','nasal');assert.equal(p.length,3);assert.equal(new Set(p.map(x=>x.source)).size,3);assert.ok(p.some(x=>x.name.includes('0.9%')));assert.ok(p.some(x=>x.name.includes('قطره')));});

test('new market groups are distinct review-only records',()=>{for(const [category,count] of [['appetite_growth',4],['colic_support',4],['teething',2],['oral_care',5]] as const){const p=filterFamilyMarket('',category,'all');assert.equal(p.length,count);assert.ok(p.every(x=>x.drugGroup===null&&x.clinicalApproval===null&&x.verifiedLabel===null));}assert.equal(filterFamilyMarket('','appetite_growth','linked').length,3);assert.equal(filterFamilyMarket('','colic_support','linked').length,3);assert.equal(filterFamilyMarket('آرژیتال','all','all').length,0);});

test('skin and special nutrition products are identity-only and separately grouped',()=>{for(const [category,count] of [['diaper_care',7],['skin_care',6],['baby_cleanser',12],['sun_care',8],['special_formula',20],['special_nutrition',2]] as const){const p=filterFamilyMarket('',category,'all');assert.equal(p.length,count);assert.ok(p.every(x=>x.drugGroup===null&&x.clinicalApproval===null&&x.verifiedLabel===null&&x.stock==='unknown'));}assert.equal(filterFamilyMarket('','diaper_care','linked').length,1);assert.deepEqual(filterFamilyMarket('','special_formula','linked').map(p=>p.id),['pre-nan-400']);});

test('printed lab boundaries preserve exact decimals, scripts and unit case', () => {
 assert.equal(compare('۹۰۰۷۱۹۹۲۵۴۷۴۰۹۹۳','0','9007199254740992','U/L',true,'U/L'),'above');
 assert.equal(compare('-0.20','-0.2','1','U/L',true,'U/L'),'within');
 assert.equal(compare('5','1','8','mg/L',true,'mg/dL'),null);
 assert.equal(compare('5','1','8','mU/L',true,'MU/L'),null);
});

test('respiratory market group is separate and remains review only',()=>{const p=filterFamilyMarket('','medicine','all','respiratory');assert.equal(p.length,46);assert.ok(p.every(x=>x.clinicalApproval===null&&x.verifiedLabel===null&&x.irc===null));assert.equal(filterFamilyMarket('','cough','all','respiratory').length,0);});

test('ophthalmic and otic source groups are distinct',()=>{for(const [group,count] of [['ophthalmic',14],['otic',5]] as const){const rows=filterFamilyMarket('','medicine','all',group);assert.equal(rows.length,count);assert.ok(rows.every(p=>p.clinicalApproval===null&&p.verifiedLabel===null&&p.irc===null));}});

test('dermatologic group is review-only and separate from cosmetic products',()=>{const rows=filterFamilyMarket('','medicine','all','dermatologic');assert.equal(rows.length,36);assert.ok(rows.every(p=>p.clinicalApproval===null&&p.verifiedLabel===null&&p.irc===null));assert.equal(filterFamilyMarket('','skin_care','all','dermatologic').length,0);});

test('antiparasitic and antiviral groups are separate and review-only',()=>{for(const [group,count] of [['antiparasitic',7],['antiviral',11]] as const){const rows=filterFamilyMarket('','medicine','all',group);assert.equal(rows.length,count);assert.ok(rows.every(p=>p.clinicalApproval===null&&p.verifiedLabel===null&&p.irc===null));}});

test('new formula stages and growing-up milks remain identity-only',()=>{
 assert.equal(filterFamilyMarket('','formula','all').length,8);
 assert.equal(filterFamilyMarket('','special_formula','all').length,20);
 const rows=filterFamilyMarket('تروویتال','all','all').filter(p=>/^truvital-[123]-400$/.test(p.id));
 assert.equal(rows.length,3);assert.equal(rows.find(p=>p.id==='truvital-3-400')?.category,'food');
 assert.ok(rows.every(p=>p.clinicalApproval===null&&p.verifiedLabel===null&&p.irc===null));
});

test('herbal cough candidates remain separate from conventional respiratory medicines',()=>{const rows=filterFamilyMarket('','cough','all');assert.equal(rows.length,21);assert.ok(rows.every(p=>p.drugGroup===null&&p.clinicalApproval===null&&p.verifiedLabel===null));});

test('manufacturer quantities retain their denominator and grain variants retain their own age and photo identity',async()=>{
 const {manufacturerEvidenceFor: facts}=await import('./familyCareIntake.ts');
 for(const p of r.products){
  const f=facts('family:'+p.id);
  if(!f)continue;
  assert.equal(f.status,'NEEDS_CLINICAL_REVIEW');
  assert.match(f.source,/^https:\/\//);assert.match(f.checkedOn,/^\d{4}-\d{2}-\d{2}$/);
  if(f.amounts.length){assert.deepEqual(f.basis,{value:1,unit:'mL'});assert.ok(f.amounts.every(a=>a.value>0&&['IU','mg','mL'].includes(a.unit)));}
 }
 assert.equal(facts('family:cerelac-wheat-date-milk')?.stageFromCompletedMonths,7);
 assert.equal(facts('family:cerelac-wheat-date-pieces')?.stageFromCompletedMonths,8);
 assert.equal(r.products.find(p=>p.id==='cerelac-wheat-date-milk')?.photoReference,null);
 assert.deepEqual(facts('family:bsk-klevikids-30')?.amounts.find(a=>a.ingredient==='DHA'),{ingredient:'DHA',value:40,unit:'mg'});
 assert.ok(!facts('family:bsk-klevikids-30')?.amounts.some(a=>a.ingredient==='EPA'));
 assert.equal(facts('family:bsk-dear-bear-d3-60')?.basis,null);
 assert.equal(facts('base:bsk-klevikids-30'),null);
});


test('Iran NAN AR is a separate non-approved specialty formula',()=>{const p=filterFamilyMarket('','special_formula','all').find(x=>x.id==='nan-ar-iran-370');assert.ok(p);assert.equal(p.reportedIdentity?.pack,'370 گرم');assert.equal(p.clinicalApproval,null);assert.equal(p.verifiedLabel,null);assert.equal(p.photoApproval,null);});

 test('Racip is a drug identity record, never a routine growth supplement',()=>{const p=filterFamilyMarket('','medicine','all','antihistamine').find(x=>x.id==='rasip-raha');assert.ok(p);assert.equal(p.reportedIdentity?.strength,'2 mg/5 mL');assert.equal(p.clinicalApproval,null);assert.equal(p.verifiedLabel,null);assert.ok(!filterFamilyMarket('','appetite_growth','all').some(x=>x.id==='rasip-raha'));});
