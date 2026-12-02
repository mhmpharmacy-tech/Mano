import test from 'node:test';
import assert from 'node:assert/strict';
import {ingredientReviewFor,ingredientReviewRegistry} from './ingredientClinicalReview.ts';
import {unifiedProductReview as data} from './unifiedProductReview.ts';
test('each registered link resolves exactly once to its matching review-only reference',()=>{
 const pairs=data.items.map(p=>[p,ingredientReviewFor(p)] as const).filter(([,r])=>r!==null);
 const registered=ingredientReviewRegistry.profiles.flatMap(r=>r.productKeys.map(key=>[key,r.id].join('/'))).sort();
 assert.deepEqual(pairs.map(([p,r])=>[p.key,r?.id].join('/')).sort(),registered);
 assert.equal(registered.length,301);
 assert.equal(ingredientReviewRegistry.profiles.length,118);
 for(const [p,r] of pairs){assert.ok(r);assert.equal(p.reportedIdentity?.active,r.active);assert.ok(r.forms.some(f=>f===p.reportedIdentity?.form));assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);assert.ok(r.source.startsWith('https://'));assert.equal(r.status,'NEEDS_CLINICAL_REVIEW');}
});
test('combined cold medicines and altered identity do not inherit a single ingredient draft',()=>{
 const p=data.items.find(p=>p.key==='family:tylofen-exir');assert.ok(p);assert.ok(ingredientReviewFor(p));
 assert.equal(ingredientReviewFor({...p,reportedIdentity:{...p.reportedIdentity!,active:'استامینوفن + گایافنزین'}}),null);
 assert.equal(ingredientReviewFor({...p,reportedIdentity:{...p.reportedIdentity!,form:'شیاف'}}),null);
 const combo=data.items.find(p=>p.key==='family:stadin-g-raha-200');assert.ok(combo);assert.equal(ingredientReviewFor(combo)?.id,'acetaminophen-guaifenesin-phenylephrine');
 assert.equal(ingredientReviewFor({...combo,reportedIdentity:p.reportedIdentity}),null);
});

test('montelukast and famotidine draft references preserve important safety warnings',()=>{
 const get=(key:string)=>{const p=data.items.find(p=>p.key===key);assert.ok(p);return ingredientReviewFor(p);};
 const m=get('family:actolukast-4-gran');assert.ok(m);assert.ok(m.warnings.some(w=>w.includes('Boxed Warning')));assert.equal(m.dose,null);
 assert.equal(get('family:actolukast-5-chew')?.id,m.id);
 const f=get('family:famotidine-shayegan');assert.ok(f);assert.ok(f.warnings.some(w=>w.includes('QT')));assert.equal(f.dose,null);
 const c=get('family:cetirizine-amin');assert.ok(c);assert.ok(c.warnings.some(w=>w.includes('خواب‌آلودگی')));
 assert.equal(get('family:dezokid-alhavi-120')?.id,'desloratadine-oral');
});


test('new brands and newly sourced ingredient references remain review only',()=>{
 const pairs={"lactulose-kimazi-120":"lactulose-syrup","neotadine-abidi-120":"desloratadine-oral","cetirizine-abidi-60":"cetirizine-oral","nystatin-kimazi":"nystatin-oral-powder"};
 for(const [id,profile] of Object.entries(pairs)){
  const p=data.items.find(p=>p.key==='family:'+id);
  if(!p)throw new Error('Missing product: '+id);
  const r=ingredientReviewFor(p);
  assert.equal(r?.id,profile);
  assert.equal(r?.dose,null);
  assert.equal(r?.clinicalApproved,false);
 }
 for(const [id,profile] of Object.entries({'sinatears-sina-10':'polyvinyl-alcohol-ophthalmic','phenolglycerin-kimiagar-10':'phenol-glycerin-otic-review','phenolglycerin-hannan-10':'phenol-glycerin-otic-review'})){
  const p=data.items.find(p=>p.key==='family:'+id);
  if(!p)throw new Error('Missing product: '+id);
  const r=ingredientReviewFor(p);
  assert.equal(r?.id,profile);
  assert.equal(r?.dose,null);
  assert.equal(r?.clinicalApproved,false);
 }
});


test('priority pediatric safety references remain non-executable and preserve new restrictions',()=>{
 for(const [id,fragment] of [['family:tylofen-exir','زیر دو سال'],['family:adwikid-alhavi','زیر شش ماه'],['family:metoclopramide-daroupakhsh-15','4 mg/mL'],['family:domperidone-sinapishgam-120','فئوکروموسیتوم']]){
  const p=data.items.find(p=>p.key===id);
  if(!p)throw new Error('Missing product: '+id);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error('Missing review: '+id);
  assert.ok(r.warnings.some(w=>w.includes(fragment)));
  assert.equal(r.dose,null);
  assert.equal(r.clinicalApproved,false);
 }
});


test('allergy and cough age limits remain indication specific and review only',()=>{
 for(const [key,fragment] of [['family:cetirizine-amin','زیر ۶ ماه'],['family:dezokid-alhavi-120','رینیت فصلی'],['family:kidofast-alhavi-120','جدول OTC'],['family:dextromethorphan-exir-60','زیر ۴ سال']]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.some(w=>w.includes(fragment)),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);
 }
});


test('antibiotic reference review preserves indication and formulation boundaries',()=>{
 for(const [key,fragment] of [["family:amoxicillin-kowsar","فارنژیت ویروسی"],["family:clavicillin-kowsar","جزء آموکسی‌سیلین"],["family:loprax-exir","200 mg/5 mL"],["family:cephalexin-dana-125","حساسیت فوری"],["family:zimexir-exir","نباید ادغام شوند"],["family:metronidazole-emad","آمیبیاز"]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.some(w=>w.includes(fragment)),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('GI and antiviral reference boundaries remain review only',()=>{
 for(const [key,warning] of [["family:ondansetron-exir","راهنمای CPS برای گاستروانتریت حاد در اورژانس: از ۶ ماهگی، کم‌آبی خفیف تا متوسط یا شکست ORS، یک نوبت؛ در اسهال متوسط تا شدید غالب، مصرف روتین توصیه نمی‌شود. رژیم خارج بیمارستان یا تکرار خودکار دوز از این مرجع استنباط نشود."],["family:famotidine-shayegan","برچسب آمریکا برای GERD در زیر ۳ ماه و ۳ تا کمتر از ۱۲ ماه فاصله مصرف متفاوت دارد. دوز ایمن و مؤثر در کودکان مبتلا به اختلال کلیوی تثبیت نشده است؛ جدول بزرگسالان استفاده نشود."],["family:asflu-dorna-75","در CDC، درمان و پیشگیری آنفلوانزا فاصله و مدت متفاوت دارند؛ دوز شیرخوار نارس براساس سن پس از قاعدگی نیازمند مرجع جداگانه است. پیشگیری زیر ۳ ماه جز وضعیت بحرانی توصیه نمی‌شود."],["family:oseltamivir-mahhakim-60","در CDC، درمان و پیشگیری آنفلوانزا فاصله و مدت متفاوت دارند؛ دوز شیرخوار نارس براساس سن پس از قاعدگی نیازمند مرجع جداگانه است. پیشگیری زیر ۳ ماه جز وضعیت بحرانی توصیه نمی‌شود."],["family:lactulose-exir","اثر ملین فوری نیست؛ در صورت عدم بهبود پس از ۲ تا ۳ روز با پزشک مشورت شود. افزایش دوز خودکار در سامانه مجاز نیست."],["family:nystat-jaber","دوره تجویزشده کامل شود؛ بهبود علائم به تنهایی معیار قطع نیست. دستور بازسازی پودر، غلظت پس از بازسازی و محل مصرف باید از برچسب همان فرآورده تأیید شود."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.some(w=>w===warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});
