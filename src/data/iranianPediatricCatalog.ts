import {
  EXTENDED_BATH_SKIN_VARIANTS,
  EXTENDED_DIAPER_VARIANTS,
  EXTENDED_HYGIENE_CATALOGS,
  EXTENDED_ORAL_TEETH_VARIANTS,
} from './iranianPediatricHygieneExtended.ts';

export interface PediatricIngredientRow {
  nameFa: string;
  amountPerDoseFa: string;
  roleOrNoteFa: string;
}

export interface IranianPharmacyProductVariant {
  id: string;
  nameFa: string;
  brandMakerFa: string;
  dosageFormFa: string;
  ageRangeFa: string;
  photoPath: string;
  servingUnitFa: string;
  elementalPerMlFa?: string;
  openedShelfLifeFa?: string;
  ingredients: PediatricIngredientRow[];
  highlightsFa: string[];
  howToUseFa: string;
  timingFa: string;
  storageOrSafetyNoteFa: string;
  overlapWarningFa?: string;
  searchAliases: string;
}

export interface IranianGuideProductCatalog {
  formsBadgeFa: string;
  timingHeadlineFa: string;
  timingDetailsFa: string;
  variants: IranianPharmacyProductVariant[];
}

export interface IranianCompareCategory {
  id: string;
  labelFa: string;
  isHygiene: boolean;
  variants: IranianPharmacyProductVariant[];
}

export const IRANIAN_GUIDE_CATALOGS: Record<string, IranianGuideProductCatalog> = {
  supp_vit_ad_d3: {
    formsBadgeFa: 'قطره A+D و D3 (الحاوی، پدیابست، دانا)',
    timingHeadlineFa: 'صبح یا ظهر، همراه وعده شیر یا غذا',
    timingDetailsFa:
      'ویتامین‌های A و D محلول در چربی هستند؛ مصرف روزانه در یک ساعت ثابت (ترجیحاً صبح یا ظهر) همراه یا بلافاصله پس از وعده شیر یا غذای کودک جذب بهتری دارد و احتمال فراموشی را کم می‌کند.',
    variants: [
      {
        id: 'var_vit_ad_drops',
        nameFa: 'قطره ویتامین A+D نوزادان (الحاوی / داروپخش / شهاب)',
        brandMakerFa: 'تولید استاندارد داروخانه‌ای ایران',
        dosageFormFa: 'قطره خوراکی',
        ageRangeFa: '۱۵ روزگی تا ۲ سال',
        photoPath: '/assets/images/img_supp_vit_d3.jpg',
        servingUnitFa: 'حجم مبنا باید از برچسب دقیق فرآورده تعیین شود؛ ضریب عمومی قطره وجود ندارد.',
        elementalPerMlFa: '۴۰۰ IU D3 + ۱۵۰۰ IU A در ۱ mL',
        ingredients: [
          { nameFa: 'ویتامین A (رتینیل پالمیتات)', amountPerDoseFa: '۱۵۰۰ واحد (IU)', roleOrNoteFa: 'حمایت از بینایی، مخاط و ایمنی' },
          { nameFa: 'ویتامین D3 (کوله‌کلسیفرول)', amountPerDoseFa: '۴۰۰ واحد (IU)', roleOrNoteFa: 'جذب کلسیم و پیشگیری از راشیتیسم' },
        ],
        highlightsFa: ['مطابق برنامه کشوری نوزادان', 'قطره‌چکان مدرج', 'دور از نور نگهداری شود'],
        howToUseFa:
          'مقدار تجویزی را فقط بر اساس غلظت و وسیله مدرج همان فرآورده با داروساز تطبیق دهید.',
        timingFa: 'یک‌بار در روز، صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا.',
        storageOrSafetyNoteFa: 'در جای خشک و خنک (زیر ۲۵ درجه) و دور از نور مستقیم نگهداری شود.',
        overlapWarningFa: 'هشدار هم‌پوشانی: هم‌زمان با قطره مولتی‌ویتامین یا قطره آدزیر حاوی A+D مصرف نشود.',
        searchAliases: 'قطره آ د اد A+D الحاوی داروپخش شهاب نوزاد',
      },
      {
        id: 'var_vit_d3_drops',
        nameFa: 'قطره ویتامین D3 خالص کودک (پدیابست / ویتان / دانا)',
        brandMakerFa: 'برندهای رایج داروخانه‌ای ایران',
        dosageFormFa: 'قطره خوراکی',
        ageRangeFa: '۱۵ روزگی تا ۶ سال',
        photoPath: '/assets/images/img_supp_vit_d3.jpg',
        servingUnitFa: 'در هر دوز مرجع روی برچسب (۱ میلی‌لیتر یا ۱ قطره)',
        elementalPerMlFa: '۴۰۰ IU D3 در ۱ mL یا ۱ قطره (برچسب چک شود)',
        ingredients: [
          { nameFa: 'ویتامین D3 خالص (Cholecalciferol)', amountPerDoseFa: '۴۰۰ واحد (IU)', roleOrNoteFa: 'بدون ویتامین A؛ مناسب شیرخشک غنی‌شده' },
          { nameFa: 'پایه روغنی MCT / خوراکی', amountPerDoseFa: 'کمک به جذب محلول در چربی', roleOrNoteFa: 'فاقد قند و رنگ مصنوعی' },
        ],
        highlightsFa: ['فاقد ویتامین A اضافی', 'مناسب شیرخشک غنی‌شده', 'بررسی غلظت روی جعبه ضروری'],
        howToUseFa:
          'برخی برندها ۴۰۰ واحد را در ۱ قطره و برخی در ۱ میلی‌لیتر دارند؛ تنها با قطره‌چکان اختصاصی همان بطری اندازه‌گیری شود و با پزشک یا داروساز هماهنگ شود.',
        timingFa: 'یک‌بار در روز در ساعت ثابت، بلافاصله پس از شیر یا وعده اصلی غذا.',
        storageOrSafetyNoteFa: 'از نگهداری در محیط گرم یا نور مستقیم خودداری کنید تا پایداری ویتامین D حفظ شود.',
        overlapWarningFa: 'دقت حیاتی: پیش از چکاندن، برچسب «۴۰۰ IU در ۱ قطره» یا «۴۰۰ IU در ۱ میلی‌لیتر» را حتماً چک کنید.',
        searchAliases: 'ویتامین دی۳ D3 پدیابست ویتان دانا قطره دی',
      },
    ],
  },
  supp_iron: {
    formsBadgeFa: 'قطره و شربت آهن (سیدرال، لیپوزوفر، فروفورت، پدیابست، فروگلوبین)',
    timingHeadlineFa: 'قطره معمولی: بین وعده‌ها با ۱–۲ ساعت فاصله از شیر • شربت: پس از ناهار یا شام',
    timingDetailsFa:
      'قطره‌های آهن معمولی بین دو وعده غذایی (۱ ساعت قبل یا ۲ ساعت بعد از شیر، ماست و چای) بیشترین جذب را دارند. فرم‌های لیپوزومال/سوکروزومیال (سیدرال، لیپوزوفر، فروفورت) تداخل کمتری با غذا دارند و شربت‌های ترکیبی (فروگلوبین) پس از وعده اصلی معده را کمتر تحریک می‌کنند.',
    variants: [
      {
        id: 'var_iron_sideral',
        nameFa: 'قطره آهن سیدرال گوچه (SiderAL Gocce)',
        brandMakerFa: 'فارمانوترا • عرضه داروخانه‌ای ایران',
        dosageFormFa: 'قطره سوکروزومیال',
        ageRangeFa: '۶ تا ۲۴ ماه (و زیر ۳ سال)',
        photoPath: '/assets/images/products/sideral-gocce.webp',
        servingUnitFa: 'در هر ۱ میلی‌لیتر (۱۰ قطره)',
        elementalPerMlFa: '۷ mg آهن خالص در ۱ mL',
        openedShelfLifeFa: 'پس از ترکیب: تا ۳۰ روز در یخچال',
        ingredients: [
          { nameFa: 'آهن المنتال سوکروزومیال (Sucrosomial Iron)', amountPerDoseFa: '۷ میلی‌گرم', roleOrNoteFa: 'پوشش محافظ؛ جذب بالا بدون تماس مستقیم با دندان' },
          { nameFa: 'ماده کمکی محافظ گوارش', amountPerDoseFa: 'فاقد گلوتن', roleOrNoteFa: 'حداقل دل‌درد، یبوست و طعم فلزی' },
        ],
        highlightsFa: ['بدون سیاهی دندان', 'تحمل گوارشی بسیار بالا', '۷ mg آهن در ۱ mL'],
        howToUseFa:
          'پس از ترکیب ساشه پودر در بطری حلال طبق بروشور، پیش از هر مصرف خوب تکان دهید؛ مقدار تجویزشده توسط پزشک را با قطره‌چکان مدرج مستقیم یا با کمی آب بدهید.',
        timingFa: 'در یک ساعت ثابت از روز؛ تداخل بسیار کمتری با شیر و غذا دارد.',
        storageOrSafetyNoteFa: 'پس از آماده‌سازی در یخچال (۴ تا ۸ درجه) نگهداری و معمولاً ظرف ۳۰ روز مصرف شود.',
        overlapWarningFa: 'توجه به غلظت: هر ۱ میلی‌لیتر ۷ میلی‌گرم آهن دارد (کمتر از فروفورت ۱۵ میلی‌گرمی)؛ تعداد قطره را خودسرانه برابر نگیرید.',
        searchAliases: 'سیدرال Sideral Gocce آهن لیپوزومال سوکروزومیال بدون سیاهی دندان',
      },
      {
        id: 'var_iron_liposofer',
        nameFa: 'قطره آهن لیپوزوفر (Liposofer)',
        brandMakerFa: 'تحت لیسانس • عرضه داروخانه‌ای ایران',
        dosageFormFa: 'قطره لیپوزومال',
        ageRangeFa: '۶ تا ۲۴ ماه (شربت: ۱ سال+)',
        photoPath: '/assets/images/img_prod_iron_liposomal.jpg',
        servingUnitFa: 'در هر ۱ میلی‌لیتر',
        elementalPerMlFa: '۷ mg آهن خالص در ۱ mL',
        ingredients: [
          { nameFa: 'آهن المنتال لیپوزومال (فریک پیروفسفات)', amountPerDoseFa: '۷ میلی‌گرم', roleOrNoteFa: 'جذب ملایم با حداقل تغییر رنگ دندان' },
          { nameFa: 'طعم‌دهنده ملایم تافی', amountPerDoseFa: 'فاقد الکل و گلوتن', roleOrNoteFa: 'پذیرش آسان‌تر در شیرخواران بدغذا' },
        ],
        highlightsFa: ['طعم تافی کودک‌پسند', 'حداقل لک دندانی', '۷ mg آهن در ۱ mL'],
        howToUseFa:
          'شیشه را پیش از مصرف کامل تکان دهید و فقط با قطره‌چکان مدرج داخل جعبه اندازه بگیرید. طعم ملایم‌تر و احتمال بسیار کمتری برای تغییر رنگ دندان دارد.',
        timingFa: 'با معده خالی یا پر قابل مصرف است؛ برای جذب ایده‌آل‌تر با فاصله از لبنیات یا همراه کمی ویتامین C داده شود.',
        storageOrSafetyNoteFa: 'در دمای اتاق زیر ۲۵ درجه و کاملاً دور از دسترس کودک نگهداری شود.',
        searchAliases: 'لیپوزوفر Liposofer قطره آهن شربت آهن لیپوزومال تافی',
      },
      {
        id: 'var_iron_ferrofort',
        nameFa: 'قطره آهن فروفورت (FerroFort — دکتر عبیدی)',
        brandMakerFa: 'داروسازی دکتر عبیدی • ایران',
        dosageFormFa: 'قطره لیپوزومال + ویتامین C',
        ageRangeFa: '۶ تا ۲۴ ماه',
        photoPath: '/assets/images/products/ferro-fort-children.webp',
        servingUnitFa: 'در هر ۱ میلی‌لیتر',
        elementalPerMlFa: '۱۵ mg آهن خالص در ۱ mL',
        ingredients: [
          { nameFa: 'آهن المنتال لیپوزومال', amountPerDoseFa: '۱۵ میلی‌گرم', roleOrNoteFa: 'غلظت بالاتر نسبت به سیدرال/لیپوزوفر (۱۵ در برابر ۷ mg)' },
          { nameFa: 'ویتامین C (آسکوربیک اسید)', amountPerDoseFa: '۲۵ میلی‌گرم', roleOrNoteFa: 'افزایش جذب روده‌ای آهن' },
        ],
        highlightsFa: ['۱۵ mg آهن در ۱ mL', 'حاوی ویتامین C', 'طعم توت‌فرنگی'],
        howToUseFa:
          'مقدار تعیین‌شده را با وسیله مدرج اختصاصی، آهسته به سمت داخل گونه کودک نیمه‌نشسته بدهید؛ مراقبت دهان متناسب با سن انجام شود.',
        timingFa: 'بین دو وعده غذایی با ۱ تا ۲ ساعت فاصله از شیر، ماست و چای؛ در صورت دل‌درد، کمی پس از غذا.',
        storageOrSafetyNoteFa: 'در دمای زیر ۲۵ درجه و دور از دسترس کودک؛ تیره شدن رنگ مدفوع طبیعی است.',
        overlapWarningFa: 'هشدار غلظت: هر ۱ mL فروفورت ۱۵ mg آهن دارد (بیش از دو برابر سیدرال و لیپوزوفر)؛ حجم دوز را حتماً با پزشک یا داروساز تطبیق دهید.',
        searchAliases: 'فروفورت Ferrofort عبیدی قطره آهن لیپوزومال ۱۵ میلی گرم',
      },
      {
        id: 'var_iron_pediabest',
        nameFa: 'قطره آهن پدیابست (PediaBest Iron)',
        brandMakerFa: 'پدیابست • داروخانه‌ای ایران',
        dosageFormFa: 'قطره لیپوزومال',
        ageRangeFa: '۶ تا ۲۴ ماه',
        photoPath: '/assets/images/products/pediabest-iron.webp',
        servingUnitFa: 'در هر ۱ میلی‌لیتر',
        elementalPerMlFa: '۷ mg آهن خالص در ۱ mL',
        ingredients: [
          { nameFa: 'آهن المنتال لیپوزومال', amountPerDoseFa: '۷ میلی‌گرم', roleOrNoteFa: 'جذب ملایم بدون سیاهی دندان' },
          { nameFa: 'ویتامین E', amountPerDoseFa: '۳ میلی‌گرم', roleOrNoteFa: 'پایداری فرمولاسیون و آنتی‌اکسیدان' },
        ],
        highlightsFa: ['فاقد گلوتن و الکل', '۷ mg آهن در ۱ mL', 'عوارض گوارشی کم'],
        howToUseFa:
          'پیش از مصرف تکان دهید و تنها با قطره‌چکان مدرج جعبه اندازه بگیرید؛ پس از مصرف چند قاشق آب به کودک بدهید.',
        timingFa: 'روزانه در ساعت ثابت، ترجیحاً با فاصله ۱ ساعته از شیر و ماست.',
        storageOrSafetyNoteFa: 'در جای خشک و خنک (زیر ۲۵ درجه) نگهداری شود.',
        overlapWarningFa:
          'تمایز ضروری با مدل Forte: قطره پدیابست ساده ۷ mg/mL آهن دارد، در حالی که PediaBest Iron Forte غلظت ۱۵ mg/mL دارد (بیش از دو برابر). پیش از دادن دارو، ساده یا Forte بودن بطری را با داروساز چک کنید.',
        searchAliases: 'پدیابست آهن PediaBest Iron Forte قطره لیپوزومال',
      },
      {
        id: 'var_iron_feroglobin',
        nameFa: 'شربت آهن فروگلوبین (Feroglobin — ویتابیوتیکس)',
        brandMakerFa: 'ویتابیوتیکس • داروخانه‌ای ایران',
        dosageFormFa: 'شربت خوراکی (با عسل و مالت)',
        ageRangeFa: '۱ تا ۱۲ سال',
        photoPath: '/assets/images/img_prod_iron_syrup.jpg',
        servingUnitFa: 'در هر ۵ میلی‌لیتر (۱ پیمانه)',
        elementalPerMlFa: '۱٫۴ mg آهن + ۱ mg زینک در ۱ mL',
        ingredients: [
          { nameFa: 'آهن المنتال (کمپلکس ملایم)', amountPerDoseFa: '۷ میلی‌گرم', roleOrNoteFa: 'کمک به خون‌سازی و رفع خستگی' },
          { nameFa: 'زینک (روی)', amountPerDoseFa: '۵ میلی‌گرم', roleOrNoteFa: 'حمایت از رشد و سیستم ایمنی' },
          { nameFa: 'اسید فولیک و ویتامین B12', amountPerDoseFa: '۱۵۰ mcg فولیک + ۵ mcg B12', roleOrNoteFa: 'ضروری برای ساخت گلبول قرمز' },
          { nameFa: 'ویتامین‌های B1، B2، B6 و مس', amountPerDoseFa: 'B-Complex + 0.2 mg مس', roleOrNoteFa: 'تکمیل متابولیسم انرژی و جذب آهن' },
        ],
        highlightsFa: ['مناسب ۱ سال به بالا', 'حاوی زینک و B-Complex', 'حاوی عسل (منع زیر ۱ سال)'],
        howToUseFa:
          'بطری را پیش از مصرف خوب تکان دهید و مقدار تجویزی را تنها با سرنگ خوراکی یا پیمانه مدرج (نه قاشق خانگی) بدهید؛ پس از مصرف کمی آب بنوشد.',
        timingFa: 'بلافاصله پس از وعده اصلی غذا (ناهار یا شام) برای کاهش تهوع؛ ۱ تا ۲ ساعت فاصله از لبنیات و چای.',
        storageOrSafetyNoteFa: 'در دمای زیر ۲۵ درجه و دور از دسترس کودک نگهداری شود.',
        overlapWarningFa: 'هشدار سنی و هم‌پوشانی: به دلیل وجود عسل برای زیر ۱ سال ممنوع است و با مولتی‌ویتامین آهن‌دار/زینک جداگانه هم‌زمان نشود.',
        searchAliases: 'فروگلوبین Feroglobin شربت آهن کودکان ویتابیوتیکس عسل',
      },
    ],
  },
  supp_zinc_multi: {
    formsBadgeFa: 'مولتی‌ویتامین و زینک (پدیابست، آدزیر، سانستول، میم، زینک سولفات)',
    timingHeadlineFa: 'صبح پس از صبحانه یا ظهر همراه ناهار (پرهیز از مصرف شبانه)',
    timingDetailsFa:
      'قطره و شربت‌های مولتی‌ویتامین به دلیل وجود ویتامین‌های محلول در چربی (A، D، E) همراه غذا بهتر جذب می‌شوند و به علت ویتامین‌های گروه B بهتر است صبح یا ظهر داده شوند تا خواب شب کودک سبک نشود. مکمل زینک با آهن و کلسیم ۱ تا ۲ ساعت فاصله داشته باشد.',
    variants: [
      {
        id: 'var_multi_pediabest_drops',
        nameFa: 'قطره مولتی‌ویتامین پدیابست (PediaBest Multivitamin)',
        brandMakerFa: 'پدیابست • داروخانه‌ای ایران',
        dosageFormFa: 'قطره خوراکی',
        ageRangeFa: '۱۵ روزگی تا ۲ سال',
        photoPath: '/assets/images/img_supp_zinc_multi.jpg',
        servingUnitFa: 'در هر ۱ میلی‌لیتر',
        elementalPerMlFa: '۴۰۰ IU D3 + ۱۵۰۰ IU A در ۱ mL',
        ingredients: [
          { nameFa: 'ویتامین A و ویتامین D3', amountPerDoseFa: '۱۵۰۰ IU A + ۴۰۰ IU D3', roleOrNoteFa: 'تأمین کامل نیاز پایه روزانه نوزاد' },
          { nameFa: 'ویتامین C', amountPerDoseFa: '۳۵ میلی‌گرم', roleOrNoteFa: 'حمایت از ایمنی و کمک به جذب آهن' },
          { nameFa: 'ویتامین E و گروه B (B1, B2, B3, B6)', amountPerDoseFa: 'مقادیر استاندارد شیرخوار', roleOrNoteFa: 'کمک به رشد و متابولیسم انرژی' },
        ],
        highlightsFa: ['جایگزین کامل قطره A+D', 'فاقد الکل و پارابن', 'مصرف صبح یا ظهر'],
        howToUseFa:
          'پیش از مصرف بطری را به‌آرامی تکان دهید؛ دوز مرجع رایج بروشور معمولاً ۱ میلی‌لیتر در روز با قطره‌چکان مدرج خود جعبه.',
        timingFa: 'صبح یا ظهر همراه یا بلافاصله پس از شیر یا غذا؛ از مصرف در عصر و شب پرهیز شود.',
        storageOrSafetyNoteFa: 'در جای خشک و خنک و دور از نور نگهداری شود.',
        overlapWarningFa: 'هشدار هم‌پوشانی: دارای ۱۵۰۰ IU ویتامین A و ۴۰۰ IU ویتامین D3 است؛ هم‌زمان با قطره A+D داده نشود.',
        searchAliases: 'پدیابست Pediabest قطره مولتی ویتامین نوزاد',
      },
      {
        id: 'var_multi_adzir',
        nameFa: 'قطره آدزیر (Adzir — ویتان)',
        brandMakerFa: 'ویتان • داروخانه‌ای ایران',
        dosageFormFa: 'قطره ترکیبی A+D + آهن + زینک',
        ageRangeFa: '۶ تا ۲۴ ماه',
        photoPath: '/assets/images/img_supp_zinc_multi.jpg',
        servingUnitFa: 'در هر ۱ میلی‌لیتر',
        elementalPerMlFa: '۱۵ mg آهن + ۵ mg زینک + ۴۰۰ IU D3 در ۱ mL',
        ingredients: [
          { nameFa: 'آهن المنتال (فریک آمونیوم سیترات)', amountPerDoseFa: '۱۵ میلی‌گرم', roleOrNoteFa: 'تأمین کامل آهن روزانه ۶ تا ۲۴ ماه' },
          { nameFa: 'ویتامین A و ویتامین D3', amountPerDoseFa: '۱۵۰۰ IU A + ۴۰۰ IU D3', roleOrNoteFa: 'تأمین کامل نیاز پایه A+D' },
          { nameFa: 'زینک المنتال (روی)', amountPerDoseFa: '۵ میلی‌گرم', roleOrNoteFa: 'حمایت از ایمنی و رشد جسمی' },
        ],
        highlightsFa: ['۴ مکمل در ۱ قطره', '۱۵ mg آهن + ۵ mg زینک', 'صرفه‌جویی در تعداد قطره'],
        howToUseFa:
          'مقدار تعیین‌شده را با وسیله مدرج اختصاصی، آهسته به سمت داخل گونه کودک نیمه‌نشسته بدهید؛ مراقبت دهان متناسب با سن انجام شود.',
        timingFa: 'صبح یا ظهر بلافاصله پس از وعده غذایی (معده پر) برای کاهش ناراحتی معده.',
        storageOrSafetyNoteFa: 'در جای خشک و خنک (زیر ۲۵ درجه) و کاملاً دور از دسترس کودک نگهداری شود.',
        overlapWarningFa: 'هشدار حیاتی: آدزیر هم A+D و هم ۱۵ mg آهن دارد؛ هم‌زمان با قطره A+D یا قطره آهن جداگانه بدون دستور پزشک ممنوع است.',
        searchAliases: 'آدزیر Adzir ویتان قطره مولتی ویتامین آهن دار زینک',
      },
      {
        id: 'var_multi_sanostol',
        nameFa: 'شربت مولتی‌ویتامین سانستول (Sanostol)',
        brandMakerFa: 'عرضه استاندارد داروخانه‌ای ایران',
        dosageFormFa: 'شربت خوراکی (ساده یا آهن‌دار)',
        ageRangeFa: '۱ تا ۶ سال به بالا',
        photoPath: '/assets/images/img_prod_multi_syrup.jpg',
        servingUnitFa: 'در هر ۵ میلی‌لیتر (۱ پیمانه)',
        elementalPerMlFa: '۲۰ IU D3 + ۲۴۰ IU A در ۱ mL',
        ingredients: [
          { nameFa: 'ویتامین A و ویتامین D3', amountPerDoseFa: '۱۲۰۰ IU A + ۱۰۰ IU D3', roleOrNoteFa: 'نسخه پایه؛ میزان D3 کمتر از ۴۰۰ IU است' },
          { nameFa: 'ویتامین C و ویتامین E', amountPerDoseFa: '۵۰ mg C + ۲٫۵ mg E', roleOrNoteFa: 'آنتی‌اکسیدان و تقویت ایمنی' },
          { nameFa: 'گروه B و دکسپانتنول', amountPerDoseFa: 'B1/B2 ۱ mg + B6 ۰٫۵ mg + نیاسین ۵ mg', roleOrNoteFa: 'حمایت از انرژی و اشتها در دوران رشد' },
        ],
        highlightsFa: ['طعم پرتقالی ملایم', 'پیمانه مدرج استاندارد', 'نسخه بدون قند هم موجود است'],
        howToUseFa:
          'بطری را پیش از هر نوبت تکان دهید و دقیقاً با پیمانه یا سرنگ مدرج (معمولاً ۵ میلی‌لیتر طبق سن و برچسب محصول، زیر نظر پزشک یا داروساز) اندازه بگیرید.',
        timingFa: 'صبح بعد از صبحانه (و در صورت دو نوبت روزانه، ظهر همراه ناهار)؛ شب توصیه نمی‌شود.',
        storageOrSafetyNoteFa: 'پس از باز شدن در جای خنک یا یخچال طبق دستور روی جعبه نگهداری شود.',
        overlapWarningFa: 'نسخه «سانستول پلاس آهن» حاوی آهن نیز هست؛ قبل از مصرف هم‌زمان با شربت آهن برچسب را چک کنید.',
        searchAliases: 'سانستول Sanostol مولتی سانستول شربت مولتی ویتامین',
      },
      {
        id: 'var_multi_mim_zinc',
        nameFa: 'شربت میم اورنج (Mim Orange — ویتابیوتیکس)',
        brandMakerFa: 'ویتابیوتیکس • داروخانه‌ای ایران',
        dosageFormFa: 'شربت مولتی‌ویتامین + آهن و زینک',
        ageRangeFa: '۱ تا ۱۲ سال',
        photoPath: '/assets/images/img_prod_multi_syrup.jpg',
        servingUnitFa: 'در هر ۵ میلی‌لیتر (نصف پیمانه ۱۰ میلی‌لیتری برچسب)',
        elementalPerMlFa: '۱٫۸ mg آهن + ۰٫۷۵ mg زینک در ۱ mL',
        ingredients: [
          { nameFa: 'آهن المنتال', amountPerDoseFa: '۹ میلی‌گرم', roleOrNoteFa: 'معادل ۱۸ mg در ۱۰ mL؛ توجه به واحد پیمانه!' },
          { nameFa: 'زینک (روی)', amountPerDoseFa: '۳٫۷۵ میلی‌گرم', roleOrNoteFa: 'معادل ۷٫۵ mg در ۱۰ mL' },
          { nameFa: 'ویتامین‌های B1, B2, B6, B12', amountPerDoseFa: 'B1 ۰٫۷۵ mg + B6 ۰٫۷۵ mg + B12 ۱٫۲۵ mcg', roleOrNoteFa: 'حمایت از رشد و متابولیسم' },
          { nameFa: 'ید، مس و سلنیوم', amountPerDoseFa: 'ید ۴۵ mcg + مس ۰٫۲۵ mg', roleOrNoteFa: 'ریزمغذی‌های تکاملی' },
        ],
        highlightsFa: ['طعم پرتقال طبیعی', 'حاوی آهن + زینک + ید', 'دقت به پیمانه ۵ در برابر ۱۰ mL'],
        howToUseFa:
          'بطری را خوب تکان دهید و دقیقاً طبق سن کودک با پیمانه مدرج بدهید (توجه: جدول روی جعبه اغلب بر مبنای ۱۰ میلی‌لیتر نوشته شده است).',
        timingFa: 'همراه یا بلافاصله پس از ناهار (با فاصله از چای و لبنیات زیاد).',
        storageOrSafetyNoteFa: 'در جای خشک و خنک (زیر ۲۵ درجه) نگهداری شود.',
        overlapWarningFa: 'هشدار هم‌پوشانی: میم اورنج هم آهن و هم زینک دارد؛ هم‌زمان با فروگلوبین یا شربت زینک مصرف نشود.',
        searchAliases: 'میم اورنج Mim Orange شربت ویتابیوتیکس آهن زینک',
      },
      {
        id: 'var_zinc_sulfate_syrup',
        nameFa: 'شربت زینک سولفات / زینک پلاس کودک (الحاوی / ایران‌دارو / دانا)',
        brandMakerFa: 'شرکت‌های دارویی ایران',
        dosageFormFa: 'شربت روی (زینک)',
        ageRangeFa: '۶ ماه تا ۱۲ سال',
        photoPath: '/assets/images/img_prod_multi_syrup.jpg',
        servingUnitFa: 'در هر ۵ میلی‌لیتر (۱ پیمانه)',
        elementalPerMlFa: '۱ mg زینک خالص در ۱ mL',
        ingredients: [
          { nameFa: 'زینک المنتال (سولفات یا گلوکونات روی)', amountPerDoseFa: '۵ میلی‌گرم', roleOrNoteFa: 'دوز استاندارد کودکان؛ پروتکل WHO اسهال حاد فقط با نظر پزشک' },
          { nameFa: 'ویتامین‌های گروه B (در نسخه زینک پلاس)', amountPerDoseFa: 'B-Complex + ویتامین C', roleOrNoteFa: 'در نسخه ساده فقط زینک وجود دارد' },
        ],
        highlightsFa: ['۵ mg روی در ۵ mL', 'کاربرد در اسهال حاد WHO', 'فاصله از آهن و کلسیم'],
        howToUseFa:
          'تنها با سرنگ خوراکی یا پیمانه مدرج اندازه‌گیری شود. در اسهال حاد کودک (پروتکل WHO: ۱۰ تا ۲۰ mg/روز به مدت ۱۰–۱۴ روز) تنها طبق دستور پزشک یا داروساز مصرف شود.',
        timingFa: 'بعد از غذا برای کاهش تهوع؛ با ۱ تا ۲ ساعت فاصله از قطره/شربت آهن و لبنیات.',
        storageOrSafetyNoteFa: 'مصرف مزمن بیش از سقف سنی (۴ تا ۱۲ mg/روز) می‌تواند جذب مس را مختل کند.',
        overlapWarningFa: 'در مصرف هم‌زمان با آهن جذب هر دو کاهش می‌یابد؛ حداقل ۱ تا ۲ ساعت فاصله بگذارید.',
        searchAliases: 'زینک سولفات زینک پلاس شربت روی الحاوی ایران دارو دانا اسهال',
      },
    ],
  },
  supp_probiotic: {
    formsBadgeFa: 'پروبیوتیک کودک (پدی‌لاکت، پروکید، بایوکید، کیدی‌لاکت)',
    timingHeadlineFa: 'همراه یا پس از شیر/غذا در دمای ولرم یا خنک • ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک',
    timingDetailsFa:
      'پروبیوتیک‌ها باکتری‌های زنده مفید هستند؛ گرمای بالای ۳۷ تا ۴۰ درجه آن‌ها را غیرفعال می‌کند. بهترین زمان، همراه یا بلافاصله پس از شیر یا غذا در ساعت ثابت روز است و هنگام مصرف آنتی‌بیوتیک باید دست‌کم ۲ تا ۳ ساعت فاصله رعایت شود.',
    variants: [
      {
        id: 'var_prob_pedilact',
        nameFa: 'قطره پروبیوتیک پدی‌لاکت (PediLact — زیست‌تخمیر)',
        brandMakerFa: 'زیست‌تخمیر • ایران',
        dosageFormFa: 'قطره سین‌بیوتیک یخچالی',
        ageRangeFa: 'نوزادی تا ۲ سال',
        photoPath: '/assets/images/img_prod_probiotic_drop.jpg',
        servingUnitFa: 'مقدار و سویه دقیق در واحد مصرف درج‌شده روی برچسب محصول',
        elementalPerMlFa: '۱۰⁹ CFU در ۱ mL (۳ سویه + FOS)',
        openedShelfLifeFa: 'پس از باز شدن: تا ۲ ماه در یخچال',
        ingredients: [
          { nameFa: 'سویه‌های زنده (L. reuteri + L. rhamnosus + B. infantis)', amountPerDoseFa: 'حداقل ۱۰⁹ CFU در ۱ mL', roleOrNoteFa: '۳ سویه اختصاصی گوارش و کولیک شیرخوار' },
          { nameFa: 'پری‌بیوتیک FOS (فروکتوالیگوساکارید)', amountPerDoseFa: 'تغذیه باکتری‌های مفید', roleOrNoteFa: 'تبدیل فرمول به سین‌بیوتیک با ماندگاری بالاتر' },
        ],
        highlightsFa: ['نگهداری در یخچال ۲–۸°C', '۳ سویه + پری‌بیوتیک FOS', 'طعم ملایم پرتقال'],
        howToUseFa:
          'روش آماده‌سازی، مقدار مصرف، شرایط نگهداری و سویه را از برچسب دقیق محصول بررسی کنید؛ نوزاد نارس نیازمند نظر تیم تخصصی است.',
        timingFa: 'در ساعت ثابت روز همراه یا بعد از شیردهی؛ حداقل ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک.',
        storageOrSafetyNoteFa:
          'نگهداری اصلی در یخچال (۲ تا ۸ درجه سانتی‌گراد)؛ ۱۰ دقیقه پیش از دادن از یخچال بیرون بگذارید؛ پس از باز شدن تا ۲ ماه قابل مصرف است.',
        overlapWarningFa: 'گرمای شیر داغ و هم‌زمانی با آنتی‌بیوتیک خوراکی باکتری‌های زنده را غیرفعال می‌کند.',
        searchAliases: 'پدی لاکت پدی‌لاکت پد لاکت PediLact زیست تخمیر کولیک نوزاد',
      },
      {
        id: 'var_prob_prokid_drop',
        nameFa: 'قطره پروبیوتیک پروکید (ProKid Drop)',
        brandMakerFa: 'گسترش میلاد فارمد • ایران',
        dosageFormFa: 'قطره روغنی بدون نیاز به یخچال',
        ageRangeFa: 'از بدو تولد تا ۲ سال',
        photoPath: '/assets/images/img_prod_probiotic_drop.jpg',
        servingUnitFa: 'در هر دوز روزانه (۵ تا ۱۰ قطره)',
        elementalPerMlFa: '۱۰⁹ CFU در دوز ۵ قطره',
        openedShelfLifeFa: 'پس از باز شدن: ۱ تا ۲ ماه زیر ۲۵°C (برچسب چک شود)',
        ingredients: [
          { nameFa: 'لاکتوباسیلوس روتری (Lactobacillus reuteri)', amountPerDoseFa: 'حداقل ۱۰⁹ CFU', roleOrNoteFa: 'سویه شناخته‌شده برای آرامش کولیک و گوارش نوزاد' },
          { nameFa: 'پایه روغن آفتابگردان / MCT', amountPerDoseFa: 'پایدار در دمای اتاق', roleOrNoteFa: 'حفاظت از باکتری زنده بدون نیاز به یخچال' },
        ],
        highlightsFa: ['بدون نیاز به یخچال (<25°C)', 'مناسب سفر و حمل', 'پایه روغنی تک‌سویه'],
        howToUseFa:
          'روش مصرف و تعداد قطره صرفاً مطابق دستور همان فرآورده و نظر پزشک؛ تعداد قطره به فرآورده وابسته است.',
        timingFa: 'یک‌بار در روز در ساعت ثابت، همراه یا بلافاصله پس از شیر؛ حداقل ۲ ساعت فاصله از آنتی‌بیوتیک.',
        storageOrSafetyNoteFa: 'در دمای اتاق زیر ۲۵ درجه و دور از نور مستقیم نگهداری شود؛ مهلت مصرف پس از باز شدن روی جعبه بررسی شود.',
        searchAliases: 'پروکید پرو کید ProKid گسترش میلاد فارمد قطره کولیک نوزاد',
      },
      {
        id: 'var_prob_biokid',
        nameFa: 'ساشه پروبیوتیک بایوکید (BioKid — تک‌ژن زیست)',
        brandMakerFa: 'تک‌ژن زیست • ایران',
        dosageFormFa: 'ساشه پودر خوراکی',
        ageRangeFa: 'کودکان ۲ سال+ (یا طبق نظر پزشک)',
        photoPath: '/assets/images/img_prod_probiotic_sachet.jpg',
        servingUnitFa: 'در هر ۱ ساشه (۱ گرم پودر)',
        elementalPerMlFa: '۱۰⁹ CFU در ۱ ساشه تک‌دوز',
        ingredients: [
          { nameFa: 'بیفیدوباکتریوم لاکتیس (Bifidobacterium lactis)', amountPerDoseFa: 'حداقل ۱۰⁹ CFU', roleOrNoteFa: 'حمایت از فلور روده در اسهال، نفخ و دوره آنتی‌بیوتیک' },
          { nameFa: 'فرمول فاقد گلوتن و لبنیات', amountPerDoseFa: 'مناسب سلیاک و عدم تحمل لاکتوز', roleOrNoteFa: 'پروبیوتیک خالص (مولتی‌ویتامین نیست)' },
        ],
        highlightsFa: ['فاقد گلوتن و لاکتوز', 'دمای اتاق زیر ۲۵°C', 'ساشه تک‌دوز بهداشتی'],
        howToUseFa:
          'بایوکید مکمل پروبیوتیک است (مولتی‌ویتامین نیست). محتوای ۱ ساشه (یا ۱ تا ۲ ساشه طبق بروشور و نظر پزشک) را در آب، شیر یا ماست خنک/ولرم حل کرده و بلافاصله به کودک بدهید.',
        timingFa: 'حین یا بلافاصله پس از وعده غذایی برای حفاظت در برابر اسید معده؛ ۲ تا ۳ ساعت فاصله از آنتی‌بیوتیک.',
        storageOrSafetyNoteFa: 'هرگز در مایع یا غذای داغ حل نکنید؛ در جای خشک و زیر ۲۵ درجه نگهداری شود.',
        searchAliases: 'بایوکید بایو کید BioKid تک ژن زیست ساشه پروبیوتیک اسهال نفخ',
      },
      {
        id: 'var_prob_prokid_kidilact_sachet',
        nameFa: 'ساشه سین‌بیوتیک کیدی‌لاکت (KidiLact — زیست‌تخمیر)',
        brandMakerFa: 'زیست‌تخمیر • ایران',
        dosageFormFa: 'ساشه پودر چندسویه (سین‌بیوتیک)',
        ageRangeFa: 'کودکان ۲ تا ۱۰ سال',
        photoPath: '/assets/images/img_prod_probiotic_sachet.jpg',
        servingUnitFa: 'در هر ۱ ساشه (۱ گرم پودر)',
        elementalPerMlFa: '۱۰⁹ CFU (۱۰ سویه + FOS) در ۱ ساشه',
        ingredients: [
          { nameFa: '۱۰ سویه پروبیوتیک (لاکتوباسیلوس، بیفیدوباکتریوم و استرپتوکوکوس)', amountPerDoseFa: 'حداقل ۱۰⁹ CFU', roleOrNoteFa: 'پوشش گسترده اسهال حاد، یبوست و تقویت ایمنی گوارشی' },
          { nameFa: 'پری‌بیوتیک FOS (فروکتوالیگوساکارید)', amountPerDoseFa: 'تأمین غذای باکتری‌های مفید', roleOrNoteFa: 'افزایش کلونیزاسیون مفید در روده کودک' },
        ],
        highlightsFa: ['۱۰ سویه زنده + FOS', 'فاقد گلوتن', 'مناسب دوره پس از آنتی‌بیوتیک'],
        howToUseFa:
          'محتویات ۱ ساشه (یا ۱ تا ۲ ساشه طبق نظر پزشک) را در کمی آب، ماست، شیر یا غذای خنک/ولرم (زیر ۳۷ درجه) مخلوط کرده و فوراً میل شود.',
        timingFa: 'همراه یا بلافاصله پس از وعده غذایی؛ حداقل ۲ ساعت فاصله از آنتی‌بیوتیک.',
        storageOrSafetyNoteFa: 'در جای خشک و خنک (ترجیحاً در یخچال)؛ در نوزادان نارس یا نقص ایمنی فقط با تأیید مستقیم پزشک.',
        searchAliases: 'کیدی لاکت کیدی‌لاکت KidiLact ساشه پروکید زیست تخمیر سین بیوتیک',
      },
    ],
  },
  supp_omega3: {
    formsBadgeFa: 'شربت امگا-۳ / DHA کودک (پدیابست، ول‌کید، یوروویتال)',
    timingHeadlineFa: 'همراه یا بلافاصله پس از وعده اصلی غذا (ناهار یا شام)',
    timingDetailsFa:
      'اسیدهای چرب امگا-۳ (EPA و DHA) در حضور چربی وعده اصلی غذا بهتر جذب می‌شوند و مصرف پس از ناهار یا شام از برگشت طعم ماهی جلوگیری می‌کند.',
    variants: [
      {
        id: 'var_omega3_syrup',
        nameFa: 'شربت امگا-۳ و DHA کودک (پدیابست / یوروویتال / ول‌کید)',
        brandMakerFa: 'عرضه استاندارد داروخانه‌ای ایران',
        dosageFormFa: 'شربت خوراکی تصفیه‌شده',
        ageRangeFa: '۲ تا ۶ سال به بالا',
        photoPath: '/assets/images/img_supp_omega3.jpg',
        servingUnitFa: 'در هر ۵ میلی‌لیتر (۱ پیمانه مرجع)',
        elementalPerMlFa: '۲۰–۳۰ mg DHA در ۱ mL',
        openedShelfLifeFa: 'پس از باز شدن: نگهداری در یخچال تا حدود ۴۵–۶۰ روز',
        ingredients: [
          { nameFa: 'DHA (دوکوزاهگزانوئیک اسید)', amountPerDoseFa: 'حدود ۱۰۰ تا ۱۵۰ میلی‌گرم', roleOrNoteFa: 'اسید چرب کلیدی رشد مغز و شبکیه چشم' },
          { nameFa: 'EPA (ایکوزاپنتانوئیک اسید)', amountPerDoseFa: 'حدود ۶۰ تا ۱۰۰ میلی‌گرم', roleOrNoteFa: 'تعدیل التهاب و حمایت عروقی' },
          { nameFa: 'ویتامین E طبیعی (آنتی‌اکسیدان)', amountPerDoseFa: '۳ تا ۵ میلی‌گرم', roleOrNoteFa: 'جلوگیری از اکسید شدن روغن ماهی' },
        ],
        highlightsFa: ['تصفیه‌شده (کم‌جیوه)', 'طعم لیمو/پرتقال', 'پس از باز شدن در یخچال'],
        howToUseFa:
          'پیش از مصرف بطری را به‌آرامی تکان دهید و مقدار درج‌شده روی برچسب متناسب با سن کودک را با سرنگ خوراکی یا پیمانه مدرج بدهید؛ هرگز کپسول بزرگسالان را به کودک ندهید.',
        timingFa: 'یک‌بار در روز همراه یا بلافاصله پس از وعده اصلی غذا (ناهار یا شام).',
        storageOrSafetyNoteFa: 'پس از باز شدن در بطری، در یخچال نگهداری شود تا اکسید نشود و طعم ماهی نگیرد.',
        overlapWarningFa: 'در آلرژی به ماهی منع مصرف دارد؛ در صورت وجود ویتامین A+D در برخی برندها با مولتی‌ویتامین تداخل بررسی شود.',
        searchAliases: 'امگا ۳ امگا۳ شربت امگا Omega3 DHA EPA پدیابست یوروویتال ول کید روغن ماهی',
      },
    ],
  },
  hyg_diaper: {
    formsBadgeFa: 'کرم محافظ پای کودک (ایروکس، آردن، هیدرودرم بیبی)',
    timingHeadlineFa: 'در هر تعویض پوشک روی پوست کاملاً خشک + نوبت‌های کوتاه هواخوری روزانه',
    timingDetailsFa:
      'پس از شست‌وشوی ملایم با آب ولرم و خشک‌کردن ضربه‌ای با حوله نخی، لایه‌ای نازک از کرم زینک اکساید بدون عطر ایجاد سد فیزیکی در برابر رطوبت و آنزیم‌های ادرار و مدفوع می‌کند.',
    variants: [
      {
        id: 'hyg_irox_diaper',
        nameFa: 'کرم محافظ پای کودک ایروکس (Irox Diaper Cream)',
        brandMakerFa: 'ایران آوندفر • ایران',
        dosageFormFa: 'کرم محافظ تیوبی',
        ageRangeFa: 'بدو تولد تا ۳ سال',
        photoPath: '/assets/images/img_hyg_diaper_cream.jpg',
        servingUnitFa: 'ترکیبات فعال کلیدی در فرمولاسیون',
        ingredients: [
          { nameFa: 'زینک اکساید (Zinc Oxide)', amountPerDoseFa: 'درصد وابسته به فرآورده؛ برچسب دقیق بررسی شود', roleOrNoteFa: 'سد فیزیکی ضد رطوبت و ضد التهاب' },
          { nameFa: 'عصاره کالاندولا و بیزابولول', amountPerDoseFa: 'عصاره گیاهی استاندارد', roleOrNoteFa: 'التیام قرمزی و سوزش پوست حساس' },
          { nameFa: 'دکسپانتنول (ویتامین B5)', amountPerDoseFa: 'ملایم و ترمیم‌کننده', roleOrNoteFa: 'کمک به بازسازی سد پوستی' },
          { nameFa: 'روغن جوانه گندم و موم زنبور', amountPerDoseFa: 'پایه محافظ نرم‌کننده', roleOrNoteFa: 'کاهش اصطکاک پوشک بدون بستن منافذ' },
        ],
        highlightsFa: ['فاقد پارابن و کورتون', 'مناسب پوست حساس', 'بدون پودر تالک'],
        howToUseFa:
          'پس از شست‌وشو و خشک‌کردن کامل پوست، لایه نازک و یکنواخت در ناحیه پوشک و چین‌ها بزنید؛ نیاز به ماساژ شدید نیست.',
        timingFa: 'در هر نوبت تعویض پوشک و به‌ویژه پیش از خواب شبانه.',
        storageOrSafetyNoteFa: 'در دمای اتاق زیر ۳۰ درجه نگهداری شود؛ در صورت قرمزی شدید با دانه‌های حاشیه‌دار بیش از ۳ روز به پزشک مراجعه شود.',
        overlapWarningFa: 'هشدار: هرگز با پمادهای کورتونی قوی (بتامتازون/تریامسینولون) یا پودر تالک ترکیب نشود.',
        searchAliases: 'ایروکس Irox کرم سوختگی پا زینک اکساید کالاندولا پوشک',
      },
      {
        id: 'hyg_ardene_diaper',
        nameFa: 'کرم محافظ پای کودک آردن بیبی (Ardene Baby)',
        brandMakerFa: 'لابراتوار پارس حیان • ایران',
        dosageFormFa: 'کرم محافظ تیوبی',
        ageRangeFa: 'بدو تولد تا ۳ سال',
        photoPath: '/assets/images/img_hyg_diaper_cream.jpg',
        servingUnitFa: 'ترکیبات فعال کلیدی در فرمولاسیون',
        ingredients: [
          { nameFa: 'زینک اکساید میکرونایز', amountPerDoseFa: 'درصد وابسته به فرآورده؛ برچسب دقیق بررسی شود', roleOrNoteFa: 'محافظت یکنواخت بدون ایجاد سفیدک سفت' },
          { nameFa: 'آلانتوئین و شی‌باتر', amountPerDoseFa: 'مرطوب‌کننده التیام‌بخش', roleOrNoteFa: 'کاهش خارش و خشکی پوست نوزاد' },
          { nameFa: 'روغن بادام شیرین و ویتامین E', amountPerDoseFa: 'آنتی‌اکسیدان و نرم‌کننده', roleOrNoteFa: 'تغذیه سد لیپیدی پوست' },
        ],
        highlightsFa: ['فاقد عطر و اسانس', 'بدون پارابن و الکل', 'بافت سبک و قابل شست‌وشو'],
        howToUseFa: 'روی پوست تمیز و کاملاً خشک در ناحیه پوشک بمالید؛ هنگام پاک‌کردن بعدی با آب ولرم و بدون سایش شدید تمیز کنید.',
        timingFa: 'در هر تعویض پوشک و پس از هر بار اجابت مزاج.',
        storageOrSafetyNoteFa: 'مناسب پیشگیری روزمره از ادرارسوختگی؛ در صورت ترشح چرکی یا زخم باز، بررسی پزشک الزامی است.',
        overlapWarningFa: 'پرهیز از دستمال مرطوب الکلی/عطردار پیش از زدن کرم محافظ.',
        searchAliases: 'آردن Ardene Baby کرم پای کودک سوختگی پوشک زینک',
      },
      {
        id: 'hyg_hydroderm_diaper',
        nameFa: 'کرم سوختگی پای هیدرودرم بیبی (Hydroderm Baby)',
        brandMakerFa: 'لابراتوار پارس حیان • ایران',
        dosageFormFa: 'کرم محافظ پری‌بیوتیک',
        ageRangeFa: 'بدو تولد تا ۳ سال',
        photoPath: '/assets/images/img_hyg_diaper_cream.jpg',
        servingUnitFa: 'ترکیبات فعال کلیدی در فرمولاسیون',
        ingredients: [
          { nameFa: 'زینک اکساید (Zinc Oxide)', amountPerDoseFa: 'درصد وابسته به فرآورده؛ برچسب دقیق بررسی شود', roleOrNoteFa: 'عایق تنفس‌پذیر در برابر ادرار و مدفوع' },
          { nameFa: 'کمپلکس پری‌بیوتیک (Bioecolia)', amountPerDoseFa: 'حمایت از میکروبیوم پوست', roleOrNoteFa: 'کمک به کاهش رشد باکتری‌ها و قارچ‌های فرصت‌طلب' },
          { nameFa: 'عصاره کالاندولا و پانتنول', amountPerDoseFa: 'ضد التهاب ملایم', roleOrNoteFa: 'تسریع ترمیم پوست ملتهب' },
        ],
        highlightsFa: ['حاوی پری‌بیوتیک پوستی', 'فاقد لانولین و پارابن', 'بدون کورتون'],
        howToUseFa: 'لایه نازک و یکدست روی پوست خشک پوشک قرار دهید و روزانه چند نوبت کوتاه اجازه هواخوری بدون پوشک بدهید.',
        timingFa: 'در هر تعویض پوشک (به‌ویژه در دوره دندان‌درآوردن یا اسهال خفیف).',
        storageOrSafetyNoteFa: 'پس از باز شدن در تیوب محکم بسته شود؛ جایگزین ضدقارچ تجویزی پزشک نیست.',
        searchAliases: 'هیدرودرم Hydroderm Baby کرم سوختگی پوشک پری بیوتیک',
      },
      ...EXTENDED_DIAPER_VARIANTS,
    ],
  },
  hyg_bath_skin: {
    formsBadgeFa: 'شامپو، سیندت، لوسیون و گره‌بازکن (فیروز، هیدرودرم، سیوند، ایروکس، الیوکس)',
    timingHeadlineFa: 'حمام کوتاه ۵ تا ۱۰ دقیقه‌ای با آب ولرم ۳۷ درجه (۲ تا ۳ بار در هفته)',
    timingDetailsFa:
      'شوینده‌های سندت (Syndet) بدون سولفات و با pH خنثی حدود ۵٫۵ سد چربی پوست نوزاد را حفظ می‌کنند. ظرف ۳ دقیقه پس از خشک‌کردن ملایم، مرطوب‌کننده بدون عطر بزنید.',
    variants: [
      {
        id: 'hyg_firooz_shampoo',
        nameFa: 'شامپو بچه فیروز (Firooz Baby Shampoo)',
        brandMakerFa: 'گروه بهداشتی فیروز • ایران',
        dosageFormFa: 'شامپو مایع بدون اشک',
        ageRangeFa: 'نوزادی تا ۶ سال+',
        photoPath: '/assets/images/img_hyg_bath_shampoo.jpg',
        servingUnitFa: 'ترکیبات کلیدی و مشخصات ایمنی',
        ingredients: [
          { nameFa: 'سورفکتانت‌های ملایم آمفوتریک', amountPerDoseFa: 'فرمول بدون سوزش چشم', roleOrNoteFa: 'پاکسازی ملایم پوست سر بدون تحریک چشم' },
          { nameFa: 'گلیسیرین گیاهی', amountPerDoseFa: 'مرطوب‌کننده پایه', roleOrNoteFa: 'کاهش خشکی مو و پوست سر کودک' },
          { nameFa: 'pH تنظیم‌شده کودک', amountPerDoseFa: 'حدود ۵٫۵ تا ۶٫۵', roleOrNoteFa: 'سازگار با سد طبیعی پوست نوزاد' },
        ],
        highlightsFa: ['بدون اشک', 'فاقد الکل و رنگ تحریک‌کننده', 'در دسترس در تمام داروخانه‌ها'],
        howToUseFa: 'مقدار بسیار کمی را روی موی خیس کودک با نوک انگشتان به‌آرامی کف کنید و با آب ولرم ۳۷ درجه کامل آبکشی نمایید.',
        timingFa: '۲ تا ۳ نوبت در هفته برای نوزاد؛ در کودکان پرتحرک حسب نیاز.',
        storageOrSafetyNoteFa: 'در نوزادان دارای اگزمای شدید یا خشکی پوست، استفاده از شوینده‌های سندت بدون اسانس (هیدرودرم/بیبی فرست) ارجح است.',
        searchAliases: 'فیروز Firooz شامپو بچه نوزاد بدون اشک حمام',
      },
      {
        id: 'hyg_hydroderm_wash',
        nameFa: 'شامپو سر و بدن هیدرودرم بیبی (Hydroderm Baby 2-in-1)',
        brandMakerFa: 'لابراتوار پارس حیان • ایران',
        dosageFormFa: 'شوینده سندت پمپی',
        ageRangeFa: 'بدو تولد تا ۶ سال',
        photoPath: '/assets/images/img_hyg_bath_shampoo.jpg',
        servingUnitFa: 'ترکیبات کلیدی و مشخصات ایمنی',
        ingredients: [
          { nameFa: 'پایه سندت بدون سولفات (SLS/SLES-Free)', amountPerDoseFa: 'سورفکتانت بسیار ملایم', roleOrNoteFa: 'پاکسازی بدون خشک‌کردن سد پوستی' },
          { nameFa: 'عصاره بابونه و جو دوسر (Oat)', amountPerDoseFa: 'ضد خارش و التیام‌بخش', roleOrNoteFa: 'مناسب پوست خشک و مستعد اگزما' },
          { nameFa: 'پانتنول (پروویتامین B5)', amountPerDoseFa: 'آبرسان و نرم‌کننده', roleOrNoteFa: 'تقویت نرمی پوست و موی ظریف' },
          { nameFa: 'pH فیزیولوژیک پوست', amountPerDoseFa: '۵٫۵ بدون صابون', roleOrNoteFa: 'حفظ اسید مانتل محافظ پوست نوزاد' },
        ],
        highlightsFa: ['فاقد سولفات و صابون', 'فاقد پارابن', 'مناسب پوست خشک و حساس'],
        howToUseFa: '۱ پمپ در کف دست یا اسفنج نرم نوزادی بریزید، بدن و سر کودک را ملایم بشویید و ظرف ۳ دقیقه پس از خشک‌کردن لوسیون بزنید.',
        timingFa: '۲ تا ۳ بار در هفته در حمام ۵ تا ۱۰ دقیقه‌ای با آب ولرم.',
        storageOrSafetyNoteFa: 'تا پیش از افتادن کامل بند ناف، حمام اسفنجی انجام شود و روی بند ناف الکل، بتادین یا پودر زده نشود.',
        searchAliases: 'هیدرودرم Hydroderm Baby شامپو سر و بدن سندت بدون سولفات اگزما',
      },
      {
        id: 'hyg_babyfirst_wash',
        nameFa: 'شامپو سر و بدن ملایم بیبی فرست (Baby First — سی‌گل)',
        brandMakerFa: 'لابراتوار اخوی (سی‌گل) • ایران',
        dosageFormFa: 'شوینده ملایم پمپی',
        ageRangeFa: 'بدو تولد تا ۶ سال',
        photoPath: '/assets/images/img_hyg_bath_shampoo.jpg',
        servingUnitFa: 'ترکیبات کلیدی و مشخصات ایمنی',
        ingredients: [
          { nameFa: 'شوینده غیرصابونی بدون اشک', amountPerDoseFa: 'هیپوآلرژنیک (ضد حساسیت)', roleOrNoteFa: 'مناسب شست‌وشوی روزمره پوست حساس' },
          { nameFa: 'عصاره آلوئه‌ورا و کالاندولا', amountPerDoseFa: 'مرطوب‌کننده و آرامش‌بخش', roleOrNoteFa: 'کاهش قرمزی پس از حمام' },
          { nameFa: 'گلیسیرین و ویتامین E', amountPerDoseFa: 'حفظ رطوبت پوست', roleOrNoteFa: 'جلوگیری از کشیدگی و پوسته‌ریزی' },
        ],
        highlightsFa: ['ضد حساسیت', 'فاقد پارابن و صابون', 'بدون سوزش چشم'],
        howToUseFa: 'مقدار کم روی پوست مرطوب ماساژ ملایم داده شود و با آب ولرم شسته شود؛ از تماس طولانی کف با پوست خشک پرهیز شود.',
        timingFa: 'در نوبت‌های حمام کودک (۲ تا ۳ بار در هفته در شیرخوار).',
        storageOrSafetyNoteFa: 'هرگز کودک را حتی یک لحظه در وان تنها نگذارید و دمای آب را با پشت مچ دست تست کنید.',
        searchAliases: 'بیبی فرست Baby First سی گل شامپو بدن کودک نوزاد',
      },
      ...EXTENDED_BATH_SKIN_VARIANTS,
    ],
  },
  hyg_oral_teeth: {
    formsBadgeFa: 'خمیردندان، مسواک کودک و محافظ (فیروز، سی‌گل، بیبی‌لند)',
    timingHeadlineFa: 'روزی ۲ بار (صبح و به‌ویژه شب پیش از خواب پس از آخرین وعده)',
    timingDetailsFa:
      'طبق راهنمای AAPD و AAP، با رویش اولین دندان شیری تا ۳ سالگی مقدار خمیردندان فلورایددار در حد «یک دانه برنج» و از ۳ تا ۶ سالگی «یک نخود کوچک» با نظارت والدین توصیه می‌شود.',
    variants: [
      {
        id: 'hyg_firooz_toothpaste',
        nameFa: 'خمیردندان ژله‌ای کودک فیروز (Firooz Kids Toothpaste)',
        brandMakerFa: 'گروه بهداشتی فیروز • ایران',
        dosageFormFa: 'خمیردندان ژله‌ای تیوبی',
        ageRangeFa: '۱ تا ۶ سال',
        photoPath: '/assets/images/img_hyg_oral_teeth.jpg',
        servingUnitFa: 'ترکیبات کلیدی در فرمولاسیون',
        ingredients: [
          { nameFa: 'فلوراید کودک (سدیم فلوراید)', amountPerDoseFa: 'حدود ۵۰۰ ppm (طبق نوع بسته‌بندی)', roleOrNoteFa: 'مقاوم‌سازی مینای دندان شیری در برابر پوسیدگی' },
          { nameFa: 'زایلیتول (Xylitol)', amountPerDoseFa: 'شیرین‌کننده غیرپوسیدگی‌زا', roleOrNoteFa: 'کاهش باکتری‌های مولد پوسیدگی و طعم ملایم' },
          { nameFa: 'سیلیکای بسیار نرم بدون SLS', amountPerDoseFa: 'پاک‌کننده غیرساینده', roleOrNoteFa: 'تمیزکردن پلاک بدون آسیب به مینای نازک شیری' },
        ],
        highlightsFa: ['فاقد شکر و SLS', 'طعم ملایم کودک‌پسند', 'سازگار با مسواک بسیار نرم'],
        howToUseFa: 'زیر ۳ سال فقط به اندازه یک دانه برنج و از ۳ تا ۶ سال به اندازه یک نخود روی مسواک نرم بگذارید و به کودک آموزش دهید کف اضافی را تف کند.',
        timingFa: 'روزی ۲ بار (صبح و شب درست پیش از خواب).',
        storageOrSafetyNoteFa: 'تیوب خمیردندان را دور از دسترس کودک بگذارید تا به عنوان خوراکی بلعیده نشود.',
        overlapWarningFa: 'در صورت مصرف قطره فلوراید، مقدار خمیردندان را با دندانپزشک اطفال هماهنگ کنید.',
        searchAliases: 'فیروز خمیردندان کودک مسواک فلوراید دندان شیری',
      },
      {
        id: 'hyg_seagull_toothpaste',
        nameFa: 'ژل دندان نوزاد و خمیردندان بیبی فرست / سی‌گل (Baby First)',
        brandMakerFa: 'لابراتوار اخوی (سی‌گل) • ایران',
        dosageFormFa: 'ژل دندان / خمیردندان',
        ageRangeFa: '۶ ماه تا ۶ سال (دو فرمول مجزا)',
        photoPath: '/assets/images/img_hyg_oral_teeth.jpg',
        servingUnitFa: 'ترکیبات کلیدی در فرمولاسیون',
        ingredients: [
          { nameFa: 'زایلیتول (Xylitol)', amountPerDoseFa: 'کمک به تعادل pH دهان', roleOrNoteFa: 'ایمن در صورت بلع تصادفی در شیرخواران' },
          { nameFa: 'فلوراید طبق رده سنی', amountPerDoseFa: '۰ ppm (زیر ۲ سال) یا ۵۰۰–۱۰۰۰ ppm (۳–۶ سال)', roleOrNoteFa: 'انتخاب نسخه فلورایددار از اولین دندان طبق نظر دندانپزشک' },
          { nameFa: 'عصاره بابونه و آلوئه‌ورا', amountPerDoseFa: 'التیام‌بخش لثه', roleOrNoteFa: 'ملایم در دوره رویش دندان‌های شیری' },
        ],
        highlightsFa: ['فاقد پارابن، شکر و SLS', 'مناسب مسواک انگشتی سیلیکونی', 'فاقد رنگ مصنوعی'],
        howToUseFa: 'پیش از رویش دندان لثه را با گاز مرطوب پاک کنید؛ پس از رویش دندان‌ها روزی ۲ بار با مسواک انگشتی یا کودک مسواک بزنید.',
        timingFa: 'صبح و شب پیش از خواب؛ پس از مسواک شبانه فقط آب داده شود.',
        storageOrSafetyNoteFa: 'هرگز کودک را با شیشه‌شیر یا آبمیوه نخوابانید؛ این مهم‌ترین عامل پوسیدگی زودرس دندان‌های شیری است.',
        searchAliases: 'سی گل بیبی فرست Seagull Baby First خمیردندان ژل دندان نوزاد زایلیتول',
      },
      ...EXTENDED_ORAL_TEETH_VARIANTS,
    ],
  },
  hyg_nose_eye_ear: {
    formsBadgeFa: 'سرم کلرید سدیم ۰٫۹٪ (داروپخش، سینادارو، رینوسالتین)',
    timingHeadlineFa: '۱ تا ۲ قطره یا ۱ پاف ملایم در هر سوراخ بینی، پیش از شیر خوردن یا خواب',
    timingDetailsFa:
      'محلول ایزوتونیک کلرید سدیم ۰٫۹٪ فاقد داروی منقبض‌کننده عروق است، مخاط بینی شیرخوار را مرطوب می‌کند و تنفس هنگام شیر خوردن را آسان می‌سازد.',
    variants: [
      {
        id: 'hyg_saline_drops',
        nameFa: 'قطره بینی کلرید سدیم ۰٫۹٪ استریل (داروپخش / سینادارو)',
        brandMakerFa: 'داروپخش / سینادارو • ایران',
        dosageFormFa: 'قطره استریل بینی',
        ageRangeFa: 'از بدو تولد تا ۶ سال+',
        photoPath: '/assets/images/img_hyg_nose_eye_ear.jpg',
        servingUnitFa: 'ترکیبات در هر ۱ میلی‌لیتر محلول',
        ingredients: [
          { nameFa: 'سدیم کلراید (Sodium Chloride)', amountPerDoseFa: '۹ میلی‌گرم (۰٫۹٪ ایزوتونیک)', roleOrNoteFa: 'رقیق‌کردن ترشحات بینی بدون سوزش مخاط' },
          { nameFa: 'آب مقطر استریل', amountPerDoseFa: 'تا حجم ۱ میلی‌لیتر', roleOrNoteFa: 'فاقد داروی ضداحتقان و ایمن برای نوزاد' },
        ],
        highlightsFa: ['فاقد دارو و ضداحتقان', 'ایمن از روز اول تولد', 'قابل استفاده چندبار در روز'],
        howToUseFa: '۱ تا ۲ قطره در هر سوراخ بینی بچکانید، ۳۰ ثانیه صبر کنید و در صورت انسداد واضح با پوآر سیلیکونی تمیز به‌آرامی ترشحات را بکشید.',
        timingFa: '۱۰ دقیقه پیش از شیردهی و پیش از خواب شبانه.',
        storageOrSafetyNoteFa: 'پس از باز شدن در بطری طبق مهلت روی جعبه (معمولاً ۳۰ روز یا ویال تک‌دوز) مصرف شود؛ نوک قطره‌چکان به داخل بینی نخورد.',
        overlapWarningFa: 'هشدار: از قطره‌های ضداحتقان بزرگسالان (فنیل‌افرین/اکسی‌متازولین) در نوزادان خودسرانه استفاده نشود.',
        searchAliases: 'کلرید سدیم نرمال سالین داروپخش سینادارو قطره بینی نوزاد گرفتگی بینی',
      },
      {
        id: 'hyg_saline_spray',
        nameFa: 'اسپری بینی ایزوتونیک کودک (رینوسالتین / نوزالین / سپتومار)',
        brandMakerFa: 'تولید داروخانه‌ای استاندارد • ایران',
        dosageFormFa: 'اسپری میست ملایم بینی',
        ageRangeFa: 'شیرخواران ۶ ماه+ و کودکان (نسخه نوزادی از تولد)',
        photoPath: '/assets/images/img_hyg_nose_eye_ear.jpg',
        servingUnitFa: 'ترکیبات در محلول اسپری',
        ingredients: [
          { nameFa: 'محلول ایزوتونیک کلرید سدیم / آب دریای تصفیه‌شده', amountPerDoseFa: '۰٫۹٪ ایزوتونیک', roleOrNoteFa: 'شست‌وشوی یکنواخت مخاط بینی با فشار بسیار ملایم' },
          { nameFa: 'نازل ایمن کودک (Micro-Diffuser)', amountPerDoseFa: 'طراحی با مانع ورود عمیق', roleOrNoteFa: 'پیشگیری از ضربه به دیواره بینی شیرخوار' },
        ],
        highlightsFa: ['فاقد مواد نگهدارنده', 'پاشش یکنواخت و ملایم', 'بدون ایجاد وابستگی مخاطی'],
        howToUseFa: 'سر کودک را کمی به پهلو بگیرید، ۱ پاف کوتاه در سوراخ بالایی بزنید و پس از نرم‌شدن ترشحات با دستمال نرم یا پوآر تمیز کنید.',
        timingFa: 'پیش از خواب، پس از بازگشت از فضای آلوده و هنگام سرماخوردگی.',
        storageOrSafetyNoteFa: 'نازل اسپری را پس از هر مصرف با آب گرم شسته و خشک کنید؛ هر اسپری فقط برای یک کودک استفاده شود.',
        overlapWarningFa: 'هرگز از گوش‌پاک‌کن داخل مجرای گوش استفاده نکنید؛ فقط لاله بیرونی گوش را تمیز کنید.',
        searchAliases: 'رینوسالتین نوزالین سپتومار اسپری بینی کودک سالین آب دریا',
      },
    ],
  },
  hyg_hands_nails_bottles: {
    formsBadgeFa: 'شیشه‌شوی و شوینده دست کودک (فیروز، بیبی فرست)',
    timingHeadlineFa: 'شست‌وشوی فوری شیشه‌شیر پس از هر وعده + شستن دست‌ها ۲۰ ثانیه پیش از غذا',
    timingDetailsFa:
      'شوینده‌های اختصاصی شیشه‌شیر با پایه گیاهی و آبکشی سریع، چربی شیر را بدون برجای گذاشتن عطر یا بقایای شیمیایی پاک می‌کنند. در منزل آب و صابون ملایم بر ژل الکلی اولویت دارد.',
    variants: [
      {
        id: 'hyg_firooz_bottle_wash',
        nameFa: 'مایع شست‌وشوی شیشه‌شیر و پستانک فیروز (Firooz Bottle Wash)',
        brandMakerFa: 'گروه بهداشتی فیروز • ایران',
        dosageFormFa: 'مایع شوینده پایه گیاهی',
        ageRangeFa: 'مناسب وسایل از بدو تولد',
        photoPath: '/assets/images/img_hyg_hands_bottles.jpg',
        servingUnitFa: 'ترکیبات کلیدی در فرمولاسیون',
        ingredients: [
          { nameFa: 'سورفکتانت‌های گیاهی (Alkyl Polyglucoside)', amountPerDoseFa: 'ملایم و ایمن در تماس خوراکی', roleOrNoteFa: 'پاک‌کردن چربی شیر و باقی‌مانده فرمول بدون رسوب' },
          { nameFa: 'اسید سیتریک خوراکی', amountPerDoseFa: 'تنظیم‌کننده pH و بوگیر', roleOrNoteFa: 'رفع بوی ترشیدگی شیر از سرشیشه و پستانک' },
          { nameFa: 'فاقد رنگ، فسفات و اسانس تند', amountPerDoseFa: 'آبکشی کامل و سریع', roleOrNoteFa: 'بدون باقی‌ماندن طعم صابون در شیشه‌شیر' },
        ],
        highlightsFa: ['پایه گیاهی ایمن', 'بدون رنگ و پارابن', 'آبکشی سریع و کامل'],
        howToUseFa: 'چند قطره روی برس اختصاصی شیشه‌شیر بریزید، شیشه و سرشیشه را با آب گرم بشویید، کامل آبکشی کرده و وارونه روی پایه تمیز خشک کنید.',
        timingFa: 'بلافاصله پس از هر وعده شیر تا از رشد باکتری در بقایای شیر جلوگیری شود.',
        storageOrSafetyNoteFa: 'سرشیشه‌های ترک‌خورده یا تغییررنگ‌یافته را به موقع تعویض کنید و مایع شوینده را دور از دسترس کودک نگه دارید.',
        searchAliases: 'فیروز شیشه شوی مایع شستشوی شیشه شیر پستانک ظروف کودک',
      },
      {
        id: 'hyg_babyfirst_bottle_wash',
        nameFa: 'مایع شیشه‌شوی و شوینده دست ملایم بیبی فرست (Baby First)',
        brandMakerFa: 'لابراتوار اخوی (سی‌گل) • ایران',
        dosageFormFa: 'شوینده ملایم پمپی',
        ageRangeFa: 'از بدو تولد تا ۶ سال',
        photoPath: '/assets/images/img_hyg_hands_bottles.jpg',
        servingUnitFa: 'ترکیبات کلیدی در فرمولاسیون',
        ingredients: [
          { nameFa: 'پاک‌کننده‌های ملایم گیاهی (Food-Grade)', amountPerDoseFa: 'غیرسمی و فاقد عطر تند', roleOrNoteFa: 'مناسب شیشه‌شیر، پستانک، قاشق و اسباب‌بازی دهانی' },
          { nameFa: 'گلیسیرین ملایم', amountPerDoseFa: 'محافظ پوست دست والدین و کودک', roleOrNoteFa: 'کاهش خشکی پوست در شست‌وشوی مکرر روزانه' },
        ],
        highlightsFa: ['فاقد الکل و پارابن', 'مناسب ظروف و اسباب‌بازی', 'سازگار با پوست حساس'],
        howToUseFa: 'شیشه‌شیر را با آب گرم و برس اختصاصی بشویید؛ برای دست‌های کودک شست‌وشوی ۲۰ ثانیه‌ای با آب و شوینده ملایم پیش از غذا انجام شود.',
        timingFa: 'پس از هر وعده برای ظروف؛ پیش از غذا و پس از بازی برای دست‌ها.',
        storageOrSafetyNoteFa: 'ژل‌های ضدعفونی‌کننده الکلی باید کاملاً دور از دسترس کودک باشند و پیش از مکیدن انگشت استفاده نشوند.',
        searchAliases: 'بیبی فرست سی گل مایع شیشه شور شوینده دست کودک ناخن',
      },
    ],
  },
  ...EXTENDED_HYGIENE_CATALOGS,
};

const GUIDE_ID_ALIASES: Record<string, string> = {
  rec_vit_d3: 'supp_vit_ad_d3',
  rec_iron_drops: 'supp_iron',
  rec_zinc_multi: 'supp_zinc_multi',
  rec_probiotic: 'supp_probiotic',
  rec_omega3: 'supp_omega3',
  rec_zinc_cream: 'hyg_diaper',
  rec_gentle_wash: 'hyg_bath_skin',
  rec_oral_care: 'hyg_oral_teeth',
  rec_nose_eye_ear: 'hyg_nose_eye_ear',
  rec_hands_nails_bottles: 'hyg_hands_nails_bottles',
  rec_sun_eczema_scalp: 'hyg_sun_eczema_scalp',
  rec_anti_lice: 'hyg_anti_lice',
  rec_feeding_baby_gear: 'hyg_feeding_baby_gear',
};

export function getIranianCatalogForGuideId(id: string): IranianGuideProductCatalog | undefined {
  return IRANIAN_GUIDE_CATALOGS[id] ?? IRANIAN_GUIDE_CATALOGS[GUIDE_ID_ALIASES[id] ?? ''];
}

export function buildIranianCatalogSearchText(guideId: string): string {
  const catalog = getIranianCatalogForGuideId(guideId);
  if (!catalog) return '';
  return [
    catalog.formsBadgeFa,
    catalog.timingHeadlineFa,
    ...catalog.variants.flatMap((v) => [
      v.nameFa,
      v.brandMakerFa,
      v.dosageFormFa,
      v.servingUnitFa,
      v.searchAliases,
      ...v.highlightsFa,
      ...v.ingredients.map((i) => `${i.nameFa} ${i.amountPerDoseFa}`),
    ]),
  ].join(' ');
}

export const IRANIAN_COMPARE_CATEGORIES: IranianCompareCategory[] = [
  { id: 'cmp_iron', labelFa: 'قطره و شربت آهن', isHygiene: false, variants: IRANIAN_GUIDE_CATALOGS.supp_iron.variants },
  { id: 'cmp_multi', labelFa: 'مولتی‌ویتامین و زینک', isHygiene: false, variants: IRANIAN_GUIDE_CATALOGS.supp_zinc_multi.variants },
  { id: 'cmp_probiotic', labelFa: 'پروبیوتیک کودک', isHygiene: false, variants: IRANIAN_GUIDE_CATALOGS.supp_probiotic.variants },
  { id: 'cmp_vit_ad', labelFa: 'ویتامین A+D و D3', isHygiene: false, variants: IRANIAN_GUIDE_CATALOGS.supp_vit_ad_d3.variants },
  { id: 'cmp_sun_eczema', labelFa: 'ضدآفتاب و اگزما', isHygiene: true, variants: IRANIAN_GUIDE_CATALOGS.hyg_sun_eczema_scalp.variants },
  { id: 'cmp_anti_lice', labelFa: 'ضدشپش ایمن', isHygiene: true, variants: IRANIAN_GUIDE_CATALOGS.hyg_anti_lice.variants },
  { id: 'cmp_diaper', labelFa: 'کرم سوختگی پا', isHygiene: true, variants: IRANIAN_GUIDE_CATALOGS.hyg_diaper.variants },
  { id: 'cmp_bath', labelFa: 'شامپو، سیندت و مو', isHygiene: true, variants: IRANIAN_GUIDE_CATALOGS.hyg_bath_skin.variants },
  { id: 'cmp_oral', labelFa: 'مسواک و خمیردندان', isHygiene: true, variants: IRANIAN_GUIDE_CATALOGS.hyg_oral_teeth.variants },
  { id: 'cmp_feeding_gear', labelFa: 'شیشه‌شیر و پستانک', isHygiene: true, variants: IRANIAN_GUIDE_CATALOGS.hyg_feeding_baby_gear.variants },
  { id: 'cmp_saline', labelFa: 'بینی و سالین ۰٫۹٪', isHygiene: true, variants: IRANIAN_GUIDE_CATALOGS.hyg_nose_eye_ear.variants },
  { id: 'cmp_bottle', labelFa: 'شیشه‌شوی و دست', isHygiene: true, variants: IRANIAN_GUIDE_CATALOGS.hyg_hands_nails_bottles.variants },
];

export function findCompareCategoryByVariantId(variantId: string): IranianCompareCategory | undefined {
  return IRANIAN_COMPARE_CATEGORIES.find((cat) => cat.variants.some((v) => v.id === variantId));
}

export function detectConcentrationMismatchFa(
  left: IranianPharmacyProductVariant,
  right: IranianPharmacyProductVariant,
): string | null {
  if (left.id === right.id) return null;
  const leftUnit = left.servingUnitFa.trim();
  const rightUnit = right.servingUnitFa.trim();
  const leftStrength = left.elementalPerMlFa?.trim();
  const rightStrength = right.elementalPerMlFa?.trim();
  if (leftStrength && rightStrength && leftStrength !== rightStrength) {
    return `تفاوت غلظت مؤثر: ${left.nameFa.split(' (')[0]} (${leftStrength}) در برابر ${right.nameFa.split(' (')[0]} (${rightStrength}) — حجم میلی‌لیتر یا تعداد قطره را یکسان نگیرید.`;
  }
  if (leftUnit !== rightUnit) {
    return `تفاوت واحد پیمانه: «${leftUnit}» در برابر «${rightUnit}» — هنگام جابه‌جایی برند، معیار پیمانه را با برچسب تطبیق دهید.`;
  }
  return null;
}
