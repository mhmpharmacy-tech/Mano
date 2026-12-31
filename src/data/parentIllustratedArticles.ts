import type { Article } from '../domain/models.ts';
import { DIAPER_SITUATIONS, ILLUSTRATED_CARE_GUIDES } from './illustratedCareContent.ts';

// The owner's clinical approval covers these general caregiver guides only.
// Device-specific instructions, doses and other editorial drafts remain separate.
const metadata: Record<string, { slug: string; title: string; sources: string[]; warnings: string[]; mistakes: string[] }> = {
  inhaler: {
    slug: 'parent-inhaler-technique', title: 'اسپری استنشاقی فشاری کودک را چطور استفاده کنیم؟',
    sources: ['mano_medline_mdi'],
    warnings: ['تنگی نفس شدید، کبودی لب یا دشواری در صحبت و شیر خوردن نیازمند کمک پزشکی فوری است.'],
    mistakes: ['استفاده از همین روش برای اسپری پودری یا دستگاهی با روش متفاوت.', 'نادیده گرفتن هماهنگی دم و پاف یا دستور اختصاصی دستگاه.'],
  },
  spacer: {
    slug: 'parent-spacer-mask', title: 'دمیار و ماسک کودک را چطور به کار ببریم؟',
    sources: ['mano_medline_spacer', 'mano_medline_mdi'],
    warnings: ['اگر کودک به‌سختی نفس می‌کشد یا لب‌ها کبود می‌شوند، فوراً کمک پزشکی بگیرید.'],
    mistakes: ['نشت هوا از اطراف ماسک.', 'زدن چند پاف هم‌زمان در محفظه.'],
  },
  'nasal-drops': {
    slug: 'parent-nasal-drops', title: 'قطره بینی شیرخوار را چگونه استفاده کنیم؟',
    sources: ['mano_aap_stuffy_nose'],
    warnings: ['دشواری تنفس، کبودی یا ناتوانی در شیر خوردن نیازمند ارزیابی فوری است.', 'تب ۳۸ درجه یا بالاتر در شیرخوار زیر ۳ ماه نیازمند ارزیابی فوری است.'],
    mistakes: ['تماس نوک قطره‌چکان با بینی.', 'جایگزین کردن قطره دارویی با سالین یا برعکس بدون مشورت.'],
  },
  'nasal-spray': {
    slug: 'parent-nasal-spray', title: 'روش درست استفاده از اسپری بینی کودک',
    sources: ['mano_nhs_nasal_spray'],
    warnings: ['خون‌ریزی مکرر بینی یا درد پایدار را به پزشک یا داروساز اطلاع دهید.'],
    mistakes: ['گرفتن نازل به سمت تیغه وسط بینی.', 'بالا کشیدن شدید دارو یا استفاده مشترک از بطری.'],
  },
  diaper: {
    slug: 'parent-diaper-care', title: 'تعویض پوشک در ادرار، اسهال و التهاب پوست',
    sources: ['mano_nhs_nappy', 'aap_fever'],
    warnings: ['تب در شیرخوار زیر ۳ ماه، بدحالی، تاول، ترشح یا گسترش قرمزی نیازمند ارزیابی سریع است.'],
    mistakes: ['ساییدن پوست ملتهب.', 'استفاده خودسرانه از کرم کورتونی یا پودر تالک.'],
  },
};

export const PARENT_ILLUSTRATED_ARTICLES: Article[] = ILLUSTRATED_CARE_GUIDES.filter(guide => Object.hasOwn(metadata, guide.id)).map(guide => {
  const meta = metadata[guide.id];
  return {
    slug: meta.slug, titleFa: meta.title, subtitleFa: guide.note,
    categoryFa: guide.id === 'diaper' ? 'پوست و پوشک' : 'آموزش مصرف دارو',
    readingTimeMin: 3,
    ageBands: ['NEWBORN', 'INFANT_3_12M', 'TODDLER_1_3Y', 'PRESCHOOL_3_6Y', 'SCHOOL_6_12Y'],
    ageRelevanceFa: 'برای والدین و مراقبان، با توجه به سن و دستور فرآورده',
    illustrationGuideId: guide.id,
    keyTakeawaysFa: [guide.note, 'مراحل را با پزشک یا داروساز و دستور همان وسیله تطبیق دهید.'],
    caregiverMistakesFa: meta.mistakes,
    sections: [
      ...guide.steps.map(step => ({ headingFa: step.title, bodyFa: step.text })),
      ...(guide.id === 'diaper' ? DIAPER_SITUATIONS.map(([headingFa, bodyFa]) => ({ headingFa, bodyFa })) : []),
    ],
    redFlagsBoxFa: meta.warnings,
    relatedSlugs: [],
    sourceIds: meta.sources,
    reviewStatus: 'VERIFIED',
    lastReviewedFa: 'تأیید بالینی مالک پروژه برای آموزش عمومی این راهنما، ۱۴۰۵/۱۰/۱۱',
    isHighRisk: guide.id !== 'diaper',
  };
});
