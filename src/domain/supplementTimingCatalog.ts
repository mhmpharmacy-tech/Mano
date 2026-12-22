export type SupplementTopicId =
  | 'all'
  | 'supp_vit_ad_d3'
  | 'supp_iron'
  | 'supp_probiotic'
  | 'supp_zinc_multi'
  | 'supp_omega3';

export type HygieneTopicId =
  | 'all'
  | 'hyg_oral_teeth'
  | 'hyg_bath_skin'
  | 'hyg_diaper'
  | 'hyg_sun_eczema_scalp'
  | 'hyg_anti_lice'
  | 'hyg_feeding_baby_gear'
  | 'hyg_nose_eye_ear'
  | 'hyg_hands_nails_bottles';

export type SupplementTopicIconKey =
  | 'all'
  | 'sun'
  | 'drop'
  | 'probiotic'
  | 'zinc_multi'
  | 'omega3';

export type HygieneTopicIconKey =
  | 'all'
  | 'oral'
  | 'bath'
  | 'diaper'
  | 'sun_skin'
  | 'anti_lice'
  | 'feeding'
  | 'ear_nose'
  | 'sanitation';

export interface TopicFilterOption<T extends string, Icon extends string = string> {
  id: T;
  labelFa: string;
  iconKey: Icon;
}

export const SUPPLEMENT_TOPIC_FILTERS: readonly TopicFilterOption<
  SupplementTopicId,
  SupplementTopicIconKey
>[] = [
  { id: 'all', labelFa: 'همه مکمل‌ها', iconKey: 'all' },
  { id: 'supp_vit_ad_d3', labelFa: 'ویتامین A+D / D3', iconKey: 'sun' },
  { id: 'supp_iron', labelFa: 'قطره و شربت آهن', iconKey: 'drop' },
  { id: 'supp_probiotic', labelFa: 'پروبیوتیک', iconKey: 'probiotic' },
  { id: 'supp_zinc_multi', labelFa: 'زینک و مولتی‌ویتامین', iconKey: 'zinc_multi' },
  { id: 'supp_omega3', labelFa: 'امگا-۳ (DHA)', iconKey: 'omega3' },
];

export const HYGIENE_TOPIC_FILTERS: readonly TopicFilterOption<
  HygieneTopicId,
  HygieneTopicIconKey
>[] = [
  { id: 'all', labelFa: 'همه موارد بهداشت', iconKey: 'all' },
  { id: 'hyg_sun_eczema_scalp', labelFa: 'ضدآفتاب و اگزما', iconKey: 'sun_skin' },
  { id: 'hyg_anti_lice', labelFa: 'ضدشپش ایمن', iconKey: 'anti_lice' },
  { id: 'hyg_oral_teeth', labelFa: 'دهان و مسواک', iconKey: 'oral' },
  { id: 'hyg_feeding_baby_gear', labelFa: 'شیشه‌شیر و پستانک', iconKey: 'feeding' },
  { id: 'hyg_bath_skin', labelFa: 'حمام و مو', iconKey: 'bath' },
  { id: 'hyg_diaper', labelFa: 'بهداشت پوشک', iconKey: 'diaper' },
  { id: 'hyg_nose_eye_ear', labelFa: 'بینی، چشم و گوش', iconKey: 'ear_nose' },
  { id: 'hyg_hands_nails_bottles', labelFa: 'وسایل و شست‌وشو', iconKey: 'sanitation' },
];

export interface SupplementTimingScheduleSlot {
  id: 'morning_milk' | 'between_meals_iron' | 'warm_food_probiotic' | 'main_meal_omega';
  iconKey: 'morning_sun' | 'iron_drop' | 'probiotic_flask' | 'omega_meal';
  relatedTopicIds: readonly Exclude<SupplementTopicId, 'all'>[];
  windowTitleFa: string;
  supplementsLabelFa: string;
  interactionRuleFa: string;
}

export const DAILY_SUPPLEMENT_TIMING_SLOTS: readonly SupplementTimingScheduleSlot[] = [
  {
    id: 'morning_milk',
    iconKey: 'morning_sun',
    relatedTopicIds: ['supp_vit_ad_d3', 'supp_zinc_multi'],
    windowTitleFa: 'صبح یا ظهر · همراه وعده شیر یا غذا',
    supplementsLabelFa: 'ویتامین A+D / D3 و مولتی‌ویتامین کودک',
    interactionRuleFa:
      'جذب محلول در چربی با شیر/غذا بهتر است؛ زمان مصرف به برچسب وابسته است؛ مجموع دریافت A و D از شیرخشک و مکمل را بررسی کنید.',
  },
  {
    id: 'between_meals_iron',
    iconKey: 'iron_drop',
    relatedTopicIds: ['supp_iron'],
    windowTitleFa: 'بین وعده‌ها · ۱ تا ۲ ساعت فاصله از شیر و زینک',
    supplementsLabelFa: 'قطره آهن (و شربت آهن پس از غذا در صورت تهوع)',
    interactionRuleFa:
      'شیر، ماست، کلسیم، چای و مکمل زینک جذب آهن را کاهش می‌دهند (فاصله و نحوه مصرف به نوع آهن و برچسب وابسته است؛ ویتامین C می‌تواند جذب برخی انواع آهن را بهتر کند).',
  },
  {
    id: 'warm_food_probiotic',
    iconKey: 'probiotic_flask',
    relatedTopicIds: ['supp_probiotic'],
    windowTitleFa: 'همراه شیر یا غذای ولرم · طبق برچسب؛ در انواع باکتریایی معمولاً با فاصله از آنتی‌بیوتیک',
    supplementsLabelFa: 'قطره و ساشه پروبیوتیک (پدی‌لاکت، بایوکید، پروکید)',
    interactionRuleFa:
      'در شیر یا غذای داغ ریخته نشود تا باکتری مفید از بین نرود؛ فاصله مصرف پروبیوتیک با آنتی‌بیوتیک به سویه و برچسب فرآورده وابسته است؛ در انواع باکتریایی معمولاً حداقل ۲ ساعت.',
  },
  {
    id: 'main_meal_omega',
    iconKey: 'omega_meal',
    relatedTopicIds: ['supp_omega3'],
    windowTitleFa: 'همراه وعده اصلی غذا · ناهار یا شام',
    supplementsLabelFa: 'شربت امگا-۳ و DHA کودک',
    interactionRuleFa:
      'چربی غذای اصلی جذب DHA/EPA را بالا می‌برد و برگشت بوی ماهی را کم می‌کند؛ در حساسیت به ماهی یا مصرف داروهای مؤثر بر انعقاد مشورت شود.',
  },
];
