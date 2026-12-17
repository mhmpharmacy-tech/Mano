import type { IranianPharmacyProductVariant } from '../data/iranianPediatricCatalog.ts';

// Educational review draft: exact product IDs, not inferred from marketing names.
// Clinical sources below support ingredient-level context, not verification of the Iranian label.
type Topic = 'ad' | 'd3' | 'adc' | 'iron' | 'ironMulti' | 'multi' | 'zinc' | 'zincMulti' | 'calcium' | 'growth' | 'probiotic' | 'eczema' | 'omega' | 'omegaZinc';
const idsByTopic: Record<Topic, readonly string[]> = {
  ad: ['var_vit_ad_drops','var_vit_ad_adokid','var_vit_ad_vivakids','var_vit_ad_camvit','var_vit_ad_pediabest','var_vit_ad_dayonix','var_vit_ad_hph','var_vit_ad_eurhovital'],
  d3: ['var_vit_d3_drops','var_vit_d3_dearbear'],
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
const espghan = 'https://www.espghan.org/knowledge-center/publications/Gastroenterology/2023-Synbiotics-in-the-Management-of-Pediatric-Gastrointestinal-Disorders0';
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

export function buildSupplementProductCounseling(variant: IranianPharmacyProductVariant) {
  const topic = (Object.keys(idsByTopic) as Topic[]).find(key=>idsByTopic[key].includes(variant.id));
  if (!topic) return null;
  const profile = profiles[topic];
  const specific: FAQ[] = [];
  if (variant.id === 'var_vit_ad_eurhovital') specific.push(faq('با سایر قطره‌های A+D حجم یکسان دارد؟','در رجیستری مانو مقدار D3 این محصول با بعضی قطره‌های A+D متفاوت ثبت شده است. برچسب همین بسته را بررسی کنید؛ حجم محصول دیگر را تکرار نکنید.'));
  if (variant.id === 'var_zinc_razak_10mg_syrup') specific.push(faq('با شربت ۵ میلی‌گرم در ۵ میلی‌لیتر رازک یکسان است؟','خیر؛ نسخه ۱۰ میلی‌گرمی در حجم یکسان دو برابر ماده مؤثره دارد. حجم را فقط پس از تأیید داروساز تغییر دهید.'));
  if (variant.id === 'var_iron_feroglobin') specific.push(faq('برای شیرخوار زیر یک سال مناسب است؟','خیر؛ در رجیستری این محصول وجود عسل ثبت شده است و برای زیر یک سال نباید مصرف شود. برچسب را نیز بررسی کنید.'));
  if (variant.id === 'var_vit_d3_dearbear' || variant.id === 'var_multi_dearbear_gummies') specific.push(faq('پاستیل را مانند خوراکی آزاد بدهم؟','خیر؛ مکمل است، نه شکلات یا آب‌نبات. توانایی جویدن، سن درج‌شده و مقدار تجویزشده را بررسی و دور از دسترس کودک نگهداری کنید.'));
  if (variant.id === 'var_prob_yomogi_caps') specific.push(faq('کودک کوچک می‌تواند کپسول را کامل ببلعد؟','اگر توانایی بلع ندارد، کپسول کامل خطر خفگی دارد؛ نحوه استفاده از محتویات فقط مطابق برچسب و نظر داروساز تعیین شود.'));
  return {
    productId: variant.id,
    ageRangeFa: variant.ageRangeFa,
    audienceFa: profile.audienceFa,
    sources: profile.sources,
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
