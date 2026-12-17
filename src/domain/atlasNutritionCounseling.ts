import catalog from '../data/clinical-rules/unified-product-review.json';
import {findActiveAtlasProduct} from './publicAtlasProduct.ts';

type Row={key:string;group:string;sourceCategory?:string|null;sourceStatus?:string;ingredients?:string[];reportedIdentity?:{active?:string|null;strength?:string|null;form?:string|null}|null};
type FAQ={question:string;answer:string};
type Source={label:string;url:string};
type Guide={audience:string;faq:FAQ;source:Source};
const q=(question:string,answer:string):FAQ=>({question,answer});
const aap={label:'AAP — مکمل‌های غذایی کودک',url:'https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Do-Kids-Really-Need-Vitamins-or-Supplements-to-Stay-Healthy-and-Boost-Immunity.aspx'};
const who={label:'WHO — تغذیه تکمیلی',url:'https://www.who.int/publications/i/item/9789240081864'};
const cdc={label:'CDC — آماده‌سازی و نگهداری شیرخشک',url:'https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/preparation-and-storage.html'};
const allergy={label:'ESPGHAN — آلرژی پروتئین شیر گاو',url:'https://pubmed.ncbi.nlm.nih.gov/38374567/'};
const ods=(name:string,label:string):Source=>({label:'NIH ODS — '+label,url:'https://ods.od.nih.gov/factsheets/'+name+'-Consumer/'});
const generic:Guide={audience:'کاربرد اختصاصی این فرآورده هنوز احراز نشده است. نیاز تغذیه‌ای، سن و ترکیب دقیق محصول باید بررسی شود.',faq:q('آیا برای کودک من لازم است؟','نام تجاری یا تصویر بسته به تنهایی برای تصمیم‌گیری کافی نیست. با بررسی رژیم غذایی و برچسب از داروساز سؤال کنید.'),source:aap};
const guides:Record<string,Guide>={
 multivitamin:{audience:'اگر دریافت ریزمغذی‌ها به علت رژیم محدود ناکافی باشد یا کمبود مشخصی وجود داشته باشد، پس از بررسی ترکیب محصول ممکن است مکمل مناسب باشد.',faq:q('آیا برای افزایش اشتها یا ایمنی همه کودکان لازم است؟','خیر؛ در کودک سالم با دریافت کافی، مولتی‌ویتامین اضافی ضرورت عمومی ندارد. بدغذایی و اختلال رشد نیازمند بررسی علت است.'),source:aap},
 iron:{audience:'کودکانی که طبق برنامه مراقبت به آهن پیشگیرانه نیاز دارند یا کمبود آهن آنان ارزیابی شده است؛ نوع، غلظت و مقدار تجویزی باید جداگانه تأیید شود.',faq:q('آیا رنگ‌پریدگی یا کم‌اشتهایی برای شروع آهن کافی است؟','خیر؛ این علائم اختصاصی نیستند. مقدار آهن پیشگیری و درمان متفاوت است. خوردن اتفاقی مقدار زیاد آهن نیازمند ارزیابی فوری است.'),source:ods('Iron','آهن')},
 zinc:{audience:'کودکانی که پس از بررسی تغذیه یا شرایط بالینی نیاز به روی دارند؛ مقدار روی عنصری و ترکیبات همراه مهم است.',faq:q('آیا زینک قد کودک را بلندتر می‌کند؟','اصلاح کمبود ممکن است مفید باشد، اما مصرف اضافی افزایش قد را تضمین نمی‌کند.'),source:ods('Zinc','روی')},
 vitamin_ad:{audience:'شیرخواران یا کودکانی که طبق سن، تغذیه و برنامه مراقبت به ویتامین A یا D نیاز دارند؛ ترکیب دقیق همین بسته تعیین می‌کند کدام ویتامین تأمین می‌شود.',faq:q('آیا با قطره دیگر یا مولتی‌ویتامین هم‌زمان مصرف شود؟','پیش از مصرف، مجموع دریافت A و D از شیرخشک و مکمل‌ها بررسی شود؛ تعداد قطره و میلی‌لیتر قابل تعمیم نیست.'),source:ods('VitaminD','ویتامین D')},
 probiotics:{audience:'کودکانی با وضعیت مشخص گوارشی که برای سویه و مقدار دقیق پروبیوتیک شواهد قابل قبول وجود دارد. نام گونه به تنهایی کافی نیست.',faq:q('همه پروبیوتیک‌ها برای اسهال و کولیک یکسان‌اند؟','خیر؛ کاربرد به سویه و شرایط کودک وابسته است. در اسهال جبران آب و املاح اولویت دارد. کودک نارس، بدحال یا دارای نقص ایمنی نیازمند ارزیابی است.'),source:{label:'ESPGHAN — پروبیوتیک در اختلالات گوارشی کودکان',url:'https://pubmed.ncbi.nlm.nih.gov/36219218/'}},
 omega3:{audience:'کودکانی با دریافت ناکافی منابع غذایی امگا ۳ که نیاز به مکمل پس از بررسی تغذیه مشخص شده است.',faq:q('آیا برای افزایش هوش یا تمرکز ضروری است؟','خیر؛ مصرف مکمل چنین نتیجه‌ای را تضمین نمی‌کند. ترکیب EPA و DHA و ویتامین‌های همراه را بررسی کنید.'),source:ods('Omega3FattyAcids','امگا ۳')},
 calcium_growth:{audience:'کودکانی که دریافت کلسیم کافی ندارند یا نیاز خاص به مکمل کلسیم و ریزمغذی‌های همراه در آنان مشخص شده است.',faq:q('آیا برای افزایش قد همه کودکان مفید است؟','خیر؛ سلامت استخوان به دریافت کافی مواد مغذی نیاز دارد، نه مصرف بیش از نیاز. علت کوتاهی قد باید بررسی شود.'),source:ods('Calcium','کلسیم')},
 appetite_growth:{audience:'کودک با نگرانی رشد یا اشتها باید ابتدا از نظر روند قد و وزن، دریافت غذا و علت زمینه‌ای بررسی شود؛ سود اختصاصی این محصول هنوز تأیید نشده است.',faq:q('آیا جایگزین بررسی رشد یا درمان علت بدغذایی است؟','خیر؛ محصول عرضه‌شده برای رشد لزوماً اثربخشی اثبات‌شده برای افزایش قد یا وزن ندارد.'),source:aap},
 sleep:{audience:'کودک با اختلال خواب نیازمند ارزیابی عادت‌های خواب و علت زمینه‌ای است؛ مصرف فرآورده خواب‌آور خودسرانه توصیه نمی‌شود.',faq:q('برای بی‌خوابی هر شب استفاده کنم؟','خیر؛ نوع ماده، سن و علت مشکل خواب باید با پزشک بررسی شود. مکمل خواب جایگزین برنامه خواب مناسب نیست.'),source:aap},
 formula:{audience:'شیرخوار نیازمند شیرخشک، در صورت تطبیق مرحله دقیق و شرایط تغذیه‌ای با بسته و نظر متخصص؛ این توضیح به معنی توصیه تغییر شیرخشک نیست.',faq:q('می‌توان نسبت آب و پودر یا پیمانه را تغییر داد؟','خیر؛ آب و پودر را دقیقاً طبق برچسب همین بسته اندازه بگیرید؛ تغییر نسبت برای وزن‌گیری خطرناک است.'),source:cdc},
 special_formula:{audience:'فقط شیرخوارانی که پس از ارزیابی بالینی نیاز مشخص به فرمول تخصصی دارند. نوع دقیق و شرایط مصرف باید تأیید شود.',faq:q('آیا هر شیرخشک تخصصی برای حساسیت، رفلاکس یا نفخ مناسب است؟','خیر؛ فرمول‌های تخصصی اهداف متفاوتی دارند و بدون تشخیص پزشک قابل جایگزینی نیستند.'),source:allergy},
 food:{audience:'کودک آماده غذای کمکی، معمولاً از حدود شش ماهگی؛ در صورت تطبیق سن، بافت و آلرژن‌های دقیق محصول. این گروه جایگزین شیر مادر یا شیرخشک مناسب شیرخوار نیست.',faq:q('آیا از این غذا می‌توان به جای شیر یا مکمل تجویزشده استفاده کرد؟','خیر؛ غذای کمکی در کنار تغذیه مناسب سن ارائه می‌شود. برچسب آلرژن و روش آماده‌سازی را بررسی کنید.'),source:who},
 special_nutrition:{audience:'کودک با نیاز تغذیه‌ای پزشکی مشخص که متخصص، محصول و مقدار آن را انتخاب کرده باشد؛ هویت دقیق بسته باید تأیید شود.',faq:q('برای هر کودک کم‌وزن مناسب است؟','خیر؛ فرآورده تغذیه پزشکی جایگزین ارزیابی رشد و برنامه اختصاصی نیست.'),source:aap},
};
const exactGroups:Record<string,readonly string[]>={
 appetite_growth:['base:healthaid-argitall','base:kinder-l-arginine-plus','family:kasra-vitargin-200','family:abian-liquo-up-250','family:vitamediq-tallfactor-240','family:buddy-baby-arginine-multi-200','family:eurhovital-argi-plus-200','family:smartymax-arginine-lysine-150','family:kidowit-junior-vitap-500'],
 special_formula:['base:aptamil-pepti-2','base:nan-ha-1','base:nan-al110','base:bebelac-ar','base:bebelac-lf','base:bebelac-comfort','base:biomil-soy'],
 growing_milk:['base:aptamil-3','base:nan-optipro-3','base:bebelac-3','family:guigoz-3-400','family:biomil-plus-3-400','family:majan-kid-350','family:truvital-3-400','family:bebjunior-400','family:supramil-3-400','family:aptakid-pronutra-3plus-400','family:biomil-plus-junior-400'],
};
guides.growing_milk={audience:'این رکورد مربوط به مرحله بالاتر یا شیر کودکان در حال رشد است. سن درج‌شده و نیاز غذایی کودک باید بررسی شود؛ برای تغذیه شیرخوار کم‌سن به عنوان فرمول مرحله اول استفاده نشود.',faq:q('آیا می‌توان به جای شیرخشک مرحله یک استفاده کرد؟','خیر؛ مرحله و نوع محصول باید با سن و نیاز کودک تطابق داشته باشد.'),source:who};
const exactFaq:Record<string,FAQ>={
 "base:vitabiotics-osteocare":q("آیا استئوکر ایران و انگلستان ترکیب یکسان دارند؟","منابع درباره مقدار کلسیم نسخه‌های بازار اختلاف دارند؛ جدول همان بسته و تاریخ بازنگری برچسب باید بررسی شود."),
 "base:eurhovital-osteo-juice":q("آیا استئو جویس همان کلسی کید است؟","خیر؛ ترکیبات و مقدار کلسیم عنصری و ویتامین‌های همراه هر مدل باید مستقل بررسی شوند."),
 "base:kharazmi-calcicare":q("آیا کلسی کر ثبت‌شده همان بسته ۲۰۰ میلی‌لیتری است؟","این تطابق نیازمند بررسی شناسه و برچسب است؛ از شمارش دوباره یک بطری در فهرست مکمل‌های مصرفی خودداری کنید."),
 "base:vitalogic-osteo-wellchild":q("آیا استئو ول چایلد با استئوکر معادل است؟","تشابه اعداد گزارش‌شده اثبات هم‌ارزی نیست؛ مقدار کلسیم عنصری و مواد همراه در واحد حجم همان بسته بررسی شود."),
 "base:osteo-quinone-syrup":q("آیا وجود ویتامین K2 در استئوکینون افزایش قد را تضمین می‌کند؟","خیر؛ افزایش قد تضمین نمی‌شود. ترکیبات بسته فعلی و مصرف داروهایی مانند وارفارین باید با تیم درمان بررسی شوند."),
 "family:eurhovital-calcikid-200":q("آیا کلسی کید حاوی D2 است یا D3؟","منابع درباره نوع ویتامین D متعارض‌اند؛ تا تطبیق برچسب جاری هیچ‌یک قطعی نیست."),
 "family:alltone-albone-150":q("آیا مقدار کلسیم جدول آلبون مربوط به هر وعده است؟","مخرج حجمی و مقدار روزانه در منابع روشن نیست؛ مقدار مصرف یا غلظت از جدول مبهم استنتاج نشود."),
 "family:vitane-calcisure-200":q("آیا کلسی شور ویتان همان کلسی کر است؟","خیر؛ شباهت نام کافی نیست. شکل و مقدار کلسیم عنصری و ترکیبات همراه از برچسب همان محصول بررسی شود."),
 "family:vanda-bonizom-plus-150":q("آیا بنییزوم پلاس جذب بیشتر یا افزایش قد را ثابت می‌کند؟","نام تجاری یا فناوری به تنهایی اثبات برتری بالینی نیست؛ ترکیبات و نیاز تغذیه‌ای کودک بررسی شوند."),
 "family:kharazmi-calcicare-200":q("آیا باید دو رکورد کلسی کر را دو مکمل جدا حساب کرد؟","اگر هر دو رکورد به یک بطری واقعی اشاره دارند، دریافت آن را دوبار محاسبه نکنید؛ تطابق هویت هنوز باید بررسی شود."),
 "family:arian-calcipower-300":q("آیا جدول قرص کلسی پاور برای شربت قابل استفاده است؟","خیر؛ مخرج حجمی و ترکیبات شربت نیازمند تطبیق مستقل‌اند و اطلاعات شکل دیگر قابل انتقال نیست."),
 "family:apovital-calcium-saft-150":q("آیا یک پیمانه کلسیم سافت با یک پیمانه برند دیگر برابر است؟","خیر؛ حجم پیمانه، مقدار کلسیم عنصری و ویتامین‌های همراه هر بسته باید مستقل بررسی شود."),
 "family:coral-calcium-d-citrate-180":q("آیا جرم کلسیم سیترات همان مقدار کلسیم عنصری است؟","خیر؛ جرم نمک و مقدار عنصر متفاوت‌اند. جدول این بسته، نوع ویتامین D و سن مناسب باید تأیید شوند."),
 'base:multi-sanostol':q('سانستول ساده همان پلاس آهن یا زینک است؟','خیر؛ این رکورد برای شربت ساده است. جدول مواد مغذی مدل‌های پلاس متفاوت است و نباید به آن نسبت داده شود.'),
 'base:sanostol-plus-iron':q('آیا همراه قطره آهن مصرف شود؟','این مدل حاوی آهن گزارش شده است. مجموع آهن دریافتی باید بررسی شود؛ مدل ساده یا پلاس زینک جایگزین مستقیم نیست.'),
 'base:sanostol-plus-zinc':q('همراه شربت زینک دیگر مصرف شود؟','این مدل حاوی روی گزارش شده است. مقدار روی عنصری و سایر ترکیبات از همه مکمل‌ها باید بررسی شود.'),
 'family:bsk-kid3-fort-15':q('کید۳ فورت با کید۳ معمولی حجم یکسان دارد؟','غلظت دقیق هر بسته را بررسی کنید. واژه فورت به معنی امکان استفاده از حجم یا تعداد قطره نسخه معمولی نیست.'),
 'base:razak-zinc-sulfate-10':q('حجم مدل ۱۰ و ۵ میلی‌گرمی را یکسان بگیرم؟','خیر؛ مقدار روی عنصری در هر واحد حجم را با برچسب تأیید کنید.'),
 'base:eurhovital-ferrokids':q('غلظت این محصول مشخص است؟','منابع ثبت‌شده درباره غلظت متعارض هستند؛ تا تطبیق برچسب واقعی، عددی برای مصرف یا تبدیل حجم ارائه نمی‌شود.'),
 'family:vitabiotics-feroglobin-plus-liquid-200':q('این مدل برای کودک مناسب است؟','مرجع عمومی ثبت‌شده برای این مدل مناسب‌بودن برای کودک را تأیید نمی‌کند. با فروگلوبین‌های دیگر یکی نگیرید؛ مصرف خودسرانه نشود.'),
 'family:nan-althera':q('آلته‌را همان فرمول آمینواسیدی است؟','خیر؛ آلته‌را در گروه فرمول‌های پروتئین وی با هیدرولیز گسترده شناخته می‌شود، نه فرمول آمینواسیدی. نسخه دقیق بسته و ضرورت مصرف باید تأیید شوند.'),
 'family:alfamino-400-recall-review':q('آیا تصویر یا نام آلفامینو مصرف را مجاز می‌کند؟','خیر؛ شماره سری ساخت، اطلاعیه جاری فراخوان و نسخه دقیق باید بررسی شوند. سری فراخوان‌شده نباید مصرف شود. این رکورد فقط برای شناسایی است.'),
 'family:aptamil-pepti-junior-400':q('آیا با HA یا فرمول آمینواسیدی یکی است؟','خیر؛ نوع پروتئین و درجه هیدرولیز متفاوت‌اند. انتخاب فرمول تخصصی فقط طبق برنامه پزشک.'),
 'family:aptamil-ha1-400':q('آیا HA برای درمان آلرژی پروتئین شیر گاو است؟','فرمول نیمه‌هیدرولیزشده برای درمان آلرژی پروتئین شیر گاو مناسب نیست؛ درجه هیدرولیز این بسته باید بررسی شود.'),
 'family:aptamil-ha2-400':q('آیا HA همان eHF است؟','خیر؛ درجه هیدرولیز و نوع پروتئین باید از برچسب تأیید شود. فرمول نیمه‌هیدرولیزشده درمان آلرژی پروتئین شیر گاو نیست.'),
 'base:nan-ha-1':q('آیا HA همان eHF است؟','خیر؛ فرمول نیمه‌هیدرولیزشده برای درمان آلرژی پروتئین شیر گاو توصیه نمی‌شود.'),
 'family:nan-expertpro-lf':q('آیا LF یعنی بدون پروتئین شیر؟','خیر؛ لاکتوز قند شیر است. حذف آن به معنی حذف پروتئین شیر نیست. این محصول را با AL 110 بدون تطبیق بسته یکی نگیرید.'),
 'base:nan-al110':q('بدون لاکتوز یعنی مناسب آلرژی پروتئین شیر؟','خیر؛ حذف لاکتوز به معنی حذف پروتئین شیر نیست.'),
 'family:cerelac-wheat-honey-milk':q('برای کودک زیر یک سال مناسب است؟','خیر؛ غذای حاوی عسل برای زیر ۱۲ ماه نباید استفاده شود.'),
 'family:majan-wheat-honey-135':q('آیا برای زیر یک سال مجاز است؟','خیر؛ غذای حاوی عسل برای زیر ۱۲ ماه نباید استفاده شود.'),
 'family:majan-almond-135':q('در حساسیت به بادام یا شیر چطور؟','ترکیبات شیر و بادام گزارش شده‌اند. در حساسیت شناخته‌شده بدون ارزیابی پزشک مصرف نشود.'),
 'family:cerelac-almond-puree':q('آیا برای کودک حساس به مغزها مناسب است؟','ترکیبات و آلرژن‌های بسته باید بررسی شوند؛ در حساسیت شناخته‌شده به بادام بدون تأیید پزشک استفاده نشود.'),
};
const rows=new Map((catalog.items as Row[]).map(r=>[r.key,r]));
const eligible=new Set(['supplement','appetite_growth','formula','special_formula','food','special_nutrition']);
function pickGuide(r:Row):Guide{
 if(r.key==='family:vitabiotics-feroglobin-plus-liquid-200')return generic;
 const fixed=Object.keys(exactGroups).find(k=>exactGroups[k].includes(r.key));
 if(fixed)return guides[fixed];
 if(r.group!=='supplement')return guides[r.group]??generic;
 if(r.sourceCategory && r.sourceCategory!=='supplement' && Object.hasOwn(guides,r.sourceCategory))return guides[r.sourceCategory];
 // Only educational composition context, never infer brand indication from the name.
 const active=r.reportedIdentity?.active??'';
 if(/آرژینین|آرژنین|arginine/i.test(active))return guides.appetite_growth;
 if(/پروبیوتیک|سین‌بیوتیک|Lactobacillus|Lacticaseibacillus|Bifidobacterium|Saccharomyces/i.test(active))return guides.probiotics;
 if(/آهن/.test(active))return guides.iron;
 if(/امگا|DHA|EPA/i.test(active))return guides.omega3;
 if(/کلسیم/.test(active))return guides.calcium_growth;
 if(/مولتی.?ویتامین|ویتامین‌های/.test(active))return guides.multivitamin;
 if(/روی|زینک/.test(active))return guides.zinc;
 if(/ویتامین [AD]/i.test(active))return guides.vitamin_ad;
 return generic;
}
export function buildAtlasNutritionCounseling(key:string){
 const product=findActiveAtlasProduct(key),r=rows.get(key);
 if(!product||!r||!eligible.has(r.group))return null;
 const conflict=r.sourceStatus==='conflict';
 const guide=conflict?generic:pickGuide(r);
 const specific=Object.hasOwn(exactFaq,key)?exactFaq[key]:null;
 const ingredients=!conflict && (r.sourceStatus==='manufacturer_reference'||r.sourceStatus==='retail_reference') ? (r.ingredients??[]).filter(v=>typeof v==='string'&&v.trim()) : [];
 return {key,name:product.name,audience:guide.audience,source:guide.source,conflict,ingredients,
 evidenceStatus:r.sourceStatus==='manufacturer_reference'?'مرجع اولیه سازنده؛ برچسب تأیید نشده':r.sourceStatus==='retail_reference'?'مرجع اولیه فروشگاهی؛ برچسب تأیید نشده':conflict?'تعارض منابع؛ ترکیبات کمی قابل استناد نیست':'مرجع شناسایی بازار؛ اطلاعات بالینی کافی نیست',
 faqs:[...(specific?[specific]:[]),guide.faq,
 q('ترکیب و غلظت ثبت‌شده همین محصول چیست؟',conflict?'منابع متعارض‌اند؛ تا تطبیق برچسب واقعی عددی برای مصرف ارائه نمی‌شود.':(r.reportedIdentity?.active||r.reportedIdentity?.strength)?[r.reportedIdentity?.active,r.reportedIdentity?.strength].filter(Boolean).join('؛ ')+' — اطلاعات اولیه، نه تأیید برچسب.':'ترکیب یا غلظت دقیق هنوز احراز نشده است؛ برچسب محصول را به داروساز نشان دهید.'),
 q('مقدار، زمان مصرف و نگهداری را از کجا بدانم؟','برای این شناسه دستور اختصاصی تأییدشده ارائه نشده است. برچسب دقیق، سن و دستور داروساز یا پزشک ملاک است.'),
 q('آیا با محصول دیگری که عکس مشابه دارد قابل جایگزینی است؟','خیر؛ تصویر نماینده و شباهت نام یا بسته دلیل هم‌ارزی نیست. ترکیب، شکل و غلظت مستقل بررسی شوند.')]};
}
