import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ingredientReviewFor,ingredientReviewRegistry} from './ingredientClinicalReview.ts';
import {unifiedProductReview as data} from './unifiedProductReview.ts';
test('each registered link resolves exactly once to its matching review-only reference',()=>{
 const pairs=data.items.map(p=>[p,ingredientReviewFor(p)] as const).filter(([,r])=>r!==null);
 const registered=ingredientReviewRegistry.profiles.flatMap(r=>r.productKeys.map(key=>[key,r.id].join('/'))).sort();
 assert.deepEqual(pairs.map(([p,r])=>[p.key,r?.id].join('/')).sort(),registered);
 const queue=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8'));
 assert.equal(registered.length,queue.counts.linked);
 assert.equal(ingredientReviewRegistry.profiles.length,queue.counts.profiles);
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


test('respiratory evidence retains route, indication and inhaler strength boundaries',()=>{
 for(const [key,warning] of [["family:loterix-kimazi-4-gran","در برچسب Singulair آمریکا حداقل سن برحسب اندیکاسیون متفاوت است: آسم ۱۲ ماه، رینیت فصلی ۲ سال، رینیت دائمی ۶ ماه و برونکواسپاسم ناشی از ورزش ۶ سال. گرانول و قرص جویدنی قابل جایگزینی خودکار نیستند؛ هشدار روان‌پزشکی و محدودیت مصرف برای رینیت حفظ شود."],["family:salbutamol-jaber-mdi-200","در برچسب منتخب آمریکا برای سن حداقل ۴ سال، مقدار تحویلی از دهانه معادل 90 mcg سالبوتامول پایه است؛ مقدار نمک و مقدار اندازه‌گیری‌شده در شیر متفاوت‌اند. تعداد پاف بدون تطبیق برچسب دستگاه ایرانی منتقل نشود."],["family:pulmicort-cobel-neb-05","در برچسب Pulmicort Respules برای ۱۲ ماه تا ۸ سال سقف دوز نگهدارنده به درمان پیشین وابسته است. مقدار mg در کل نبول با mg/mL یکسان نیست؛ برای حمله حاد جایگزین داروی نجات‌بخش نشود."],["family:salbutamol-ghazi-neb-2p5","برچسب محلول نبولایزر منتخب برای سن ۲ تا ۱۲ سال و قدرت‌های 0.63 یا 1.25 mg است؛ رژیم آن به نبول 2.5 mg ایرانی یا پروتکل حمله حاد تعمیم داده نشود. نیاز به رقیق‌سازی از بسته واقعی تعیین شود."],["family:fluticomax-nasal-200","مرجع منتخب برای رینیت غیرآلرژیک دائمی از ۴ سالگی است؛ مقدار هر اسپری و تعداد سوراخ‌های بینی در محاسبه دوز روزانه لحاظ شوند. رژیم اسپری بینی به استنشاق ریوی تعمیم داده نشود."],["family:flutizox-jaber-mdi-50","مرجع Flovent HFA برای سن ۴ تا ۱۱ سال قدرت تحویلی 44 mcg در هر پاف را به کار می‌برد؛ تعداد پاف این مرجع به اسپری 50 یا 125 mcg ایرانی منتقل نشود و مبنای مقدار اندازه‌گیری‌شده یا تحویلی بررسی شود."],["family:catosin-plus-sina-mdi-25-125","برچسب Advair HFA آمریکا برای سن ۱۲ سال به بالا است؛ این حد برای سایر دستگاه‌ها قابل تعمیم نیست. ترکیب حاوی سالمترول برای MART یا تسکین فوری حمله استفاده نشود."],["family:salbutamol-daroupakhsh-120","راهنمای GINA 2026 برای کودکان ۶ تا ۱۱ سال سالبوتامول خوراکی را به علت افزایش خطر عوارض توصیه نمی‌کند. وجود شربت در بازار یا اندیکاسیون برچسب قدیمی، توصیه درمانی خودکار نیست."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('antiparasitic and local therapy evidence stays indication and route specific',()=>{
 for(const [key,warning] of [["family:mebendazole-mehr-100","در انتروبیاز طبق CDC تکرار درمان پس از دو هفته برای کرم‌های تازه خارج‌شده از تخم ضروری است؛ در کودک زیر دو سال ارزیابی سود و زیان لازم است. رژیم سایر انگل‌ها متفاوت است."],["family:albendazole-cipla-400","رژیم انتروبیاز با رژیم عفونت بافتی یکسان نیست؛ CDC برای انتروبیاز مصرف ناشتا و تکرار پس از دو هفته را ذکر می‌کند. در کودک زیر دو سال سود و زیان بررسی شود؛ رژیم برنامه‌های جمعیتی به درمان فردی تعمیم داده نشود."],["family:ciplex-sina-5","در برچسب آمریکایی پماد چشمی سیلوکسان، ایمنی و اثربخشی زیر دو سال ثابت نشده است. رژیم قطره و پماد و نیز زخم قرنیه و کونژکتیویت جداگانه‌اند؛ نوزاد با ترشح یا قرمزی چشم نیازمند ارزیابی فوری است."],["family:ciprosonate-sina-otic","مرجع آمریکا برای سوسپانسیون گوشی 0.3%/0.1% از شش ماهگی در اوتیت خارجی یا اوتیت میانی حاد همراه لوله تهویه است. مسیر گوشی فقط؛ برای چشم یا هر درد گوش استفاده خودکار نشود."],["family:hydrocortisone-irandarou-cream-15","NHS برای مصرف خودمراقبتی هیدروکورتیزون پوستی زیر ده سال مشورت حرفه‌ای و برای مصرف بیش از هفت روز دستور پزشک یا داروساز را لازم می‌داند. این محدودیت عمومی بریتانیا تأیید نمک استات یا برچسب ایران نیست."],["family:afirocin-oint-15","در برچسب پماد ۲٪ آمریکا شواهد اطفال از دو ماهگی برای زردزخم وجود دارد. پایه پلی‌اتیلن گلیکول در سطح آسیب‌دیده وسیع، به‌خصوص اختلال کلیوی متوسط یا شدید، خطر جذب دارد؛ پایه ایرانی باید تأیید شود. پماد پوستی برای داخل بینی نیست."],["family:clotrimazole-betamethasone-caspian-15","برچسب منتخب آمریکا برای ترکیب کلوتریمازول و بتامتازون دی‌پروپیونات از ۱۷ سالگی است؛ مصرف زیر ۱۷ سال و در درماتیت پوشک توصیه نمی‌شود. این محدودیت خارجی مستقل از مجوز ایران است."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('cough and cold safety evidence remains review only',()=>{
 for(const [key,warning] of [["family:guaiaphax-kharazmi-60","هشدار برچسب منتخب گایافنزین 100 mg/5 mL آمریکا: سرفه بیش از هفت روز، عود سرفه یا همراهی با تب، بثورات یا سردرد پایدار نیازمند ارزیابی است. مصرف تکراری گایافنزین از شربت‌های ترکیبی بررسی شود؛ برچسب ایرانی مستقل است."],["family:bromhexine-kharazmi-60","Medsafe نیوزیلند مصرف داروهای خوراکی سرفه و سرماخوردگی از جمله برم‌هگزین را به سن شش سال به بالا محدود می‌کند. EMA خطر کم اما مهم واکنش حساسیتی شدید و واکنش پوستی شدید را گزارش کرده است؛ بثورات پیشرونده نیازمند قطع و ارزیابی فوری است."],["family:behestan-prospan-cherry-100","EMA مصرف عشقه زیر دو سال را به علت خطر تشدید علائم تنفسی منع می‌کند. نوع عصاره، نسبت استخراج و مقدار ماده خشک فرآورده ایرانی باید بررسی شوند؛ دوز یک عصاره به عصاره دیگر منتقل نشود."],["family:dextromethorphan-exir-60","هم‌پوشانی دکسترومتورفان با Stadin DC و Stadex و دیگر فرآورده‌های ترکیبی باید پیش از هر توصیه بررسی شود؛ این شناسایی از هویت گزارش‌شده بازار است، نه برچسب تأییدشده."],["family:cofex-toliddaru-60","قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: guaifenesin + chlorpheniramine + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست."],["family:stadin-g-raha-200","قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: acetaminophen + guaifenesin + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست."],["family:stadin-dc-raha-200","قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: acetaminophen + chlorpheniramine + dextromethorphan + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست."],["family:stadin-d-raha-200","قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: acetaminophen + diphenhydramine + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست."],["family:stadex-raha-200","قبل از توصیه، مواد مؤثره مشترک با تمام داروهای مصرفی کودک بررسی شوند. ترکیب گزارش‌شده بازار: dextromethorphan + guaifenesin + phenylephrine. FDA حذف فنیل‌افرین خوراکی برای احتقان را پیشنهاد کرده است؛ این پیشنهاد منع قطعی همه محصولات یا حکم مجوز ایران نیست."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('batch eight evidence preserves age, formulation and route restrictions',()=>{
 for(const [key,warning] of [["family:loratadine-tehranchemie-60","برچسب محلول خوراکی OTC آمریکا با غلظت 5 mg/5 mL برای سن ۲ تا کمتر از ۶ سال و سن ۶ سال به بالا رژیم جداگانه دارد؛ زیر ۲ سال یا در بیماری کلیوی یا کبدی تعیین دوز نیازمند نظر پزشک است. حجم مصرف از برچسب واقعی ایران تأیید شود."],["family:momenix-jaber-nasal-15","برچسب OTC آمریکا برای اسپری بینی 50 mcg/spray در سن ۲ تا ۱۱ سال رژیم مشخص دارد؛ غلظت 0.05% به تنهایی مقدار تحویلی هر پاف را تعیین نمی‌کند. دستگاه و برچسب ایرانی باید بررسی شوند."],["family:cloviraz-razan-120","رژیم خوراکی آبله‌مرغان در برچسب آمریکا از دو سالگی و در مطالعات با شروع درمان طی ۲۴ ساعت از بروز بثورات بررسی شده است. این رژیم برای هر کودک مبتلا به آبله‌مرغان، HSV نوزادی یا زونا قابل تعمیم نیست."],["family:exidel-aburaihan-cream-30","برچسب آمریکا کرم پیمکرولیموس ۱٪ را از دو سالگی به عنوان خط دوم درمان درماتیت آتوپیک خفیف تا متوسط در افراد بدون نقص ایمنی معرفی می‌کند؛ مصرف مداوم طولانی‌مدت توصیه نمی‌شود."],["family:tacril-tehranchemie-003-30","در برچسب آمریکا برای کودک ۲ تا ۱۵ سال فقط پماد 0.03% به عنوان خط دوم درماتیت آتوپیک متوسط تا شدید ذکر شده است؛ قدرت 0.1% به این گروه سنی تعمیم داده نشود. زیر دو سال اندیکاسیون تأییدشده ندارد."],["family:mixacort-sina-5","در برچسب سوسپانسیون گوشی نئومایسین + پلی‌میکسین B + هیدروکورتیزون آمریکا خطر آسیب دائمی شنوایی ذکر شده است؛ پارگی پرده صماخ منع مصرف و حداکثر مدت درمان ۱۰ روز است. شکل و برچسب ایرانی جداگانه بررسی شوند."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('batch nine preserves formulation-specific pediatric limits and review-only safety',()=>{
 for(const [key,warning] of [["family:ketotifen-alborz","در SmPC ایرلند محلول خوراکی Zaditen 1 mg/5 mL برای علائم آلرژی، رژیم از دو سالگی ارائه شده است؛ این حد سنی با برخی منابع قدیمی متفاوت است. در صرع و مصرف همزمان داروهای خوراکی ضددیابت منع مصرف ذکر شده است؛ برای اختلال کلیوی یا کبدی داده کافی وجود ندارد."],["family:ketoftalmic-sina-5","برچسب OTC آمریکا غلظت 0.025% کتوتیفن پایه معادل 0.035% فومارات را ذکر می‌کند؛ از سه سالگی رژیم مشخص دارد و زیر سه سال نیازمند پزشک است. مبنای غلظت نمک یا پایه در بسته ایرانی بررسی شود."],["family:simethicone-amin","برچسب منتخب آمریکا برای 20 mg/0.3 mL و علائم گاز، حداکثر ۱۲ نوبت در روز را ذکر می‌کند؛ حجم و ابزار آن به قطره‌های با غلظت متفاوت ایران منتقل نشود. وجود گاز یا گریه شیرخوار به تنهایی تشخیص کولیک نیست."],["family:picolaxin-behsa-15","مرجع آموزشی بریتانیا پیکوسولفات را بخشی از برنامه درمان یبوست پس از ملین اسمزی توصیف می‌کند. شروع اثر حدود ۶ تا ۱۲ ساعت است؛ ضعف عضلانی، تپش قلب و نشانه‌های کم‌آبی نیازمند ارزیابی هستند. دوز قطره ایرانی از محلول 5 mg/5 mL استنباط نشود."],["family:clobiotic-sina-5","بازبینی MHRA در ۲۰۲۱ محدودیت ناشی از بافر بورات در قطره کلرامفنیکل را برای صفر تا دو سال برطرف کرد، در صورت اندیکاسیون و تجویز مناسب. این نتیجه مجوز خوددرمانی یا تأیید همه برندهای ایرانی نیست؛ نوزاد مبتلا به ترشح یا قرمزی چشم نیازمند ارزیابی فوری است."],["family:olantin-sina-5","برچسب آمریکا برای اولوپاتادین 0.1% از دو سالگی رژیم دوبار در روز دارد؛ این تعداد دفعات به غلظت‌های 0.2% یا 0.7% تعمیم داده نشود. زیر دو سال نیازمند نظر پزشک است."],["family:betamethasone-aburaihan-cream-15","در SmPC بریتانیا برای کرم Betnovate، زیر یک سال منع مصرف و دوره درمان کودک حداکثر پنج روز بدون پانسمان بسته ذکر شده است. محدودیت همان کرم به پماد یا سایر قدرت‌ها بدون تطبیق برچسب منتقل نشود."],["family:mometasone-irandarou-cream-15","برچسب کرم مومتازون 0.1% آمریکا از دو سالگی مصرف یک بار در روز را ذکر می‌کند؛ در محل پوشک، صورت، کشاله و زیربغل استفاده نشود. در عدم پاسخ پس از دو هفته تشخیص بازبینی شود."],["family:janonide-desonide-oint-15","برچسب منتخب آمریکا برای پماد دزوناید 0.05% ایمنی و اثربخشی در اطفال را تثبیت‌شده نمی‌داند؛ حداقل سن ژل یا فوم به پماد تعمیم داده نشود. دوز بزرگسال برای کودک استنباط نشود."],["family:triamcinolone-irandarou-oint-15","برچسب پماد تریامسینولون آمریکا خطر سرکوب محور HPA، سندرم کوشینگ، اختلال رشد و افزایش فشار داخل جمجمه را در کودکان شرح می‌دهد. سطح وسیع و پوشاندن پوست جذب را افزایش می‌دهند؛ کمترین مقدار مؤثر و ارزیابی حرفه‌ای ضروری است."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('batch ten preserves product-specific evidence limitations',()=>{
 for(const [key,warning] of [["family:iprasal-sina-neb-2p5","برچسب ترکیب ثابت آمریکا برای COPD بزرگسالان است و ایمنی و اثربخشی زیر ۱۸ سال ثابت نشده است؛ از پروتکل تخصصی تشدید آسم کودک، دوز ترکیب ثابت استنباط نشود."],["family:saline-ani-spray-065","FDA سالین بینی و تخلیه ملایم ترشحات با پوآر را از اقدامات حمایتی کودک معرفی می‌کند؛ غلظت، استریلیتی و روش مصرف هر بسته جداگانه بررسی شوند. رژیم حجمی واحد برای تمام اسپری‌ها و قطره‌ها تعیین نشود."],["family:carbomer-sina-gel-10","در SmPC ژل تک‌دوز کربومر بریتانیا، شواهد اطفال بر تجربه بالینی متکی است و داده کارآزمایی وجود ندارد؛ ژل بعد از سایر فرآورده‌های چشمی با فاصله حداقل پنج دقیقه مصرف می‌شود. دستور تک‌دوز به تیوب ایرانی تعمیم داده نشود."],["family:otisept-sina-10","برچسب محلول گوشی هیدروکورتیزون ۱٪ و استیک اسید ۲٪ آمریکا، ایمنی و اثربخشی زیر سه سال را تثبیت‌شده نمی‌داند؛ پارگی پرده صماخ منع مصرف است. غلظت و مجوز ایران مستقل بررسی شوند."],["family:clotrimazole-tehranchemie-cream-15","مرجع آموزشی اطفال بریتانیا استعمال موضعی برای عفونت قارچی پوست را معمولاً دو تا سه بار در روز توصیف می‌کند؛ مدت و شکل دقیق باید مطابق تشخیص و برچسب تعیین شوند. رژیم پوست به چشم، گوش یا مخاط منتقل نشود."],["family:ketoconazole-daroupakhsh-cream-30","راهنمای NHS مصرف شامپو کتوکونازول را از ۱۲ سالگی ذکر می‌کند؛ این حد سنی به کرم و لوسیون قابل تعمیم نیست. دفعات و مدت درمان وابسته به تشخیص و شکل فرآورده است."],["family:fusidin-behestan-cream-15","راهنمای NICE برای زردزخم موضعی غیرتاولی در شرایط مشخص، فوزیدیک اسید ۲٪ را در صورت نامناسب بودن یا عدم اثربخشی هیدروژن پراکسید موضعی معرفی می‌کند؛ سه بار در روز برای پنج روز در جدول ذکر شده است. رژیم به سایر عفونت‌ها تعمیم داده نشود."],["family:zinc-irandarou-oint-30","برچسب پماد محافظ پوست آمریکا استعمال هنگام تعویض پوشک را ذکر می‌کند؛ پوست تمیز و خشک باشد. درمان عفونت قارچی یا باکتریایی از این مرجع استنباط نشود."],["family:clotrimazole-hydrocortisone-tolid-15","SmPC بریتانیا برای کرم کلوتریمازول و هیدروکورتیزون استات حداکثر هفت روز درمان را ذکر می‌کند؛ زیر پوشک یا پانسمان بسته و سطح وسیع مصرف نشود. نسبت ماده پایه و نمک استات و مجوز ایران مستقل بررسی شوند."],["family:combistil-sinapishgam-5","برچسب سوسپانسیون چشمی ۰٫۳٪/۰٫۱٪ آمریکا، ایمنی و اثربخشی زیر دو سال را تثبیت‌شده نمی‌داند. خطر افزایش فشار داخل چشم و تأخیر ترمیم وجود دارد؛ برای قرمزی چشم بدون تشخیص تخصصی توصیه نشود."],["family:sinatears-sina-10","برچسب روان‌کننده چشمی پلی‌وینیل الکل ۱٫۴٪ آمریکا در صورت درد، تغییر دید یا تداوم علائم بیش از ۷۲ ساعت ارزیابی پزشکی را توصیه می‌کند؛ از آن سن مجاز یا دوز اختصاصی کودک ایرانی استنباط نشود."],["family:phenolglycerin-kimiagar-10","راهنمای عمومی جرم گوش، استفاده از نرم‌کننده جرم گوش را زیر سه سال و در پرده صماخ غیرسالم توصیه نمی‌کند؛ این راهنما تأیید اختصاصی فنل و گلیسرین نیست. هیچ دوز کودک برای دو برند ایرانی تعیین نشود."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('nutrient dose basis remains elemental iron or vitamin D with unverified labels',()=>{
 for(const [key,warning] of [["family:vivakids-ferosis-drops-30","مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند."],["family:kimazi-lipiferr-drops-30","مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند."],["family:hihealth-felip-fort-30","مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند."],["family:vitane-vitaglobin-drops-30","مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند."],["family:eadeh-sunactin-forte-30","مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند."],["family:vitabiotics-wellkid-liposomal-iron-200","مبنای مقایسه و دوز، آهن عنصری است نه وزن نمک یا حامل لیپوزومال؛ مقدار هر میلی‌لیتر یا هر قطره و اندازه وعده باید از برچسب همان فرآورده تأیید شود. دریافت تغذیه‌ای، پیشگیری و درمان کمبود آهن با یکدیگر یکسان نیستند."],["family:pediabest-d3-30","ویتامین D باید از همه مکمل‌ها و شیرخشک محاسبه شود؛ IU در هر قطره و IU در هر میلی‌لیتر قابل جایگزینی نیستند. حدود بالای دریافت تغذیه‌ای، دوز درمان کمبود نیستند. مغایرت واحدهای گزارش‌شده Kid3 Forte تا تطبیق برچسب و قطره‌چکان حل‌نشده باقی می‌ماند."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('probiotic evidence does not authorize unverified product-specific indications',()=>{
 for(const [key,warning] of [["family:farabiotic-ramnoflor-drops-5","نام گونه L. rhamnosus برای اثبات هویت LGG کافی نیست."],["family:farabiotic-ramnoflor-sachet-10","LGG گزارش‌شده باید با شناسه سویه و مقدار CFU تأیید شود؛ شواهد پیشگیری اسهال مرتبط با آنتی‌بیوتیک به سایر سویه‌ها تعمیم داده نشود."],["family:farabiotic-atoflor-drops-5","ترکیب دو گونه به معنی اثربخشی هر سویه یا اثربخشی ترکیب مطالعه‌شده نیست."],["family:farabiotic-sabular-sachet-10","برای S. boulardii شواهد پیشگیری اسهال مرتبط با آنتی‌بیوتیک وجود دارد؛ هویت و مقدار فرآورده ایرانی و خطر عفونت مخمری نیازمند ارزیابی‌اند."],["family:farabiotic-reuteflor-sachet-10","شواهد کولیک شیرخوار شیرمادرخوار مربوط به L. reuteri DSM 17938 است، نه همه سویه‌های L. reuteri."],["family:arta-baby-synbiotic-30","شواهد BB-12 در کولیک شیرخوار شیرمادرخوار به فرمول ترکیبی با FOS بدون تطبیق سویه و مقدار تعمیم داده نشود."],["family:zist-bbcare-15","تا تعیین سویه و مقدار هر جزء هیچ اندیکاسیون اختصاصی تعیین نشود."],["family:zist-wellgut-d3-15","شناسه DSM 17938 و مقدار ویتامین D از برچسب تأیید شوند؛ دریافت تجمعی ویتامین D بررسی شود."],["family:zist-wellgut-one-15","تا تعیین سویه و مقدار هر جزء هیچ اندیکاسیون اختصاصی تعیین نشود."],["family:zist-wellgut-eczema-30","نام تجاری مرتبط با اگزما اثبات اثربخشی درمان اگزما نیست؛ سویه و شواهد همان فرمول بررسی شوند."],["family:zist-wellgut-gum-gut-30","سن مجاز قرص جویدنی و توانایی جویدن بدون خطر خفگی بررسی شوند."],["family:zist-wellgut-multi-kids-30","مقدار ویتامین و مواد معدنی به تفکیک از CFU بررسی شود؛ دریافت تجمعی ریزمغذی‌ها و سن مناسب قرص جویدنی تأیید شوند."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.ok(r.warnings.some(w=>w.includes('نوزاد نارس')),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});


test('bone and growth supplements retain evidence and elemental amount boundaries',()=>{
 for(const [key,warning] of [["family:eurhovital-calcikid-200","مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است."],["family:alltone-albone-150","مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است."],["family:vitane-calcisure-200","مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است."],["family:kharazmi-calcicare-200","مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است."],["family:arian-calcipower-300","مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است."],["family:apovital-calcium-saft-150","مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است."],["family:coral-calcium-d-citrate-180","مقادیر کلسیم، زینک و منیزیم بر اساس ماده عنصری و فقط برای اجزای موجود در برچسب بررسی شوند؛ حد بالای دریافت منیزیم از مکمل و دارو با حد دریافت کل کلسیم و زینک متفاوت است. مقدار هر وعده و دریافت تجمعی از تمام منابع نیازمند تأیید است."],["family:kasra-vitargin-200","مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است."],["family:abian-liquo-up-250","مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است."],["family:vitamediq-tallfactor-240","مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است."],["family:buddy-baby-arginine-multi-200","مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است."],["family:eurhovital-argi-plus-200","مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است."],["family:smartymax-arginine-lysine-150","مرور نظام‌مند ۲۰۲۶ در کوتاهی قد ایدیوپاتیک پیش از بلوغ اثر احتمالی کوچک آرژینین بر سرعت رشد با قطعیت بسیار پایین گزارش کرد؛ اثبات افزایش قد نهایی یا اثربخشی این محصول نیست. کاهش سرعت رشد یا عبور نزولی از صدک‌ها پس از سه سالگی نیازمند ارزیابی تخصصی است."]]){
  const p=data.items.find(p=>p.key===key);
  if(!p)throw new Error(key);
  const r=ingredientReviewFor(p);
  if(!r)throw new Error(key);
  assert.ok(r.warnings.includes(warning),key);
  assert.equal(r.dose,null);assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);
 }
});

test('legacy liposofer uses the source-backed review-only identity',()=>{
 const p=data.items.find(x=>x.key==='base:bsk-liposofer');assert.ok(p);
 assert.equal(p.reportedIdentity?.strength,null);
 assert.equal(ingredientReviewFor(p)?.id,'supplement-iron-3');
 assert.equal(ingredientReviewFor(p)?.dose,null);
 assert.equal(ingredientReviewFor({...p,reportedIdentity:{...p.reportedIdentity!,active:'آهن + فولیک اسید'}}),null);
});

test('Forte iron and multivitamin drops retain distinct review identities',()=>{
 const forte=data.items.find(p=>p.key==='base:kimiakala-lipiferr-forte');
 const multi=data.items.find(p=>p.key==='family:liposofer-multi');
 assert.ok(forte&&multi);
 assert.equal(ingredientReviewFor(forte)?.id,'supplement-iron-2');
 assert.equal(ingredientReviewFor(multi)?.id,'supplement-iron-multivitamin-drops-review');
 for(const p of [forte,multi]){
  assert.equal(p.reportedIdentity?.strength,null);
  assert.equal(ingredientReviewFor(p)?.dose,null);
  assert.equal(p.clinicalApproved,false);
 }
 assert.equal(ingredientReviewFor({...multi,reportedIdentity:forte.reportedIdentity}),null);
});

test('species-only probiotic and honey syrup remain non-executable; infant drops not linked',()=>{
 const probiotic=data.items.find(p=>p.key==='base:parsilact-kidiflora');const syrup=data.items.find(p=>p.key==='family:pelargin-kids');const drops=data.items.find(p=>p.key==='family:pelargin-drops');assert.ok(probiotic&&syrup&&drops);
 assert.equal(ingredientReviewFor(probiotic)?.id,'supplement-reuteri-unidentified-strain-sachet');assert.equal(ingredientReviewFor(syrup)?.id,'pelargonium-honey-syrup-review');assert.equal(ingredientReviewFor(drops),null);
 for(const p of [probiotic,syrup]){assert.equal(p.reportedIdentity?.strength,null);assert.equal(ingredientReviewFor(p)?.dose,null);assert.equal(p.clinicalApproved,false);}
});

test('herbal cough review retains ingredient and age boundaries',()=>{
 for(const [key,id] of [['family:pedi-cough-dineh','thyme-ivy-marshmallow-syrup-review'],['family:ivoramy-kids-ahura','ivy-dry-extract-reported-syrup-review']]){const p=data.items.find(x=>x.key===key);assert.ok(p);const r=ingredientReviewFor(p);assert.equal(r?.id,id);assert.equal(r?.dose,null);assert.equal(r?.clinicalApproved,false);assert.ok(r?.warnings.some(w=>w.includes('زیر دو سال')));}
 for(const key of ['family:tussiyan-kids-goldaru','family:bb-cold-goldaru']){const p=data.items.find(x=>x.key===key);assert.ok(p);assert.equal(ingredientReviewFor(p),null);}
});


test('source conflict and pending provenance fail closed even with a matching ingredient identity',()=>{
 const item=data.items.find(p=>p.key==='family:tylofen-exir');
 assert.ok(item);
 assert.ok(ingredientReviewFor(item));
 for(const sourceStatus of ['conflict','pending']){
  assert.equal(ingredientReviewFor({...item,sourceStatus:sourceStatus as typeof item.sourceStatus}),null,sourceStatus);
 }
});
