import type { IranianPharmacyProductVariant } from '../data/iranianPediatricCatalog.ts';

// Educational review draft: exact product IDs, not inferred from marketing names.
// Clinical sources below support ingredient-level context, not verification of the Iranian label.
type Topic = 'ad' | 'd3' | 'adc' | 'iron' | 'ironMulti' | 'multi' | 'zinc' | 'zincMulti' | 'calcium' | 'growth' | 'probiotic' | 'eczema' | 'omega' | 'omegaZinc';
const idsByTopic: Record<Topic, readonly string[]> = {
  ad: ['var_vit_ad_adokid','var_vit_ad_vivakids','var_vit_ad_camvit','var_vit_ad_pediabest','var_vit_ad_dayonix','var_vit_ad_hph','var_vit_ad_eurhovital'],
  d3: ['var_vit_d3_pediabest_30','var_vit_d3_dearbear'],
  adc: ['var_vit_adc_vitane_kidsplus'],
  iron: ['var_iron_sideral','var_iron_liposofer','var_iron_liposofer_forte','var_iron_ferrofort','var_iron_pediabest','var_iron_lipiferr_forte','var_iron_lipoferrous','var_iron_felip_fort'],
  ironMulti: ['var_iron_feroglobin','var_iron_irofix_syrup','var_iron_vitaglobin_tonic','var_iron_vivakids_ferosis','var_iron_adzofer','var_iron_liposofer_multi'],
  multi: ['var_multi_pediabest_drops','var_multi_adzir','var_multi_sanostol','var_multi_mim_zinc','var_multi_vivakids_drops','var_multi_fefol_kids_immunity','var_multi_sanostol_plus_zinc','var_multi_vivakids_liquid','var_multi_vitokid_drops','var_multi_eurhovital_kinder','var_multi_eurhovital_babyjuice','var_multi_pediabest_syrup','var_multi_dearbear_gummies'],
  zinc: ['var_zinc_sulfate_syrup','var_zinc_razak_10mg_syrup','var_zinc_alborz_5mg_syrup','var_zinc_neozinc_syrup','var_zinc_liqozinc_syrup'],
  zincMulti: ['var_zinc_vivakids_plus','var_zinc_sandrous_syrup','var_zinc_quatrekids_drops'],
  calcium: ['var_calc_coral_citrate','var_calc_osteocare_liquid'],
  growth: ['var_growth_argitall_syrup','var_growth_smartymax_arginine'],
  probiotic: ['var_prob_pedilact','var_prob_prokid_drop','var_prob_biokid','var_prob_prokid_kidilact_sachet','var_prob_yomogi_caps','var_prob_wellgut_gg'],
  eczema: ['var_prob_wellgut_eczema'],
  omega: ['var_omega3_syrup','var_omega3_liposomeg'],
  omegaZinc: ['var_omega3_eurhovital_kids_zink'],
};
const aap = 'https://www.healthychildren.org/english/healthy-living/nutrition/pages/where-we-stand-vitamins.aspx';
const ods = 'https://ods.od.nih.gov/factsheets/';
const espghan = 'https://www.espghan.org/dam/jcr%3A299e3330-b1b6-4940-aa72-786501bffff1/2023_Probiotics_ESPGHAN.pdf';
const ironClinical = 'https://publications.aap.org/pediatrics/article/158/1/e2026077414/207901/';
const formulaPreparation = 'https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/preparation-and-storage.html';
type FAQ = { questionFa: string; answerFa: string };
type Profile = { audienceFa: string; faq: FAQ; sources: { label: string; url: string }[] };
const source = (label: string, url: string) => ({label,url});
const faq = (questionFa:string, answerFa:string):FAQ => ({questionFa,answerFa});
const profiles: Record<Topic, Profile> = {
  ad: {audienceFa:'شیرخوارانی که طبق برنامه مراقبت یا نظر پزشک به تأمین هم‌زمان ویتامین A و D نیاز دارند. مقدار دریافت از شیرخشک و سایر قطره‌ها نیز باید بررسی شود.',faq:faq('آیا همراه قطره D3 یا مولتی‌ویتامین بدهم؟','خودسرانه خیر؛ مجموع ویتامین A و D از همه منابع باید بررسی شود.'),sources:[source('NIH ODS — Vitamin A',ods+'VitaminA-Consumer/'),source('NIH ODS — Vitamin D',ods+'VitaminD-Consumer/')]},
  d3: {audienceFa:'کودکانی که طبق سن، تغذیه و برنامه مراقبت به تأمین ویتامین D نیاز دارند، بدون ضرورت افزودن ویتامین A از همین فرآورده.',faq:faq('یک قطره با یک میلی‌لیتر برابر است؟','خیر؛ غلظت محصولات متفاوت است. مقدار واحد IU و وسیله اندازه‌گیری همان بسته را با داروساز تطبیق دهید.'),sources:[source('NIH ODS — Vitamin D',ods+'VitaminD-Consumer/')]},
  adc: {audienceFa:'کودکانی که پس از بررسی تغذیه و سن، نیاز به همین ترکیب ویتامین‌های A، D و C دارند؛ نه صرفاً برای پیشگیری از سرماخوردگی.',faq:faq('برای تقویت ایمنی همه کودکان لازم است؟','خیر؛ مکمل اضافه در کودک سالم با تغذیه کافی ضرورت عمومی ندارد. دریافت هم‌زمان A و D را بررسی کنید.'),sources:[source('AAP — Vitamins',aap),source('NIH ODS — Vitamin A',ods+'VitaminA-Consumer/')]},
  iron: {audienceFa:'کودکانی که طبق برنامه مراقبت به آهن پیشگیرانه نیاز دارند یا کمبود آهن آنان با ارزیابی پزشک مشخص شده است. نوزاد نارس یا کم‌وزن برنامه اختصاصی نیاز دارد.',faq:faq('اگر کودک رنگ‌پریده یا کم‌اشتهاست، شروع کنم؟','این علائم به تنهایی کمبود آهن را اثبات نمی‌کنند. علت باید بررسی شود؛ دوز پیشگیری و درمان یکسان نیست. مصرف اتفاقی زیاد آهن نیازمند ارزیابی فوری است.'),sources:[source('NIH ODS — Iron',ods+'Iron-Consumer/')]},
  ironMulti: {audienceFa:'کودکانی که نیاز به آهن در آنان مشخص شده و ترکیب و شکل همین فرآورده، پس از بررسی برچسب، برای سن و نیاز تغذیه‌ای آنان مناسب تشخیص داده می‌شود.',faq:faq('می‌توانم آن را جایگزین قطره آهن یا مولتی‌ویتامین کنم؟','بدون تطبیق مقدار آهن عنصری، سایر ترکیبات و واحد مصرف، خیر؛ فرآورده‌های ترکیبی و ساده قابل جایگزینی حجمی نیستند.'),sources:[source('NIH ODS — Iron',ods+'Iron-Consumer/'),source('AAP — Vitamins',aap)]},
  multi: {audienceFa:'کودکانی با محدودیت غذایی، دریافت ناکافی بعضی ریزمغذی‌ها یا نیاز تشخیص‌داده‌شده به ترکیب مشخص. برای کودک سالم با رژیم متنوع، مصرف اضافی به طور معمول ضروری نیست.',faq:faq('آیا اشتها یا ایمنی کودک را حتماً بهتر می‌کند؟','خیر؛ اصلاح کمبود ممکن است مفید باشد اما مولتی‌ویتامین درمان تضمینی بدغذایی یا بیماری نیست. علت و رشد کودک را بررسی کنید.'),sources:[source('AAP — Vitamins',aap),source('AAP — Nutrition and immunity','https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Do-Kids-Really-Need-Vitamins-or-Supplements-to-Stay-Healthy-and-Boost-Immunity.aspx')]},
  zinc: {audienceFa:'کودکانی که کمبود یا دریافت ناکافی روی دارند، یا در شرایط بالینی مشخص طبق نظر پزشک به زینک نیاز دارند.',faq:faq('برای قد یا اشتها بدون بررسی می‌توان زینک داد؟','خیر؛ افزایش قد یا اشتها در کودک بدون کمبود تضمین نمی‌شود. مقدار روی عنصری، سن و مدت مصرف اهمیت دارد.'),sources:[source('NIH ODS — Zinc',ods+'Zinc-Consumer/')]},
  zincMulti: {audienceFa:'کودکانی که نیاز به روی و سایر ریزمغذی‌های همین ترکیب دارند؛ ابتدا مجموع دریافت از مولتی‌ویتامین، آهن و محصولات دیگر بررسی شود.',faq:faq('با شربت زینک یا مولتی‌ویتامین دیگر مصرف شود؟','ابتدا ترکیب همه محصولات بررسی شود؛ دریافت تکراری روی یا سایر ریزمغذی‌ها می‌تواند بیش از نیاز باشد.'),sources:[source('NIH ODS — Zinc',ods+'Zinc-Consumer/'),source('AAP — Vitamins',aap)]},
  calcium: {audienceFa:'کودکانی که دریافت کلسیم غذایی کافی ندارند یا پزشک نیاز اختصاصی به کلسیم و ترکیبات همراه تشخیص داده است.',faq:faq('مصرف آن قد کودک را بلندتر می‌کند؟','کلسیم برای سلامت استخوان لازم است، اما مصرف اضافه در کودک با دریافت کافی تضمین‌کننده افزایش قد نیست.'),sources:[source('NIH ODS — Calcium',ods+'Calcium-Consumer/')]},
  growth: {audienceFa:'کودکانی که نگرانی رشد دارند ابتدا باید از نظر روند قد و وزن، تغذیه و علت زمینه‌ای بررسی شوند. از اطلاعات موجود نمی‌توان گروهی با سود قطعی از این شربت تعیین کرد.',faq:faq('این شربت افزایش قد را تضمین می‌کند؟','خیر؛ نباید جایگزین ارزیابی نمودار رشد و علت کوتاهی قد شود. مصرف فقط پس از بررسی پزشک کودک.'),sources:[source('AAP — Short stature','https://www.healthychildren.org/English/health-issues/conditions/glands-growth-disorders/Pages/When-a-Child-Is-Unusually-Short.aspx')]},
  probiotic: {audienceFa:'کودکانی با وضعیت گوارشی مشخص که برای همان سویه، مقدار و مدت مصرف شواهد قابل‌قبول وجود دارد. همه پروبیوتیک‌ها برای همه علائم یکسان نیستند.',faq:faq('برای اسهال، کولیک یا همراه آنتی‌بیوتیک همه پروبیوتیک‌ها یکسان‌اند؟','خیر؛ شواهد به سویه و وضعیت بالینی وابسته است. در اسهال، جبران آب و املاح اولویت دارد؛ در کودک بدحال، نارس یا دارای نقص ایمنی مصرف خودسرانه مناسب نیست.'),sources:[source('ESPGHAN — Probiotics 2023',espghan)]},
  eczema: {audienceFa:'برای درمان اگزما، از نام تجاری این فرآورده نمی‌توان اثربخشی قطعی استنباط کرد. کودک مبتلا به اگزما نیازمند ارزیابی پوست و برنامه درمانی مناسب است.',faq:faq('جایگزین مرطوب‌کننده یا داروی اگزماست؟','خیر؛ پروبیوتیک جایگزین مراقبت پوستی و درمان تجویزشده نیست و سود اختصاصی این فرآورده باید جداگانه بررسی شود.'),sources:[source('AAP — Nutrition and immunity','https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Do-Kids-Really-Need-Vitamins-or-Supplements-to-Stay-Healthy-and-Boost-Immunity.aspx')]},
  omega: {audienceFa:'کودکانی با دریافت محدود منابع غذایی امگا-۳ که پس از ارزیابی تغذیه، نیاز به مکمل مشخص شده است.',faq:faq('برای هوش یا تمرکز همه کودکان لازم است؟','خیر؛ مصرف مکمل تضمین‌کننده افزایش هوش یا درمان مشکل تمرکز نیست. ترکیب EPA و DHA و نیاز فردی اهمیت دارند.'),sources:[source('NIH ODS — Omega-3',ods+'Omega3FattyAcids-Consumer/')]},
  omegaZinc: {audienceFa:'کودکانی که هم دریافت امگا-۳ و هم نیاز به روی در آنان بررسی شده و ترکیب همین محصول مناسب تشخیص داده شده است.',faq:faq('با شربت زینک دیگر می‌توان مصرف کرد؟','پیش از مصرف هم‌زمان مجموع روی همه مکمل‌ها را با داروساز بررسی کنید.'),sources:[source('NIH ODS — Omega-3',ods+'Omega3FattyAcids-Consumer/'),source('NIH ODS — Zinc',ods+'Zinc-Consumer/')]},
};

const nutritionSource = source('WHO — Complementary feeding', 'https://www.who.int/publications/i/item/9789240081864');
const honeySource = source('CDC — Foods to avoid', 'https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html');
const feedingSource = source('WHO — Infant and young child feeding','https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding');
const allergySource = source('ESPGHAN — Cow’s milk allergy, 2024','https://www.espghan.org/dam/jcr%3Aaaf17bec-ca96-403a-8677-eafc202bb35d/J%20pediatr%20gastroenterol%20nutr%20-%202024%20-%20Vandenplas%20-%20An%20ESPGHAN%20Position%20Paper%20on%20the%20Diagnosis%20Management%20and.pdf');
const nutritionProfiles: Record<string,Profile> = {
  var_food_cerelac_rice: {audienceFa:'شیرخوار آماده غذای کمکی از حدود ۶ ماهگی؛ در صورت تأیید ترکیبات بسته، برای تنوع غلات کنار شیر و غذاهای متنوع. در حساسیت به شیر، ترکیبات باید جداگانه بررسی شوند.',faq:faq('جایگزین شیر یا قطره آهن است؟','خیر؛ غذای کمکی جایگزین شیر یا مکمل تجویزشده نیست.'),sources:[nutritionSource]},
  var_food_cerelac_almond: {audienceFa:'شیرخوار آماده غذای کمکی از حدود ۶ ماهگی، در صورت سازگاری با ترکیبات بادام و شیر. سابقه حساسیت یا اگزمای شدید نیازمند بررسی است.',faq:faq('اگر کودک به مغزها حساسیت دارد چه کنم؟','قبل از مصرف با پزشک بررسی کنید؛ نام غله به معنی بی‌خطر بودن سایر ترکیبات نیست.'),sources:[nutritionSource]},
  var_food_truevital_rice_milk: {audienceFa:'شیرخوار آماده تغذیه تکمیلی از حدود ۶ ماهگی که ترکیبات برنج و شیر را تحمل می‌کند؛ در کنار شیر و غذاهای متنوع.',faq:faq('در حساسیت به پروتئین شیر گاو مناسب است؟','وجود شیر در ترکیبات ثبت شده است؛ بدون تأیید پزشک استفاده نشود.'),sources:[nutritionSource,allergySource]},
  var_food_cerelac_wheat_honey: {audienceFa:'کودک ۱۲ ماه به بالا، در صورت تطابق برچسب و تحمل ترکیبات گندم و شیر؛ نه برای شیرخوار زیر یک سال.',faq:faq('چرا برای زیر یک سال مجاز نیست؟','عسل در این سن خطر بوتولیسم شیرخوار دارد؛ حتی به مقدار کم به غذا اضافه نشود.'),sources:[nutritionSource,honeySource]},
  var_food_gainup_pediatric: {audienceFa:'کودک با دریافت انرژی ناکافی یا اختلال وزن‌گیری که پس از بررسی منحنی رشد و تغذیه، به مکمل غذایی نیاز دارد؛ سن دقیق طبق برچسب و نظر پزشک.',faq:faq('برای هر کودک بدغذا مناسب است؟','خیر؛ ابتدا علت و وضعیت رشد بررسی شود. مکمل جایگزین وعده‌های متنوع یا درمان علت زمینه‌ای نیست.'),sources:[feedingSource]},
  var_food_pediasure_complete: {audienceFa:'کودک بالای یک سال با نیاز تغذیه‌ای مشخص پس از ارزیابی دریافت غذا و رشد؛ مناسب بودن فرمول و آلرژن‌ها باید تأیید شود.',faq:faq('می‌توان به جای شیرخشک شیرخوار استفاده کرد؟','خیر؛ برای زیر یک سال استفاده نشود و جایگزینی غذای اصلی نیازمند برنامه تخصصی است.'),sources:[feedingSource]},
  var_form_aptamil_1: {audienceFa:'شیرخوار در محدوده سنی مرحله ۱ که به شیرخشک استاندارد نیاز دارد؛ برچسب و شرایط تغذیه کودک ملاک است.',faq:faq('آیا برای رفلاکس یا حساسیت شیر مناسب است؟','شیرخشک استاندارد درمان اختصاصی رفلاکس یا حساسیت به پروتئین شیر نیست؛ پزشک باید بررسی کند.'),sources:[feedingSource,allergySource]},
  var_form_nan_optipro_1: {audienceFa:'شیرخوار در محدوده سنی مرحله ۱ با نیاز به شیرخشک استاندارد؛ انتخاب برند به وضعیت تغذیه و تحمل کودک بستگی دارد.',faq:faq('می‌توان پیمانه برند قبلی را استفاده کرد؟','خیر؛ فقط پیمانه همین بسته و نسبت آب و پودر درج‌شده روی آن.'),sources:[feedingSource]},
  var_form_biomil_plus_1: {audienceFa:'شیرخوار در محدوده سنی مرحله ۱ با نیاز به شیرخشک استاندارد؛ ترکیب و مرحله دقیق بسته را بررسی کنید.',faq:faq('برای وزن‌گیری، پودر بیشتری اضافه کنم؟','خیر؛ تغییر خودسرانه نسبت آب و پودر خطرناک است. وزن‌گیری ناکافی نیازمند ارزیابی است.'),sources:[feedingSource]},
  var_form_aptamil_2: {audienceFa:'شیرخوار در محدوده سنی ثبت‌شده مرحله ۲ که همراه غذای کمکی به شیرخشک نیاز دارد؛ عبور از مرز سنی به تنهایی دلیل تغییر خودکار نیست.',faq:faq('از شش ماهگی حتماً باید برند یا مرحله را عوض کنم؟','تغییر را بر اساس برچسب، تغذیه و نظر متخصص بررسی کنید؛ صرف سن به معنی ضرورت تغییر برند نیست.'),sources:[nutritionSource]},
  var_form_supramil_2: {audienceFa:'شیرخوار در محدوده سنی مرحله ۲ با نیاز به شیرخشک، در کنار غذای کمکی مناسب سن.',faq:faq('آیا نسبت آماده‌سازی همه شیرخشک‌های مرحله ۲ یکسان است؟','خیر؛ فقط دستور و پیمانه همان بسته ملاک است.'),sources:[nutritionSource]},
  var_form_bebelac_ar: {audienceFa:'شیرخوارانی که پس از ارزیابی پزشکی، ممکن است از فرمول غلیظ‌شده ضدبرگشت سود ببرند؛ نه هر کودک با بی‌قراری یا استفراغ.',faq:faq('برای هر استفراغی می‌توان AR داد؟','خیر؛ استفراغ شدید، سبز، خونی یا همراه بدحالی نیاز به ارزیابی فوری دارد. انتخاب AR با پزشک است.'),sources:[feedingSource]},
  var_form_nan_ha_1: {audienceFa:'شیرخوارانی که پزشک پس از بررسی، فرمول نیمه‌هیدرولیزشده را برای شرایط آنان انتخاب کرده است؛ این نوع درمان آلرژی پروتئین شیر گاو نیست.',faq:faq('آیا HA همان شیرخشک درمانی eHF است؟','خیر؛ هیدرولیز جزئی با هیدرولیز گسترده یکسان نیست و برای درمان آلرژی پروتئین شیر گاو توصیه نمی‌شود.'),sources:[allergySource]},
  var_form_bebelac_lf: {audienceFa:'شیرخوارانی که پزشک نیاز مشخص به فرمول بدون لاکتوز تشخیص داده است. این رکورد چند برند را نمایندگی می‌کند؛ بسته واقعی باید جداگانه تطبیق داده شود.',faq:faq('بدون لاکتوز یعنی بدون پروتئین شیر؟','خیر؛ لاکتوز قند شیر است و حذف آن به معنی حذف پروتئین شیر نیست. در آلرژی به پروتئین شیر، انتخاب درمانی با پزشک است.'),sources:[allergySource]},
};

export function buildSupplementProductCounseling(variant: IranianPharmacyProductVariant) {
  const topic = (Object.keys(idsByTopic) as Topic[]).find(key=>idsByTopic[key].includes(variant.id));
  const profile = topic ? profiles[topic] : nutritionProfiles[variant.id];
  if (!topic && !Object.hasOwn(nutritionProfiles, variant.id)) return null;
  if (!profile) return null;
  const specific: FAQ[] = [];
  const extraSources: Profile['sources'] = [];
  if (variant.id === 'var_vit_d3_pediabest_30') extraSources.push(source('کیان سلامت پایدار — قطره ویتامین D3 پدیابست',"https://www.kiansalamat.com/%D9%82%D8%B7%D8%B1%D9%87-%D9%88%DB%8C%D8%AA%D8%A7%D9%85%DB%8C%D9%86-%D8%AF3-%D9%BE%D8%AF%DB%8C%D8%A7%D8%A8%D8%B3%D8%AA/"));
  if (topic === 'iron' || topic === 'ironMulti') {
    specific.push(faq('سیاه شدن مدفوع یا یبوست بعد از مصرف آهن طبیعی است؟','تیره شدن مدفوع و یبوست می‌توانند از عوارض آهن خوراکی باشند. اگر کودک درد شدید، خون در مدفوع، استفراغ مکرر یا بدحالی دارد، ارزیابی پزشکی لازم است. مقدار مصرف را خودسرانه تغییر ندهید.'));
    extraSources.push(source('AAP — Iron deficiency and iron deficiency anemia, 2026',ironClinical));
  }
  if (variant.id === 'var_iron_sideral') specific.push(faq('بعد از ترکیب پودر و حلال، بطری را کجا بگذارم؟','شرایط پس از آماده‌سازی را از بروشور همین بسته بررسی کنید. رجیستری فعلی مانو نگهداری در یخچال و مدت محدود پس از ترکیب را ثبت کرده است؛ برچسب سری ساخت ملاک است.'));
  if (variant.id === 'var_iron_liposofer_forte') specific.push(faq('فورت و معمولی را با تعداد قطره یکسان بدهم؟','خیر؛ غلظت آهن عنصری فورت و معمولی در رجیستری متفاوت است. دوز و وسیله اندازه‌گیری را با داروساز و برچسب تطبیق دهید.'));
  if (variant.id === 'var_prob_yomogi_caps') specific.push(faq('آیا برای اسهال همراه آنتی‌بیوتیک کاربرد دارد؟','برای مخمر ساکارومایسس بولاردی در برخی وضعیت‌های گوارشی شواهد وجود دارد، اما ضرورت مصرف و مقدار آن باید بررسی شود. محلول جبران آب و املاح در اسهال اولویت دارد. در نقص ایمنی شدید یا وجود کاتتر وریدی مرکزی مصرف نشود.'));
  if (variant.id === 'var_prob_wellgut_gg') specific.push(faq('وجود GG در نام محصول یعنی برای اسهال حتماً مؤثر است؟','خیر؛ نام تجاری کافی نیست. شناسه دقیق سویه، تعداد میکروارگانیسم زنده، شرایط نگهداری و شواهد همان کاربرد باید روی برچسب و منابع بررسی شوند.'));
  if (variant.id.startsWith('var_form_')) {
    specific.push(faq('باقی‌مانده شیر آماده‌شده را برای وعده بعد نگه دارم؟','باقی‌مانده شیشه پس از شیر خوردن دور ریخته شود. طبق راهنمای CDC شیر آماده حداکثر تا دو ساعت پس از آماده‌سازی و یک ساعت از شروع تغذیه مصرف می‌شود؛ دستور اختصاصی فرآورده و توصیه پزشک برای کودک پرخطر نیز رعایت شود.'));
    extraSources.push(source('CDC — Infant formula preparation and storage',formulaPreparation));
  }
  if (variant.id === 'var_vit_ad_eurhovital') specific.push(faq('با سایر قطره‌های A+D حجم یکسان دارد؟','در رجیستری مانو مقدار D3 این محصول با بعضی قطره‌های A+D متفاوت ثبت شده است. برچسب همین بسته را بررسی کنید؛ حجم محصول دیگر را تکرار نکنید.'));
  if (variant.id === 'var_zinc_razak_10mg_syrup') specific.push(faq('با شربت ۵ میلی‌گرم در ۵ میلی‌لیتر رازک یکسان است؟','خیر؛ نسخه ۱۰ میلی‌گرمی در حجم یکسان دو برابر ماده مؤثره دارد. حجم را فقط پس از تأیید داروساز تغییر دهید.'));
  if (variant.id === 'var_iron_feroglobin') specific.push(faq('برای شیرخوار زیر یک سال مناسب است؟','خیر؛ در رجیستری این محصول وجود عسل ثبت شده است و برای زیر یک سال نباید مصرف شود. برچسب را نیز بررسی کنید.'));
  if (variant.id === 'var_vit_d3_dearbear' || variant.id === 'var_multi_dearbear_gummies') specific.push(faq('پاستیل را مانند خوراکی آزاد بدهم؟','خیر؛ مکمل است، نه شکلات یا آب‌نبات. توانایی جویدن، سن درج‌شده و مقدار تجویزشده را بررسی و دور از دسترس کودک نگهداری کنید.'));
  if (variant.id === 'var_prob_yomogi_caps') specific.push(faq('کودک کوچک می‌تواند کپسول را کامل ببلعد؟','اگر توانایی بلع ندارد، کپسول کامل خطر خفگی دارد؛ نحوه استفاده از محتویات فقط مطابق برچسب و نظر داروساز تعیین شود.'));
  return {
    productId: variant.id,
    ageRangeFa: variant.ageRangeFa,
    audienceFa: profile.audienceFa,
    sources: [...profile.sources, ...extraSources],
    faqs: [
      ...specific,
      profile.faq,
      faq('واحد اندازه‌گیری همین فرآورده چیست؟',variant.servingUnitFa + (variant.elementalPerMlFa ? '؛ مقدار ثبت‌شده: '+variant.elementalPerMlFa : '') + '؛ قبل از مصرف با برچسب واقعی تطبیق دهید.'),
      faq('روش و زمان مصرف ثبت‌شده چیست؟',variant.howToUseFa+' '+variant.timingFa),
      faq('هم‌زمان با سایر مکمل‌ها یا داروها چطور؟',variant.overlapWarningFa || 'فهرست داروها و مکمل‌های کودک را با داروساز مرور کنید؛ نبود هشدار ثبت‌شده به معنی نبود تداخل نیست.'),
      faq('شرایط نگهداری و احتیاط چیست؟',variant.storageOrSafetyNoteFa+(variant.openedShelfLifeFa?' '+variant.openedShelfLifeFa:'')),
    ],
  };
}
