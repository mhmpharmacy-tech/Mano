import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fs from 'node:fs';
import path from 'node:path';
import { DOSAGE_FORM_ILLUSTRATIONS, resolveDosageFormIllustration } from './dosageFormIllustration.ts';
import { internationalClinicalDossiersRegistry as registry, internationalDossierFor, validateInternationalDossierRegistry } from './internationalClinicalDossiers.ts';
import { unifiedProductReview } from './unifiedProductReview.ts';
import { ingredientReviewFor } from './ingredientClinicalReview.ts';
import { catalogIdentityConflict, productStorageEvidence } from './catalogStorageBrandReview.ts';

test('84 pending keys have exactly one locked review-only dossier; 327 linked profiles are unchanged', () => {
  assert.equal(validateInternationalDossierRegistry(), true);
  const queue = JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json', import.meta.url), 'utf8')) as { counts: { pending: number }; items: { productKey: string }[] };
  const expected = queue.items.map(x => x.productKey).sort();
  const actual = registry.dossiers.flatMap(d => d.productKeys).sort();
  assert.equal(unifiedProductReview.items.length, 550);
  assert.equal(queue.counts.pending, 84);
  assert.equal(registry.dossiers.length, 34);
  assert.equal(new Set(actual).size, 84);
  assert.ok(registry.policy.includes(`${new Set(actual).size} pending product keys, ${registry.dossiers.length} draft dossiers.`));
  assert.deepEqual(actual, expected);
  assert.equal(unifiedProductReview.items.filter(p => ingredientReviewFor(p) !== null).length, 327);
  const pending = new Set(expected);
  for (const p of unifiedProductReview.items) {
    const dossier = internationalDossierFor(p);
    if (!pending.has(p.key)) { assert.equal(dossier, null, p.key); continue; }
    assert.equal(ingredientReviewFor(p), null, p.key);
    assert.ok(dossier, p.key);
    assert.equal(dossier.iranLabelVerified, false);
    assert.equal(dossier.clinicalApproved, false);
    assert.equal(dossier.doseCalculationEligible, false);
    assert.ok(dossier.sources.length >= 2);
    assert.ok(dossier.warningsFa.length >= 2);
  }
  assert.equal(unifiedProductReview.items.filter(p => internationalDossierFor(p)).length, 84);
});

test('tampering with approvals, URL, source count or exact key invalidates the complete registry', () => {
  const product = unifiedProductReview.items.find(p => p.key === 'base:eurhovital-ferrokids');
  assert.ok(product && internationalDossierFor(product));
  for (const key of ['iranLabelVerified', 'clinicalApproved', 'doseCalculationEligible']) {
    const tampered = structuredClone(registry) as unknown as { dossiers: Record<string, unknown>[] };
    tampered.dossiers[0][key] = true;
    assert.equal(validateInternationalDossierRegistry(tampered), false);
    assert.equal(internationalDossierFor(product, tampered), null);
  }
  const badUrl = structuredClone(registry);
  badUrl.dossiers[0].sources[0].url = 'https://user:pass@example.com/ref';
  assert.equal(validateInternationalDossierRegistry(badUrl), false);
  const duplicate = structuredClone(registry);
  duplicate.dossiers[1].productKeys.push(duplicate.dossiers[0].productKeys[0]);
  assert.equal(validateInternationalDossierRegistry(duplicate), false);
  const short = structuredClone(registry);
  short.dossiers[0].sources = short.dossiers[0].sources.slice(0,1);
  assert.equal(validateInternationalDossierRegistry(short), false);
  assert.equal(internationalDossierFor({ ...product, clinicalApproved: true }), null);
  assert.equal(internationalDossierFor({ ...product, labelVerified: true }), null);
});

test('all seven local identity conflicts remain unresolved and unapproved', () => {
  for (const key of ['family:arta-baby-synbiotic-30','family:bsk-kid3-fort-15','family:asmavit-vitabiotics','family:fefol-kids-immunity-120','family:vitabiotics-feroglobin-plus-liquid-200','base:intrapharm-fefol-kids','base:nan-al110']) {
    const conflict = catalogIdentityConflict(key);
    assert.ok(conflict, key);
    assert.equal(conflict.status, 'unresolved');
    assert.equal(conflict.clinicalApproved, false);
  }
});

test('draft views are restricted to internal builds and contain no dose activation', () => {
  const web = readFileSync(new URL('../components/UnifiedProductReviewDesk.tsx', import.meta.url), 'utf8');
  const native = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/UnifiedProductReviewDeskNative.kt', import.meta.url), 'utf8');
  assert.ok(web.includes("import.meta.env.VITE_MANO_CATALOG_REVIEW==='true'?internationalDossierFor(p):null"));
  assert.ok(native.includes('if(com.example.BuildConfig.CARE_REVIEW_BUILD)runCatching'));
  for (const source of [web,native]) {
    assert.ok(source.includes('این پیش‌نویس دستور مصرف، توصیه درمان یا مجوز محاسبه دوز نیست'));
    assert.ok(!source.includes('بدون نیاز به تأیید داروساز'));
  }
});

const ROOT = process.cwd();
test('all 5 dosage-form studio illustrations exist byte-identically on Web and Android and resolve cleanly', () => {
  const files = [
    'img_form_syrup_bottle.jpg',
    'img_form_oral_drops.jpg',
    'img_form_sachet_powder.jpg',
    'img_form_formula_tin.jpg',
    'img_form_skin_tube.jpg',
  ];

  for (const name of files) {
    const webPath = path.join(ROOT, 'public/assets/images/forms', name);
    const androidPath = path.join(ROOT, 'app/src/main/res/drawable', name);
    assert.ok(fs.existsSync(webPath), `Missing Web illustration: ${webPath}`);
    assert.ok(fs.existsSync(androidPath), `Missing Android drawable: ${androidPath}`);
    assert.deepEqual(fs.readFileSync(webPath), fs.readFileSync(androidPath), `Byte mismatch for ${name}`);
  }

  assert.equal(resolveDosageFormIllustration('infant_formula', 'شیر خشک نان AL 110').key, 'formula_tin');
  assert.equal(resolveDosageFormIllustration('skin_care', 'کرم سوختگی پای کودک').key, 'skin_tube');
  assert.equal(resolveDosageFormIllustration('probiotics', 'پودر ساشه کیدی‌لاکت').key, 'sachet_powder');
  assert.equal(resolveDosageFormIllustration('iron', 'قطره آهن لیپوزومال ففول کیدز').key, 'oral_drops');
  assert.equal(resolveDosageFormIllustration('cough', 'شربت آویشن و عسل کودک').key, 'syrup_bottle');
  assert.equal(DOSAGE_FORM_ILLUSTRATIONS.syrup_bottle.captionFa, 'تصویرسازی شکل دارویی · عکس واقعی بسته نیست');
});

test('original main identity conflict evidence remains available', () => {
 for (const [key, pattern] of [['base:intrapharm-fefol-kids', /۷ میلی‌گرم.*۱۴ میلی‌گرمی/], ['family:asmavit-vitabiotics', /آسم/], ['base:nan-al110', /CMPA|پروتئین شیر گاو/], ['family:arta-baby-synbiotic-30', /۱۲ سال/]] as const) {
  const conflict = catalogIdentityConflict(key);
  assert.ok(conflict, key);
  assert.match(conflict.reason, pattern);
  assert.ok(conflict.sources.length >= 2);
 }
});


test('WHO 2024 zinc guidance distinguishes historical dose, therapeutic UL and drug timing without activation',()=>{
 const z=registry.dossiers.find(d=>d.id==='pediatric_zinc_liquid');assert.ok(z);assert.equal(z.productKeys.length,7);assert.equal(z.iranLabelVerified,false);assert.equal(z.clinicalApproved,false);assert.equal(z.doseCalculationEligible,false);
 assert.ok(z.warningsFa.some(w=>w.includes('۵ mg/day')&&w.includes('قطعیت پایین')&&w.includes('ORS')));
 assert.ok(z.sources.some(s=>s.url==='https://www.who.int/publications/i/item/9789240103412'));
 assert.ok(z.warningsFa.some(w=>w.includes('UL')&&w.includes('درمان پزشکی')));
 assert.ok(z.interactionsFa.some(w=>w.includes('آنتی‌بیوتیک حداقل ۲ ساعت پیش از زینک')&&w.includes('۴ تا ۶ ساعت پس از')));
});


test('iron dossier distinguishes suspected poisoning, inflammation and formulation-specific AAP evidence',()=>{
 const d=registry.dossiers.find(x=>x.id==='pediatric_iron_drops_and_liposomal');assert.ok(d);assert.equal(d.productKeys.length,5);assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);
 assert.ok(d.warningsFa.some(w=>w.includes('مقدار نامشخص')&&w.includes('رفع موقت علائم')));
 assert.ok(d.warningsFa.some(w=>w.includes('فریتین طبیعی')&&w.includes('التهاب')));
 assert.ok(d.warningsFa.some(w=>w.includes('AAP')&&w.includes('فروس سولفات')&&w.includes('به لیپوزومال')&&w.includes('منتقل نشود')));
 assert.ok(d.sources.some(s=>s.url==='https://pubmed.ncbi.nlm.nih.gov/42324084/'));
});


test('vitamin AD review distinguishes early vitamin D from local combined products and preformed vitamin A UL',()=>{
 const d=registry.dossiers.find(x=>x.id==='pediatric_vitamin_ad_drops');assert.ok(d);assert.equal(d.productKeys.length,6);assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);
 assert.match(d.ageRestrictionFa,/روزهای نخست.*ایران/);
 assert.ok(d.warningsFa.some(w=>w.includes('۴۰۰ IU/day')&&w.includes('۱۰۰۰ IU/day')&&w.includes('۱۵۰۰ IU/day')));
 assert.ok(d.warningsFa.some(w=>w.includes('پیش‌ساخته')&&w.includes('۶۰۰ mcg RAE/day')&&w.includes('کاروتنوئید')));
 assert.ok(d.warningsFa.some(w=>w.includes('۳۲ اونس')&&w.includes('۲۸ اونس')&&w.includes('ایران')));
 assert.ok(d.warningsFa.some(w=>w.includes('WHO')&&w.includes('۱ تا ۵ ماه')&&w.includes('۶ تا ۵۹ ماه')));
});


test('melatonin dossier retains age, behavioral, formulation and long-term evidence boundaries',()=>{
 const d=registry.dossiers.find(x=>x.id==='pediatric_melatonin_and_sleep_aids');assert.ok(d);assert.equal(d.productKeys.length,5);assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);
 assert.match(d.ageRestrictionFa,/زیر ۲ سال.*نظارت تخصصی/);
 assert.ok(d.warningsFa.some(w=>w.includes('خط اول')&&w.includes('مداخلات رفتاری')));
 assert.ok(d.warningsFa.some(w=>w.includes('۲۰۲۶')&&w.includes('۰ تا ۶ سال')&&w.includes('تکامل معمول')));
 assert.ok(d.warningsFa.some(w=>w.includes('فرآورده گیاهی')&&w.includes('منتقل نشوند')));
 assert.ok(d.warningsFa.some(w=>w.includes('اختلال تنفس')&&w.includes('اورژانس')));
 assert.ok(d.sources.some(s=>s.url==='https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2843284'));
});


test('probiotic dossier distinguishes strain-specific evidence, competing guidelines and high-risk populations',()=>{
 const d=registry.dossiers.find(x=>x.id==='pediatric_probiotics_synbiotics');assert.ok(d);assert.equal(d.productKeys.length,10);assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);
 assert.match(d.ageRestrictionFa,/نوزاد نارس.*کاتتر ورید مرکزی/);
 assert.ok(d.warningsFa.some(w=>w.includes('ESPGHAN')&&w.includes('LGG')&&w.includes('Saccharomyces boulardii')));
 assert.ok(d.warningsFa.some(w=>w.includes('AGA')&&w.includes('توصیه ضعیف')&&w.includes('ORS')));
 assert.ok(d.warningsFa.some(w=>w.includes('کد سویه')&&w.includes('CFU')));
 assert.ok(d.interactionsFa.some(w=>w.includes('فاصله ساعتی ثابت')&&w.includes('اثبات نشده')));
 assert.ok(d.sources.some(s=>s.url==='https://pubmed.ncbi.nlm.nih.gov/36219218/'));
});


test('omega-3 evidence and storage are scoped to each exact liquid', () => {
  const cases = [
    ['base:eurhovital-omega3-zinc-kids', /۵۷۰.*۲۸۸.*۱۷۵/, /۳ ماه/],
    ['base:sanostol-omega3', /۲۰۰۰.*۶۰۰.*۱۰۰.*۵۰۰/, /یک ماه/],
    ['base:pediabest-omega3', /مقدار روغن ماهی.*مشخص نشد/, /۳۰ روز/],
    ['base:eternivit-omega3', /۷۰۰.*۳۶۰.*۲۴۰/, /مشخص نشده/],
  ] as const;
  for (const [key, composition, discard] of cases) {
    const product = unifiedProductReview.items.find(row => row.key === key);
    assert.ok(product, key);
    const dossier = internationalDossierFor(product);
    assert.ok(dossier, key);
    assert.deepEqual(dossier.productKeys, [key]);
    assert.match(dossier.scopeFa, composition);
    const storage = productStorageEvidence(key);
    assert.ok(storage, key);
    assert.match(storage.discard, discard);
  }
  assert.equal(catalogIdentityConflict('base:sanostol-omega3')?.status, 'unresolved');
});


test('cough review preserves botanical, pediatric age and Asmavit identity boundaries',()=>{
 const d=registry.dossiers.find(x=>x.id==='pediatric_cough_herbal_and_cold');assert.ok(d);assert.equal(d.productKeys.length,10);assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);
 assert.match(d.scopeFa,/آسماویت.*تعارض دسته‌بندی.*نه درمان سرفه یا آسم/);
 assert.ok(d.warningsFa.some(w=>w.includes('بازنگری دوم')&&w.includes('زیر ۳ سال')&&w.includes('مصرف سنتی')));
 assert.ok(d.warningsFa.some(w=>w.includes('آسماویت')&&w.includes('داروی نجات‌بخش')));
 assert.ok(d.interactionsFa.some(w=>w.includes('استامینوفن')&&w.includes('به معنی وجود این مواد')));
 assert.ok(d.sources.some(s=>s.url==='https://www.fda.gov/consumers/consumer-updates/should-you-give-kids-medicine-coughs-and-colds'));
 assert.equal(catalogIdentityConflict('family:asmavit-vitabiotics')?.clinicalApproved,false);
});


test('omega-3 and multivitamin evidence retains nutritional, formulation and anticoagulation boundaries',()=>{
 const os=registry.dossiers.filter(d=>d.id.startsWith('iran_omega3_'));const m=registry.dossiers.find(d=>d.id==='pediatric_multivitamin_general_zinc');assert.equal(os.length,4);assert.ok(m);assert.equal(m.productKeys.length,6);
 for(const d of [...os,m]){assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);}
 for(const o of os){assert.equal(o.productKeys.length,1);assert.ok(o.warningsFa.some(w=>w.includes('ALA')&&w.includes('EPA+DHA')&&w.includes('UL')));assert.ok(o.warningsFa.some(w=>w.includes('بزرگسالان')&&w.includes('EPA خالص')));assert.ok(o.sources.some(s=>s.url==='https://pubmed.ncbi.nlm.nih.gov/38742535/'));}
 assert.ok(m.warningsFa.some(w=>w.includes('پیش‌ساخته')&&w.includes('کاروتنوئید')));
 assert.ok(m.warningsFa.some(w=>w.includes('مقدار صفر فرض نشود')));
 assert.ok(m.interactionsFa.some(w=>w.includes('آنتاگونیست‌های ویتامین K')&&w.includes('تعمیم ندهید')));
});


test('PPI and oseltamivir dossiers preserve indication, neonatal and formulation boundaries',()=>{
 const p=registry.dossiers.find(d=>d.id==='pediatric_esomeprazole_enteric_granules');const o=registry.dossiers.find(d=>d.id==='pediatric_oseltamivir_iran_12mg_ml_review');assert.ok(p&&o);assert.equal(p.productKeys.length,2);assert.equal(o.productKeys.length,1);
 for(const d of [p,o]){assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);}
 assert.ok(p.warningsFa.some(w=>w.includes('شیرخوار سالم')&&w.includes('PPI یا H2RA توصیه نمی‌شود')));
 assert.ok(p.warningsFa.some(w=>w.includes('۶ هفته')&&w.includes('دستور مصرف کیموبلاک')));
 assert.match(o.ageRestrictionFa,/بدو تولد.*خارج از برچسب FDA.*۳ ماه/);
 assert.ok(o.warningsFa.some(w=>w.includes('رژیم پیشگیری نباید برای درمان')));
 assert.ok(o.warningsFa.some(w=>w.includes('۱۷ روز')&&w.includes('۱۰ روز')&&w.includes('منتقل نشوند')));
});


test('current EMA pelargonium monograph supersedes historical summary without approving local formulations',()=>{
 const ids=['pediatric_cough_herbal_and_cold','iran_peliom_pelargonium_review','iran_peliom_plus_pelargonium_ivy_review'];
 for(const id of ids){const d=registry.dossiers.find(x=>x.id===id);assert.ok(d);assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);assert.ok([d.ageRestrictionFa,...d.warningsFa].some(w=>w.includes('زیر ۳ سال')&&w.includes('۳ تا ۵ سال')&&w.includes('شکل مایع')));assert.ok(d.sources.some(s=>s.url.endsWith('radix-revision-2_en.pdf')));assert.ok(d.warningsFa.some(w=>w.includes('سمیت کبدی')&&w.includes('هپاتیت')));}
 const t=registry.dossiers.find(x=>x.id==='iran_thymex_plus_thyme_honey_review');assert.ok(t);assert.match(t.ageRestrictionFa,/زیر ۱۲ ماه/);assert.equal(t.doseCalculationEligible,false);
});


test('final ten supplement dossiers retain evidence boundaries and iron ingestion safety',()=>{
 const ids=["iran_liposofer_forte_review","iran_vivakids_multi_review","iran_folimax_folate_review","iran_irofix_drops_iron_d3_review","iran_irofix_syrup_review","iran_sam_health_colostrum_lysine_review","iran_fefol_kids_immunity_review","iran_vitaglobin_tonic_review","iran_feroglobin_liquid_b12_review","iran_feroglobin_liquid_plus_review"];
 const ds=ids.map(id=>registry.dossiers.find(d=>d.id===id));for(const d of ds){assert.ok(d);assert.equal(d.productKeys.length,1);assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);}
 for(const i of [0,3,4,6,7,8,9])assert.ok(ds[i]?.warningsFa.some(w=>w.includes('مقدار نامشخص')&&w.includes('رفع موقت علائم')));
 assert.ok(ds[2]?.warningsFa.some(w=>w.includes('۳۰۰ mcg/day')&&w.includes('DFE')));
 assert.ok(ds[4]?.scopeFa.includes('۲۰ mg در ۵ mL'));assert.ok(ds[4]?.scopeFa.includes('غلظت فعال'));
 assert.ok(ds[6]?.warningsFa.some(w=>w.includes('بدون طعم')&&w.includes('توت‌فرنگی')&&w.includes('دوزینگ منتقل نشود')));
 assert.ok(ds[7]?.scopeFa.includes('آهن ۱۰ mg'));assert.ok(ds[9]?.warningsFa.some(w=>w.includes('برای کودکان نامناسب')));
});

test('Fefol strawberry storage does not propagate to drops or resolve the formula conflict', () => {
  const key = 'family:fefol-kids-immunity-120';
  const storage = productStorageEvidence(key);
  assert.ok(storage);
  assert.match(storage.before, /۲۵ درجه/);
  assert.match(storage.after, /توت‌فرنگی.*۱۲۰ میلی‌لیتر.*یخچال/);
  assert.match(storage.discard, /۳۰ روز/);
  assert.match(storage.after, /سایر طعم‌ها/);
  assert.ok(storage.sources.includes('https://ofoghdarou.com/_m/a6b41bdb9f5e2c53.webp'));
  const drops = productStorageEvidence('base:intrapharm-fefol-kids');
  assert.ok(drops);
  assert.match(drops.discard, /۱۵ روز/);
  assert.notEqual(drops.discard, storage.discard);
  assert.equal(catalogIdentityConflict(key)?.status, 'unresolved');
  assert.equal(catalogIdentityConflict(key)?.clinicalApproved, false);
});

test('manufacturer evidence does not promote unmatched Fefol or Irofix strengths to usable doses', () => {
  const keys = [
    'family:fefol-kids-immunity-120',
    'family:dayonix-irofix-drops-30',
    'family:dayonix-irofix-syrup-150',
  ];
  for (const key of keys) {
    const product = unifiedProductReview.items.find(p => p.key === key);
    assert.ok(product);
    assert.equal(product.reportedIdentity?.strength, null);
    const dossier = internationalDossierFor(product);
    assert.ok(dossier);
    assert.equal(dossier.iranLabelVerified, false);
    assert.equal(dossier.clinicalApproved, false);
    assert.equal(dossier.doseCalculationEligible, false);
  }
  const drops = registry.dossiers.find(d => d.id === 'iran_irofix_drops_iron_d3_review');
  const syrup = registry.dossiers.find(d => d.id === 'iran_irofix_syrup_review');
  assert.ok(drops && syrup);
  assert.match(drops.scopeFa, /۷ mg.*۲٫۵ mcg.*۱۰۰ IU.*هر mL/);
  assert.match(syrup.scopeFa, /۲۰ mg در ۵ mL.*۳ mg در ۵ mL.*۲٫۵ mcg در ۵ mL/);
  assert.match(drops.classNameFa, /میکروکپسوله/);
  assert.ok(drops.warningsFa.some(w => w.includes('لیپوزومال') && w.includes('معادل')));
  assert.match(productStorageEvidence(keys[1])?.after ?? '', /یخچال/);
  assert.match(productStorageEvidence(keys[2])?.after ?? '', /تعارض/);
});


test('Irofix Forte stays a separate non-executable 15 mg/mL reference',()=>{
 const p=unifiedProductReview.items.find(x=>x.key==='family:dayonix-irofix-forte-drops-30');assert.ok(p);assert.equal(p.reportedIdentity?.strength,'15 mg / 1 mL');assert.equal(p.photoApproved,false);assert.equal(ingredientReviewFor(p),null);const d=internationalDossierFor(p);assert.ok(d);assert.deepEqual(d.productKeys,['family:dayonix-irofix-forte-drops-30']);assert.match(d.scopeFa,/۱۵ mg.*۱ mL/);assert.equal(d.doseCalculationEligible,false);assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.match(productStorageEvidence(p.key)?.after??'',/تأیید نشده/);
 const conflict=catalogIdentityConflict(p.key);assert.ok(conflict);assert.equal(conflict.status,'unresolved');assert.equal(conflict.clinicalApproved,false);assert.match(conflict.reason,/ویتامین D.*توت‌فرنگی.*توتی‌فروتی/);assert.ok(d.warningsFa.some(w=>w.includes('تعارض منبع بازار')));
});

test('Peliom Plus retail age and composition disagreements remain non-executable',()=>{
 const p=registry.dossiers.find(x=>x.id==='iran_peliom_plus_pelargonium_ivy_review');assert.ok(p);assert.ok(p.warningsFa.some(w=>w.includes('زیر یک سال')&&w.includes('زیر دو سال')&&w.includes('۱۰۰ mL')&&w.includes('دوزینگ منتقل نشود')));assert.ok(p.sources.some(s=>s.url==='https://baladdaroo.com/product/peliom-plus-syrup-behshad-darou/'));assert.ok(p.sources.some(s=>s.url==='https://ebneyamin.ir/Store/behshad-peliom-syrup-120-ml/'));assert.equal(p.clinicalApproved,false);assert.equal(p.iranLabelVerified,false);assert.equal(p.doseCalculationEligible,false);
});

test('Feroglobin market-specific strengths and age warnings and Vitaglobin inconsistent units remain locked',()=>{
 const f=registry.dossiers.find(x=>x.id==='iran_feroglobin_liquid_b12_review');const p=registry.dossiers.find(x=>x.id==='iran_feroglobin_liquid_plus_review');const v=registry.dossiers.find(x=>x.id==='iran_vitaglobin_tonic_review');assert.ok(f&&p&&v);assert.match(f.scopeFa,/۱۴ mg.*۱۰ mL.*۲۰ mg.*۱۰ mL/);assert.match(p.scopeFa,/۱۴ mg.*۱۰ mL.*۲۴ mg.*۱۰ mL/);assert.match(p.ageRestrictionFa,/زیر ۱۸ سال/);assert.match(p.administrationFa,/۳ ماه.*۸ هفته/);assert.ok(v.warningsFa.some(w=>w.includes('۱۰۰ mcg')&&w.includes('۲ mg')&&w.includes('بدون مبنای حجمی روشن')));for(const d of [f,p,v]){assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);const row=unifiedProductReview.items.find(x=>x.key===d.productKeys[0]);assert.ok(row);assert.equal(row.reportedIdentity?.strength,null);}
});

test('Sam Health chocolate preserves conflicting sachet weights and lysine reporting bases',()=>{
 const p=registry.dossiers.find(x=>x.id==='iran_sam_health_colostrum_lysine_review');assert.ok(p);assert.match(p.scopeFa,/۲ گرمی.*۱۰ گرم/);assert.match(p.scopeFa,/هر وعده روزانه.*بدون تعیین تعداد ساشه/);assert.ok(p.warningsFa.some(w=>w.includes('لایزین آزاد')&&w.includes('۱۰ گرم')));assert.match(p.administrationFa,/محلول آماده تعیین نشده/);assert.equal(p.clinicalApproved,false);assert.equal(p.iranLabelVerified,false);assert.equal(p.doseCalculationEligible,false);const row=unifiedProductReview.items.find(x=>x.key===p.productKeys[0]);assert.ok(row);assert.equal(row.reportedIdentity?.strength,null);assert.equal(row.photoApproved,false);
});

test('Chymublock Iranian leaflet supports 30 minutes but does not authorize a water volume or Tamavir preparation',()=>{
 const p=registry.dossiers.find(x=>x.id==='pediatric_esomeprazole_enteric_granules');const o=registry.dossiers.find(x=>x.id==='pediatric_oseltamivir_iran_12mg_ml_review');assert.ok(p&&o);assert.equal(p.productKeys.length,2);assert.match(p.scopeFa,/۲۸ ساشه/);assert.match(p.administrationFa,/۳۰ دقیقه/);assert.match(p.administrationFa,/حجم عددی آب برای استفاده عملیاتی تعیین نشود/);assert.match(o.administrationFa,/از بروشور اختصاصی تأیید نشده/);for(const d of [p,o]){assert.equal(d.clinicalApproved,false);assert.equal(d.iranLabelVerified,false);assert.equal(d.doseCalculationEligible,false);}
});


test('antipyretic safety dossiers distinguish exact strengths, prevent dose transfer and preserve emergency warnings',()=>{
 const oral=registry.dossiers.find(x=>x.id==='iran_acetaminophen_concentrated_drops_review');
 const rectal=registry.dossiers.find(x=>x.id==='iran_acetaminophen_rectal_review');
 const ibu=registry.dossiers.find(x=>x.id==='iran_ibuprofen_suspension_concentrations_review');
 assert.ok(oral&&rectal&&ibu);
 for(const d of [oral,rectal]){
  assert.ok(d.warningsFa.some(w=>w.includes('بیماری کبدی')));
  assert.ok(d.warningsFa.some(w=>w.includes('بدون علامت اولیه')&&w.includes('فوری')));
  assert.ok(d.warningsFa.some(w=>w.includes('تاول')&&w.includes('مصرف قطع')));
  assert.ok(d.interactionsFa.some(w=>w.includes('وارفارین')));
 }
 assert.match(oral.scopeFa,/۱۶۰ mg\/5 mL.*۱۰۰ mg\/mL.*قابل انتقال نیست/);
 assert.ok(rectal.warningsFa.some(w=>w.includes('۱۲۰ میلی‌گرم')&&w.includes('۱۲۵ میلی‌گرم ایرانی')&&w.includes('قابل انتقال نیست')));
 assert.ok(ibu.warningsFa.some(w=>w.includes('مدفوع سیاه')&&w.includes('استفراغ خونی')));
 assert.ok(ibu.warningsFa.some(w=>w.includes('۴۰ mg/mL')&&w.includes('۲۰ mg/mL')));
 assert.match(ibu.administrationFa,/وسیله مدرج.*کالیبراسیون/);
 for(const d of [oral,rectal,ibu]){assert.equal(d.iranLabelVerified,false);assert.equal(d.clinicalApproved,false);assert.equal(d.doseCalculationEligible,false);}
 assert.equal(validateInternationalDossierRegistry(),true);
});
